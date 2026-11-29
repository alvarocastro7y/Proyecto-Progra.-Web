// website/controllers.js
import crypto from 'crypto';
import { USUARIOS } from './usuarios.js';
import { validarPassword, validarNombres, validarCelular } from './validaciones.js';
import { isDbEmailBlocked } from '../admin/repositories/admin_accounts_repository.js';
import { databaseConfigured } from '../admin/repositories/admin_accounts_repository.js';
import { conflicts, createApplication } from '../admin/repositories/admin_applications_repository.js';
import { createDiner, findLoginUser, setPasswordReset, findPasswordReset, consumePasswordReset } from './auth_repository.js';
import { hashPassword, verifyPassword } from './passwords.js';

export function home(req, res) {
  return res.render('website/home', {
    title: 'Grupo 8',
    currentPage: 'CoffeeBreak',
    description:
      'Pide antes, recoge sin hacer cola.'
  });
}

// Vista principal según el rol (varias aún no existen: darán 404 hasta que se creen)
const RUTA_POR_ROL = {
  administrador: '/admin',
  local:         '/local',
  comensal:      '/comensal/locales'
};

const MAX_INTENTOS = 5;
const MINUTOS_BLOQUEO = 15;

export function login(req, res) {
  return res.render('website/login', {
    title: 'Iniciar sesión',
    mensaje: null,
    detalle: null,
    correo: req.flash('correo')[0] || ''   // viene relleno si acaba de crear su cuenta
  });
}

// ---------------------------------------------------------------
// Crear cuenta de comensal (HU-1)
// ---------------------------------------------------------------
// Las mismas reglas que el JavaScript de registro.ejs, porque el navegador no es confiable.
// Devuelve un objeto con un mensaje por cada campo que esté mal: { correo: '...', telefono: '...' }
function validarRegistro(d) {
  const errores = {};

  validarNombres(errores, d.nombres, d.apellidos);

  if (!d.correo) errores.correo = 'Ingresa tu correo institucional.';
  else if (!d.correo.endsWith('@aloe.ulima.edu.pe') && !d.correo.endsWith('@ulima.edu.pe')) {
    errores.correo = 'Debe terminar en @aloe.ulima.edu.pe o @ulima.edu.pe';
  }
  // Esta solo se puede revisar en el servidor: el navegador no conoce a los demás usuarios
  else if (USUARIOS.some(u => u.correo === d.correo)) errores.correo = 'Ya existe una cuenta con este correo.';

  validarPassword(errores, d.password, d.confirmar);
  validarCelular(errores, d.telefono);

  if (!d.terminos) errores.terminos = 'Debes aceptar los términos para continuar.';

  return errores;
}

export function registro(req, res) {
  return res.render('website/registro', {
    title: 'Crear cuenta',
    datos: {},
    errores: {}
  });
}

export async function registrar(req, res) {
  const body = req.body || {};   // en Express 5, si el formulario llega vacío req.body es undefined

  // 1. Leer y limpiar lo que llegó del formulario
  const datos = {
    nombres:   (body.nombres || '').trim(),
    apellidos: (body.apellidos || '').trim(),
    correo:    (body.correo || '').trim().toLowerCase(),
    telefono:  (body.telefono || '').replace(/\s/g, ''),
    terminos:  body.terminos === '1'
  };
  const password  = body.password || '';
  const confirmar = body.confirmar || '';

  // 2. Validar en el servidor
  const errores = validarRegistro({ ...datos, password, confirmar });

  // 3. Si hay errores, se vuelve a mostrar el formulario con lo que escribió (sin las contraseñas)
  if (Object.keys(errores).length > 0) {
    return res.status(400).render('website/registro', {
      title: 'Crear cuenta',
      datos,
      errores
    });
  }

  // 4. Guardar cuenta y perfil de comensal en una sola transacción SQL.
  if (!databaseConfigured()) {
    return res.status(503).render('website/registro', {
      title: 'Crear cuenta', datos, errores: { general: 'El registro requiere la base de datos.' }
    });
  }
  try {
    await createDiner({
      email: datos.correo, passwordHash: hashPassword(password),
      names: datos.nombres, lastNames: datos.apellidos, phone: datos.telefono,
    });
  } catch (error) {
    const duplicate = (error?.parent?.code || error?.original?.code) === '23505';
    if (!duplicate) console.error('[registro]', error);
    return res.status(duplicate ? 400 : 503).render('website/registro', {
      title: 'Crear cuenta', datos,
      errores: duplicate ? { correo: 'Ya existe una cuenta con este correo.' }
        : { general: 'No se pudo crear la cuenta. Inténtalo de nuevo más tarde.' },
    });
  }

  // 5. Mandarlo al login con un mensaje de éxito y su correo ya escrito
  req.flash('success', 'Tu cuenta fue creada. Ya puedes iniciar sesión.');
  req.flash('correo', datos.correo);
  return res.redirect('/login');
}

