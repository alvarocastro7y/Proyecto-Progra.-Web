// Respuestas JSON del panel HU-7. Los servicios conservan la lógica de negocio.
import { getMetrics } from '../services/admin_metrics_service.js';
import { listAccounts, getAccount, setBlocked, listRequests, decideRequest } from '../services/admin_accounts_service.js';
import { getAdminProfile, updateAdminName, changeAdminPassword } from '../services/admin_profile_service.js';

const respond = (operation, message = 'Consulta realizada.') => async (req, res) => {
  try {
    const data = await operation(req);
    return res.json({ success: true, message, data, error: null });
  } catch (error) {
    if (!error.status) console.error('[admin API]', error);
    const status = error.status || 500;
    const detail = error.status ? error.message : 'Error interno del servidor';
    return res.status(status).json({ success: false, message: detail, data: null, error: detail });
  }
};

export const metrics = respond(req => getMetrics(req.query));
export const profile = respond(req => getAdminProfile(req.session.user));
export const saveProfile = respond(async req => {
  req.session.user.nombre = await updateAdminName(req.session.user.id, req.body?.name);
  return getAdminProfile(req.session.user);
}, 'Nombre actualizado.');
export const savePassword = respond(async req => {
  req.session.versionSesion = await changeAdminPassword(
    req.session.user.id, req.body?.current, req.body?.password, req.body?.confirmation
  );
  // Una sesión anterior al login SQL también continúa validándose en la base.
  req.session.user.source = 'database';
  return getAdminProfile(req.session.user);
}, 'Contraseña actualizada. Se cerraron las demás sesiones.');
export const accounts = respond(req => listAccounts(req.query));
export const account = respond(req => getAccount(req.params.id));
export const block = respond(
  req => setBlocked(req.params.id, req.body?.blocked, req.body?.reason, req.session.user.id),
  'Estado de la cuenta actualizado.'
);
export const requests = respond(() => listRequests());
export const decide = respond(
  req => decideRequest(req.params.id, req.body?.approved, req.body?.reason, req.session.user.id),
  'Solicitud resuelta.'
);
