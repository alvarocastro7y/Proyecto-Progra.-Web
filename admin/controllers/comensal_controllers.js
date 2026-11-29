// admin/controllers/comensal_controllers.js
import { validarPassword, validarNombres, validarCelular } from '../../website/validaciones.js';
import { findDinerAccount, updateDinerAccount, updateAccountPassword } from '../../website/auth_repository.js';
import { hashPassword, verifyPassword } from '../../website/passwords.js';

// Pestañas de la cabecera (views/partials/_navbar_comensal.ejs)
const PESTANAS = ['locales', 'pedidos', 'calificaciones', 'cuenta'];

export function panelComensal(req, res) {
  // '/comensal/pedidos/1234' → 'pedidos'
  const seccion = req.path.split('/')[2];

  return res.render('comensal/home', {
    title: 'CoffeeBreak',
    currentPage: PESTANAS.includes(seccion) ? seccion : ''
  });
}

// ---------------------------------------------------------------
// Mi cuenta (HU-1 · mockup 1.6)
//   GET  /comensal/cuenta           → muestra los dos formularios
//   POST /comensal/cuenta/datos     → guarda nombres, apellidos y teléfono
//   POST /comensal/cuenta/password  → cambia la contraseña
// ---------------------------------------------------------------
async function vistaCuenta(req, res, status, extra) {
  const usuario = await findDinerAccount(req.session.user.id);
  if (!usuario) return res.status(404).send('No se encontró la cuenta de comensal.');

  return res.status(status).render('comensal/cuenta', {
    title: 'Mi cuenta',
    currentPage: 'cuenta',
    correo: usuario.email,
    // Por defecto se muestran los datos guardados; si hubo errores, lo que escribió
    datos: { nombres: usuario.names || '', apellidos: usuario.last_names || '', telefono: usuario.phone || '' },
    erroresDatos: {},
    erroresPassword: {},
    okDatos: req.flash('okDatos')[0] || null,
    okPassword: req.flash('okPassword')[0] || null,
    ...extra
  });
}

export async function cuenta(req, res) {
  return vistaCuenta(req, res, 200, {});
}

export async function guardarDatos(req, res) {
  const body = req.body || {};
  const datos = {
    nombres:   (body.nombres || '').trim(),
    apellidos: (body.apellidos || '').trim(),
    telefono:  (body.telefono || '').replace(/\s/g, '')
  };

  // El correo no se recibe: no es editable
  const errores = {};
  validarNombres(errores, datos.nombres, datos.apellidos);
  validarCelular(errores, datos.telefono);

  if (Object.keys(errores).length > 0) {
    return vistaCuenta(req, res, 400, { datos, erroresDatos: errores });
  }

  await updateDinerAccount(req.session.user.id, {
    names: datos.nombres, lastNames: datos.apellidos, phone: datos.telefono,
  });

  // La cabecera muestra el nombre desde la sesión: se actualiza también ahí
  req.session.user.nombre = `${datos.nombres} ${datos.apellidos}`;

  req.flash('okDatos', 'Guardamos tus datos. Los cambios se aplican a tus próximos pedidos.');
  return res.redirect('/comensal/cuenta');
}

export async function cambiarPassword(req, res) {
  const body = req.body || {};
  const actual    = body.actual || '';
  const password  = body.password || '';
  const confirmar = body.confirmar || '';

  const usuario = await findDinerAccount(req.session.user.id);
  if (!usuario) return res.status(404).send('No se encontró la cuenta de comensal.');
  const errores = {};

  if (!actual) errores.actual = 'Ingresa tu contraseña actual.';
  else if (!verifyPassword(actual, usuario.password)) errores.actual = 'La contraseña actual no es correcta.';

  validarPassword(errores, password, confirmar);

  if (!errores.password && actual && password === actual) {
    errores.password = 'La nueva contraseña debe ser distinta de la actual.';
  }

  if (Object.keys(errores).length > 0) {
    return vistaCuenta(req, res, 400, { erroresPassword: errores });
  }

  // Se cierran las demás sesiones: al subir la versión, requireAuth rechaza las sesiones con la versión vieja.
  // Esta sesión se actualiza para que siga abierta.
  req.session.versionSesion = await updateAccountPassword(usuario.id, hashPassword(password));

  req.flash('okPassword', 'Tu contraseña fue actualizada. Cerramos tus demás sesiones.');
  return res.redirect('/comensal/cuenta');
}