// ---------------------------------------------------------------
// Registrar mi local (HU-1)
// El local queda "pendiente" hasta que un administrador revise su RUC y ubicación.
// ---------------------------------------------------------------
const SEDES = ['Monterrico'];
const RUC = /^(10|20)[0-9]{9}$/;                  // 11 dígitos: 10 (persona natural) o 20 (empresa)
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;      // algo@algo.algo

function validarRegistroLocal(d) {
  const errores = {};

  if (!d.nombreComercial) errores.nombreComercial = 'Ingresa el nombre comercial.';
  else if (d.nombreComercial.length < 3) errores.nombreComercial = 'Debe tener al menos 3 caracteres.';
  else if (d.nombreComercial.length > 60) errores.nombreComercial = 'Usa como máximo 60 caracteres.';

  if (!RUC.test(d.ruc)) errores.ruc = 'El RUC tiene 11 dígitos y empieza con 10 o 20.';
  else if (USUARIOS.some(u => u.ruc === d.ruc)) errores.ruc = 'Ya hay un local registrado con este RUC.';

  if (!SEDES.includes(d.sede)) errores.sede = 'Selecciona una sede.';

  if (!d.ubicacion) errores.ubicacion = 'Indica dónde está el local dentro del campus.';
  else if (d.ubicacion.length > 100) errores.ubicacion = 'Usa como máximo 100 caracteres.';

  if (!d.correo) errores.correo = 'Ingresa un correo de contacto.';
  else if (!CORREO.test(d.correo)) errores.correo = 'El correo no tiene un formato válido.';
  else if (d.correo.length > 45) errores.correo = 'Usa como máximo 45 caracteres.';
  else if (USUARIOS.some(u => u.correo === d.correo)) errores.correo = 'Ya existe una cuenta con este correo.';

  validarCelular(errores, d.telefono);

  validarPassword(errores, d.password, d.confirmar);

  if (!d.autorizacion) errores.autorizacion = 'Debes declarar que cuentas con la autorización.';

  return errores;
}

function vistaRegistroLocal(res, status, datos) {
  return res.status(status).render('website/registro-local', {
    title: 'Registrar mi local',
    currentPage: 'registro-local',
    sedes: SEDES,
    datos: {},
    errores: {},
    enviado: false,
    ...datos
  });
}

export function registroLocal(req, res) {
  return vistaRegistroLocal(res, 200, {});
}

