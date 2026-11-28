// HU-7: consulta y moderación de cuentas del campus.
import { USUARIOS } from '../../website/usuarios.js';
import * as repo from '../repositories/admin_accounts_repository.js';
import * as applications from '../repositories/admin_applications_repository.js';

const errorHttp = (status, message) => Object.assign(new Error(message), { status });
const normalizar = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const fecha = value => value ? new Date(value).toISOString() : null;

function statusMemoria(usuario) {
  if (usuario.estado === 'pendiente') return 'pending';
  if (usuario.estado === 'rechazado') return 'rejected';
  if (usuario.estado === 'bloqueado' || usuario.bloqueado) return 'blocked';
  return 'active';
}

function cuentaMemoria(usuario) {
  const type = usuario.rol === 'comensal' ? 'diner' : 'venue';
  return {
    id: 'memory-' + usuario.id,
    source: 'memory', type,
    name: usuario.nombre || [usuario.nombres, usuario.apellidos].filter(Boolean).join(' ') || usuario.correo,
    email: usuario.correo, status: statusMemoria(usuario), phone: usuario.telefono || null,
    venue_name: type === 'venue' ? usuario.nombre : null,
    ruc: usuario.ruc || null, campus_location: usuario.ubicacion || null,
    campus_site: usuario.sede || null, venue_id: null,
    created_at: usuario.creadoEn || null,
    reason: usuario.motivoDecision || usuario.motivoBloqueo || null,
  };
}

function cuentaDb(row) {
  return {
    id: Number(row.id), source: 'database', type: row.type,
    name: row.name, email: row.email,
    status: row.is_blocked ? 'blocked' : row.type === 'venue' && !row.email_verified_at ? 'pending' : 'active',
    phone: row.phone || null, venue_name: row.venue_name || null,
    ruc: row.ruc || null, campus_location: row.campus_location || null,
    campus_site: row.campus_site || null, venue_id: row.venue_id ? Number(row.venue_id) : null,
    created_at: fecha(row.created_at), reason: null,
  };
}

function cuentaSolicitud(row) {
  return {
    id: 'application-' + row.id, source: 'application', type: 'venue',
    name: row.business_name, email: row.email,
    status: row.status === 'approved' ? 'active' : row.status,
    phone: row.phone || null, venue_name: row.business_name,
    ruc: row.ruc, campus_location: row.campus_location,
    campus_site: row.campus_site, venue_id: row.venue_id ? Number(row.venue_id) : null,
    created_at: fecha(row.created), reason: row.decision_reason || null,
    decided_at: fecha(row.decided_at),
  };
}

async function todasLasCuentas() {
  const db = (await repo.listDbAccounts()).map(cuentaDb);
  const solicitudes = repo.databaseConfigured()
    ? (await applications.listApplications()).filter(row => row.status !== 'approved').map(cuentaSolicitud)
    : [];
  const correosDb = new Set(db.map(cuenta => cuenta.email.toLowerCase()));
  // Las cuentas semilla de HU-1 también están en SQL. Se muestran una sola vez.
  const memoria = USUARIOS.filter(usuario =>
    ['comensal', 'local'].includes(usuario.rol) && !correosDb.has(usuario.correo.toLowerCase())
  ).map(cuentaMemoria);
  return [...db, ...solicitudes, ...memoria];
}

function comprobarFiltro(valor, permitidos, campo) {
  if (!valor || valor === 'all') return null;
  if (!permitidos.includes(valor)) throw errorHttp(400, 'Filtro ' + campo + ' inválido.');
  return valor;
}

// Búsqueda y paginación comparten la misma forma para cuentas SQL y temporales.
export async function listAccounts(query = {}) {
  const type = comprobarFiltro(query.type, ['diner', 'venue'], 'type');
  const status = comprobarFiltro(query.status, ['active', 'blocked', 'pending', 'rejected'], 'status');
  const page = query.page === undefined ? 1 : Number(query.page);
  const limit = query.limit === undefined ? 20 : Number(query.limit);
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100)
    throw errorHttp(400, 'Paginación inválida.');
  const q = normalizar(query.q).trim();
  if (q.length > 100) throw errorHttp(400, 'La búsqueda es demasiado larga.');

  const items = (await todasLasCuentas()).filter(cuenta =>
    (!type || cuenta.type === type) && (!status || cuenta.status === status) &&
    (!q || normalizar([cuenta.name, cuenta.email, cuenta.venue_name, cuenta.ruc].join(' ')).includes(q))
  ).sort((a, b) => {
    const dateOrder = String(b.created_at || '').localeCompare(String(a.created_at || ''));
    return dateOrder || String(a.id).localeCompare(String(b.id));
  });
  return {
    items: items.slice((page - 1) * limit, page * limit),
    total: items.length, page, pages: Math.max(1, Math.ceil(items.length / limit)),
  };
}

