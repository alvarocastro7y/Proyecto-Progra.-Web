// Respuestas JSON del panel HU-7. Los servicios conservan la lógica de negocio.
import { getMetrics } from '../services/admin_metrics_service.js';
import { listAccounts, getAccount, setBlocked, listRequests, decideRequest } from '../services/admin_accounts_service.js';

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