export async function registrarLocal(req, res) {
  const body = req.body || {};

  // 1. Leer y limpiar lo que llegó del formulario
  const datos = {
    nombreComercial: (body.nombreComercial || '').trim(),
    ruc:             (body.ruc || '').replace(/\s/g, ''),
    sede:            body.sede || '',
    ubicacion:       (body.ubicacion || '').trim(),
    correo:          (body.correo || '').trim().toLowerCase(),
    telefono:        (body.telefono || '').replace(/\s/g, ''),
    autorizacion:    body.autorizacion === '1'
  };
  const password  = body.password || '';
  const confirmar = body.confirmar || '';

  // 2. Validar en el servidor
  const errores = validarRegistroLocal({ ...datos, password, confirmar });

  // 3. Si hay errores, se vuelve a mostrar el formulario con lo que escribió (sin las contraseñas)
  if (Object.keys(errores).length > 0) {
    return vistaRegistroLocal(res, 400, { datos, errores });
  }

  // 4. Persistir la solicitud. Todavía no se crea ni se publica un local.
  if (!databaseConfigured()) {
    return vistaRegistroLocal(res, 503, {
      datos, errores: { general: 'El registro de locales requiere la base de datos. Inténtalo cuando el servicio esté disponible.' }
    });
  }
  try {
    const usados = await conflicts(datos.correo, datos.ruc);
    if (usados.email_used || usados.email_pending) errores.correo = 'Ya existe una cuenta o solicitud con este correo.';
    if (usados.ruc_used || usados.ruc_pending) errores.ruc = 'Ya existe un local o solicitud con este RUC.';
    if (Object.keys(errores).length) return vistaRegistroLocal(res, 400, { datos, errores });
    await createApplication({
      businessName: datos.nombreComercial, ruc: datos.ruc, campusSite: datos.sede,
      campusLocation: datos.ubicacion, email: datos.correo, phone: datos.telefono,
      passwordHash: hashPassword(password),
    });
  } catch (error) {
    console.error('[registro-local]', error);
    const missingMigration = ['42P01', '42703'].includes(error?.parent?.code || error?.original?.code);
    return vistaRegistroLocal(res, 503, {
      datos, errores: { general: missingMigration
        ? 'El registro de locales estará disponible cuando se apliquen las migraciones pendientes.'
        : 'No se pudo guardar la solicitud. Inténtalo de nuevo más tarde.' }
    });
  }

  // 5. Mostrar la confirmación "Solicitud enviada"
  return vistaRegistroLocal(res, 201, { enviado: true, datos });
}