function memoryUser(id) {
  const match = /^memory-(\d+)$/.exec(String(id));
  if (!match) return null;
  return USUARIOS.find(usuario => usuario.id === Number(match[1]) && ['comensal', 'local'].includes(usuario.rol)) || null;
}

export async function getAccount(id) {
  const applicationMatch = /^application-(\d+)$/.exec(String(id));
  if (applicationMatch) {
    const row = await applications.findApplication(Number(applicationMatch[1]));
    if (!row) throw errorHttp(404, 'Solicitud no encontrada.');
    return { ...cuentaSolicitud(row), blocks: [] };
  }
  const user = memoryUser(id);
  if (user) {
    return {
      ...cuentaMemoria(user),
      blocks: user.historialBloqueos || [],
    };
  }
  if (!/^[1-9]\d*$/.test(String(id))) throw errorHttp(400, 'Identificador de cuenta inválido.');
  const row = await repo.findDbAccount(Number(id));
  if (!row || row.type === 'admin') throw errorHttp(404, 'Cuenta no encontrada.');
  return {
    ...cuentaDb(row),
    description: row.description || null,
    blocks: (await repo.listDbBlocks(row.id)).map(block => ({
      id: Number(block.id), admin_id: Number(block.admin_id), reason: block.reason,
      is_active: block.is_active, created_at: fecha(block.created), lifted_at: fecha(block.lifted_at),
      lift_reason: block.lift_reason || null,
    })),
  };
}

function actualizarMemoria(usuario, blocked, reason) {
  if (!usuario) return;
  usuario.estado = blocked ? 'bloqueado' : 'activo';
  usuario.bloqueado = blocked;
  usuario.motivoBloqueo = blocked ? reason : null;
  usuario.versionSesion = (usuario.versionSesion || 0) + 1;
  if (!Array.isArray(usuario.historialBloqueos)) usuario.historialBloqueos = [];
  if (blocked) {
    usuario.historialBloqueos.unshift({ reason, is_active: true, created_at: new Date().toISOString(), lifted_at: null });
  } else {
    usuario.historialBloqueos = usuario.historialBloqueos.map(block =>
      block.is_active ? { ...block, is_active: false, lifted_at: new Date().toISOString(), lift_reason: reason } : block
    );
  }
}

export async function setBlocked(id, blocked, reason, adminId) {
  if (typeof blocked !== 'boolean') throw errorHttp(400, 'Indica si la cuenta se bloqueará o reactivará.');
  const motivo = typeof reason === 'string' ? reason.trim() : '';
  if (!motivo || motivo.length > 200) throw errorHttp(400, 'El motivo debe tener entre 1 y 200 caracteres.');
  if (String(id).startsWith('application-')) throw errorHttp(409, 'Resuelve la solicitud antes de moderar la cuenta.');

  const user = memoryUser(id);
  if (user) {
    if ((user.estado === 'bloqueado' || user.bloqueado) !== blocked) actualizarMemoria(user, blocked, motivo);
    return getAccount(id);
  }
  if (!/^[1-9]\d*$/.test(String(id))) throw errorHttp(400, 'Identificador de cuenta inválido.');
  const account = await getAccount(id);
  await repo.setDbBlocked(Number(id), Number(adminId), blocked, motivo);
  // El login HU-1 todavía usa usuarios en memoria: invalidar sus sesiones también.
  const mirror = USUARIOS.find(usuario => usuario.correo?.toLowerCase() === account.email.toLowerCase());
  if (mirror && (mirror.estado === 'bloqueado' || mirror.bloqueado) !== blocked) actualizarMemoria(mirror, blocked, motivo);
  return getAccount(id);
}

// HU-1 conserva solicitudes en memoria hasta que se migre el registro a SQL.
export async function listRequests() {
  const items = repo.databaseConfigured()
    ? (await applications.listApplications()).filter(row => row.status === 'pending').map(cuentaSolicitud)
    : [];
  return { items, total: items.length };
}

export async function decideRequest(id, approved, reason, adminId) {
  if (typeof approved !== 'boolean') throw errorHttp(400, 'Indica si se aprueba o rechaza la solicitud.');
  const motivo = typeof reason === 'string' ? reason.trim() : '';
  if (!approved && (!motivo || motivo.length > 200)) throw errorHttp(400, 'Indica un motivo de rechazo de hasta 200 caracteres.');
  const match = /^application-(\d+)$/.exec(String(id));
  if (!match) throw errorHttp(404, 'Solicitud no encontrada.');
  if (!repo.databaseConfigured()) throw errorHttp(503, 'Se necesita la base de datos para resolver solicitudes.');
  return cuentaSolicitud(await applications.decideApplication(Number(match[1]), approved, motivo, Number(adminId)));
}
