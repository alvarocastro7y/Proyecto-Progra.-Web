// configs/middlewares.js
import { buscarUsuarioPorId } from '../website/usuarios.js';
import Venue from '../admin/models/venue.js';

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

export function requireAuth(req, res, next) {
  const isAuthenticated = req.session && req.session.user && req.session.user.id;

  if (isAuthenticated) {
    // Si cambió su contraseña en otra sesión (o la cuenta ya no existe), esta sesión deja de valer
    const usuario = buscarUsuarioPorId(req.session.user.id);
    const sesionVigente = usuario && (usuario.versionSesion || 0) === (req.session.versionSesion || 0);
    if (!sesionVigente) {
      return req.session.destroy(() => res.redirect('/login'));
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
    return res.redirect(`/${req.session.role}`);
  }

  next();
}

export function soloRolComensal(req, res, next) {
  if (req.session.role !== 'comensal') {
    return noAutorizado(res, 'Debes tener una cuenta para entrar');
  }
  next();
}

export function soloLocal(req, res, next) {
  if (req.session.role !== 'local') {
    return noAutorizado(res, 'Debes tener cuenta de encargado para entrar');
  }
  next();
}

export function soloRolAdmin(req, res, next) {
  if (req.session.role !== 'administrador') {
    return noAutorizado(res, 'Debes ser administrador para entrar');
  }
  next();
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

// Solo el encargado dueño del local (venues.user_id) puede usar las rutas /venues/:id del panel.
// Responde 403 tanto si el local es de otro encargado como si no existe, para no revelar qué ids hay.
export async function soloDuenoLocal(req, res, next) {
  const id = Number(req.params.id);
  const denegar = (status, message) => res.status(status).json({
    success: false, message, data: null, error: message
  });
  if (!Number.isInteger(id) || id <= 0) return denegar(400, 'Identificador de local inválido.');
  try {
    const venue = await Venue.findOne({ where: { id, user_id: req.session.user.id }, attributes: ['id'] });
    if (!venue) return denegar(403, 'No tienes acceso a este local.');
    return next();
  } catch (error) {
    console.error(error);
    return denegar(500, 'Error interno del servidor');
  }
}