export async function ingresar(req, res) {
  const body = req.body || {};   // en Express 5, si el formulario llega vacío req.body es undefined
  const correo = (body.correo || '').trim().toLowerCase();
  const password = body.password || '';

  // Vuelve a mostrar el login con un mensaje de error
  const fallo = (status, mensaje, detalle = null, tipoError = null) =>
    res.status(status).render('website/login', {
      title: 'Iniciar sesión',
      mensaje,
      detalle,
      tipoError,
      correo
    });

  // 1. Validación en el servidor (no se confía en el navegador)
  if (!correo || !password) {
    return fallo(400, 'Completa tu correo y tu contraseña.');
  }

  // 2. ¿Está bloqueado por demasiados intentos?
  const ahora = Date.now();
  if (req.session.bloqueoHasta && ahora < req.session.bloqueoHasta) {
    const minutos = Math.ceil((req.session.bloqueoHasta - ahora) / 60000);
    return fallo(429, 'Demasiados intentos fallidos.', `Inténtalo de nuevo en ${minutos} min.`);
  }

  // 3. Buscar al usuario
  let usuario = null;
  const source = 'database';
  if (databaseConfigured()) {
    try {
      // El usuario corto del administrador de demostración apunta a su correo SQL.
      const alias = USUARIOS.find(u => u.usuario === correo);
      const dbUser = await findLoginUser(alias?.correo || correo);
      if (dbUser && verifyPassword(password, dbUser.password)) {
        usuario = {
          id: Number(dbUser.id), correo: dbUser.email,
          nombre: dbUser.display_name || dbUser.venue_name || dbUser.diner_name || dbUser.email,
          rol: { comensal: 'comensal', local: 'local', administrador: 'administrador' }[dbUser.profile],
          versionSesion: Number(dbUser.session_version || 0), bloqueado: dbUser.is_blocked,
        };
      }
    } catch (error) {
      console.error('[login] No se pudo consultar la cuenta:', error);
      return fallo(503, 'No se pudo verificar tu cuenta.', 'Inténtalo de nuevo más tarde.');
    }
  } else {
    return fallo(503, 'No se pudo verificar tu cuenta.', 'La base de datos no está configurada.');
  }

  if (!usuario) {
    req.session.intentosLogin = (req.session.intentosLogin || 0) + 1;
    const restantes = MAX_INTENTOS - req.session.intentosLogin;

    if (restantes <= 0) {
      req.session.intentosLogin = 0;
      req.session.bloqueoHasta = ahora + MINUTOS_BLOQUEO * 60 * 1000;
      return fallo(429, 'Demasiados intentos fallidos.', `Inténtalo de nuevo en ${MINUTOS_BLOQUEO} min.`);
    }

    return fallo(
      403,
      `Correo o contraseña incorrectos. Te quedan ${restantes} ${restantes === 1 ? 'intento' : 'intentos'}.`
    );
  }

  // Un bloqueo administrativo impide entrar incluso con contraseña correcta.
  // El estado SQL es la fuente de verdad para todas las cuentas.
  if (usuario.estado === 'bloqueado' || usuario.bloqueado) {
    return fallo(403, 'Tu cuenta ha sido bloqueada', 'Por ahora no puedes iniciar sesión. Solicita al administrador que reactive tu cuenta.', 'bloqueo');
  }
  if (usuario.estado === 'rechazado') {
    return fallo(403, 'La solicitud de tu local fue rechazada.', usuario.motivoDecision || null);
  }
  try {
    if (await isDbEmailBlocked(usuario.correo)) {
      return fallo(403, 'Tu cuenta ha sido bloqueada', 'Por ahora no puedes iniciar sesión. Solicita al administrador que reactive tu cuenta.', 'bloqueo');
    }
  } catch (error) {
    console.error('[login] No se pudo verificar el bloqueo de la cuenta:', error);
    return fallo(503, 'No se pudo verificar el estado de tu cuenta.', 'Inténtalo de nuevo más tarde.');
  }

  // Un local recién registrado no entra hasta que el administrador lo habilite
  if (usuario.estado === 'pendiente') {
    return fallo(403, 'Tu local está en revisión.', 'Te avisaremos por correo cuando quede habilitado.');
  }

  // 4. Credenciales correctas: se crea una sesión nueva
  req.session.regenerate((err) => {
    if (err) {
      return res.status(500).send('Error al iniciar la sesión');
    }

    // `user` lo usa requireAuth / viewSession; username y role son compatibles con los middlewares del profe
    req.session.user = {
      id: usuario.id,
      username: usuario.correo,
      nombre: usuario.nombre,
      role: usuario.rol,
      source
    };
    req.session.username = usuario.correo;
    req.session.role = usuario.rol;
    req.session.versionSesion = usuario.versionSesion || 0;   // ver cambiarPassword en Mi cuenta

    // "Recordarme": la sesión dura 30 días
    if (body.recordarme) {
      req.session.cookie.maxAge = 30 * 24 * 60 * 60 * 1000;
    }

    return req.session.save((err2) => {
      if (err2) {
        return res.status(500).send('Error al guardar la sesión');
      }
      return res.redirect(RUTA_POR_ROL[usuario.rol] || '/');
    });
  });
}

export function localesPublicos(req, res) {
  // El comensal ya logueado ve la misma página en su panel (con carrito)
  if (req.session.role === 'comensal') {
    return res.redirect('/comensal' + req.originalUrl);
  }

  return res.render('website/locales', {
    title: 'Locales'
  });
}

// ---------------------------------------------------------------
// Recuperar contraseña (HU-1) · 3 pasos
//   Paso 1: GET  /reset-password          → pide el correo
//   Paso 2: POST /reset-password          → "Revisa tu correo" (se genera el enlace)
//   Paso 3: GET  /reset-password/:token   → formulario de contraseña nueva
//           POST /reset-password/:token   → guarda la contraseña nueva
// ---------------------------------------------------------------
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

