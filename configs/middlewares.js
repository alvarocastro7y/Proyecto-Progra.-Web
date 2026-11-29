// configs/middlewares.js
import { buscarUsuarioPorId } from '../website/usuarios.js';
import { findSessionUser } from '../website/auth_repository.js';
import { canManage } from '../admin/repositories/venue_repositories.js';

function noAutorizado(res, message) {
  return res.status(403).render('403', {
    title: 'Acceso no autorizado',
    message,
    statusCode: 403
  });
}

/**
 * Middleware para manejar errores 404
 * Si es una petición API o no-GET devuelve JSON, si no, la vista 404
 */
export function notFoundHandler(req, res) {
  if (req.path.startsWith('/api/') || req.method !== 'GET') {
    return res.status(404).json({
      success: false,
      message: 'Recurso no encontrado',
      data: null,
      error: 'Error 404'
    });
  }

  return res.status(404).render('404', {
    title: 'Página no encontrada',
    message: 'La página que buscas no existe.'
  });
}

export async function requireAuth(req, res, next) {
  const isAuthenticated = req.session && req.session.user && req.session.user.id;

  if (isAuthenticated) {
    // Las cuentas nuevas viven en SQL; las cuentas de demostración conservan
    // el almacén de HU-1. Ambos orígenes invalidan sesiones tras un bloqueo.
    let sesionVigente = false;
    let cuentaBloqueada = false;
    try {
      if (req.session.user.source === 'database') {
        const usuario = await findSessionUser(req.session.user.id);
        cuentaBloqueada = Boolean(usuario?.is_blocked);
        sesionVigente = Boolean(usuario && !usuario.is_blocked &&
          Number(usuario.session_version || 0) === Number(req.session.versionSesion || 0) &&
          usuario.profile === req.session.role);
      } else {
        const usuario = buscarUsuarioPorId(req.session.user.id);
        cuentaBloqueada = Boolean(usuario?.bloqueado || usuario?.estado === 'bloqueado');
        sesionVigente = Boolean(usuario && (usuario.versionSesion || 0) === (req.session.versionSesion || 0) &&
          usuario.estado !== 'bloqueado' && !usuario.bloqueado && usuario.estado !== 'rechazado');
      }
    } catch (error) {
      console.error('[auth] No se pudo verificar la sesión:', error);
      return res.status(503).send('No se pudo verificar la sesión. Inténtalo de nuevo más tarde.');
    }
    if (!sesionVigente) {
      // Mantener el motivo en la sesión bloqueada permite mostrarlo en la
      // página que ya estaba abierta; las rutas protegidas siguen denegadas.
      if (cuentaBloqueada && req.path.startsWith('/api/')) {
        return res.status(403).json({ success: false, message: 'Tu cuenta ha sido bloqueada.', data: null, error: 'ACCOUNT_BLOCKED' });
      }
      return req.session.destroy(() => req.path.startsWith('/api/')
        ? res.status(403).json({ success: false, message: 'Sesión vencida.', data: null, error: 'Sesión vencida.' })
        : res.redirect('/login'));
    }
    return next();
  }

  // Para métodos no-GET (formularios), devolver JSON
  if (req.method !== 'GET') {
    return res.status(403).json({
      success: false,
      message: 'Acceso no autorizado',
      data: null,
      error: 'Error 403: No autenticado'
    });
  }

  return noAutorizado(res, 'Debes iniciar sesión para acceder a esta página.');
}

/**
 * Si el usuario ya tiene sesión y entra a login/registro, lo manda a su panel
 */
export function redirecionarSiLogueado(req, res, next) {
  const isAuthenticated = req.session && req.session.username && req.session.role;

  if (isAuthenticated) {
    const ruta = { administrador: '/admin', local: '/local', comensal: '/comensal/locales' }[req.session.role];
    return res.redirect(ruta || '/');
  }

  next();
}

export function soloRolComensal(req, res, next) {
  if (req.session.role !== 'comensal') {
    if (req.path.startsWith('/api/')) {
      return res.status(403).json({
        success: false,
        message: 'Debes iniciar sesión con una cuenta de comensal.',
        data: null,
        error: 'ROLE_DINER_REQUIRED'
      });
    }
    return noAutorizado(res, req.session.role
      ? 'Has iniciado sesión con otro rol. Para ver el carrito, cierra sesión e ingresa con una cuenta de comensal.'
      : 'Debes iniciar sesión con una cuenta de comensal para entrar.');
  }
  next();
}

export function soloLocal(req, res, next) {
  if (req.session.role !== 'local') {
    // Una pestaña del panel puede quedar abierta después de iniciar sesión
    // con otra cuenta en el mismo navegador. La API debe explicar el 403.
    if (req.path.startsWith('/api/')) {
      return res.status(403).json({
        success: false,
        message: 'Esta sesión no es de encargado. Cierra sesión e inicia nuevamente con tu cuenta de local.',
        data: null,
        error: 'ROLE_LOCAL_REQUIRED'
      });
    }
    return noAutorizado(res, 'Debes tener cuenta de encargado para entrar');
  }
  next();
}

export async function soloRolAdmin(req, res, next) {
  if (req.session?.role !== 'administrador' || !req.session.user?.id)
    return noAutorizado(res, 'Debes ser administrador para entrar');
  try {
    if (req.session.user.source === 'database') {
      const usuario = await findSessionUser(req.session.user.id);
      if (!usuario || usuario.profile !== 'administrador' || usuario.is_blocked ||
          Number(usuario.session_version || 0) !== Number(req.session.versionSesion || 0))
        return noAutorizado(res, 'Debes ser administrador para entrar');
    } else {
      const usuario = buscarUsuarioPorId(req.session.user.id);
      if (!usuario || usuario.rol !== 'administrador' || usuario.estado === 'bloqueado' ||
          usuario.bloqueado || (usuario.versionSesion || 0) !== (req.session.versionSesion || 0))
        return noAutorizado(res, 'Debes ser administrador para entrar');
    }
    return next();
  } catch (error) {
    console.error('[admin auth]', error);
    return res.status(503).send('No se pudo verificar la cuenta administradora.');
  }
}

// Mensaje flash de éxito disponible en las vistas (ej. login.ejs)
export function viewFlash(req, res, next) {
  res.locals.successMessage = req.flash('success');
  res.locals.errorMessage = req.flash('error');
  next();
}

// Sesión y usuario disponibles en las vistas (ej. 403/404, navbar, home del comensal)
export function viewSession(req, res, next) {
  res.locals.session = req.session;
  res.locals.user = req.session?.user || null;
  next();
}

// El encargado puede cambiar solo locales propios o asignados a su cuenta.
// El mismo 403 cubre locales ajenos e inexistentes para no revelar identificadores.
export async function soloDuenoLocal(req, res, next) {
  const id = Number(req.params.id);
  const denegar = (status, message) => res.status(status).json({
    success: false, message, data: null, error: message
  });
  if (!Number.isInteger(id) || id <= 0) return denegar(400, 'Identificador de local inválido.');
  try {
    if (!(await canManage(req.session.user.id, id))) return denegar(403, 'No tienes acceso a este local.');
    return next();
  } catch (error) {
    console.error(error);
    return denegar(500, 'Error interno del servidor');
  }
}