function vistaReset(res, status, datos) {
  return res.status(status).render('website/reset-password', {
    title: 'Recuperar contraseña',
    paso: 1,
    correo: '',
    error: null,
    enlaceDemo: null,
    token: null,
    errores: {},
    ...datos
  });
}

// Busca el enlace y comprueba que no haya expirado
async function enlaceValido(token) {
  if (!/^[a-f0-9]{48}$/.test(token || '')) return null;
  return findPasswordReset(hashToken(token));
}

// Paso 1
export function resetPassword(req, res) {
  return vistaReset(res, 200, {});
}

// Paso 1 → Paso 2
export async function enviarEnlace(req, res) {
  const body = req.body || {};
  const correo = (body.correo || '').trim().toLowerCase();

  // 1. Validar el correo
  let error = null;
  if (!correo) error = 'Ingresa tu correo institucional.';
  else if (!correo.endsWith('@aloe.ulima.edu.pe') && !correo.endsWith('@ulima.edu.pe')) {
    error = 'Debe terminar en @aloe.ulima.edu.pe o @ulima.edu.pe';
  }
  if (error) {
    return vistaReset(res, 400, { paso: 1, correo, error });
  }

  // 2. Si la cuenta existe, se genera un enlace secreto que vence en 60 minutos
  let enlaceDemo = null;
  if (!databaseConfigured()) return vistaReset(res, 503, { paso: 1, correo, error: 'La base de datos no está disponible.' });
  const token = crypto.randomBytes(24).toString('hex');
  if (await setPasswordReset(correo, hashToken(token))) {

    // El proyecto no envía correos reales: el "correo" se simula en la consola del servidor
    const enlace = `/reset-password/${token}`;
    console.log(`[Correo simulado] Para: ${correo} · Enlace: ${enlace}`);
    if (process.env.NODE_ENV !== 'production') enlaceDemo = enlace;
  }

  // 3. Se muestra "Revisa tu correo" exista o no la cuenta,
  //    así nadie puede averiguar qué correos están registrados
  return vistaReset(res, 200, { paso: 2, correo, enlaceDemo });
}

// Paso 3: abrir el enlace
export async function nuevaPassword(req, res) {
  const enlace = await enlaceValido(req.params.token);
  if (!enlace) {
    return vistaReset(res, 400, { paso: 'invalido' });
  }
  return vistaReset(res, 200, { paso: 3, token: req.params.token });
}

// Paso 3: guardar la contraseña nueva
export async function guardarPassword(req, res) {
  const body = req.body || {};
  const password  = body.password || '';
  const confirmar = body.confirmar || '';
  const token = req.params.token;

  const enlace = await enlaceValido(token);
  if (!enlace) {
    return vistaReset(res, 400, { paso: 'invalido' });
  }

  // Mismas reglas que en el registro
  const errores = {};
  validarPassword(errores, password, confirmar);

  if (Object.keys(errores).length > 0) {
    return vistaReset(res, 400, { paso: 3, token, errores });
  }

  // Se cambia la contraseña y el enlace deja de servir (solo se usa una vez)
  const correo = await consumePasswordReset(hashToken(token), hashPassword(password));
  if (!correo) return vistaReset(res, 400, { paso: 'invalido' });

  req.flash('success', 'Tu contraseña fue actualizada. Ya puedes iniciar sesión.');
  req.flash('correo', correo);
  return res.redirect('/login');
}


export function logout(req, res) {
  req.session.destroy(err => {
    if (err) {
      console.error('Error al cerrar sesión:', err);
      return res.redirect('/');
    }

    // Limpia la cookie de sesión (opcional pero recomendado)
    res.clearCookie('connect.sid');

    // Evita que el botón "atrás" muestre el panel desde caché
    res.set('Cache-Control', 'no-store');

    // Redirige al login
    res.redirect('/login');
  });
}
