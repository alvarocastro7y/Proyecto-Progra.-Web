import { listLocalOrders, changeLocalOrder } from '../services/local_order_services.js';

function errorResponse(res, error) {
  if (!error.status) console.error('[local orders]', error);
  return res.status(error.status || 500).json({
    success: false, message: error.status ? error.message : 'No se pudo actualizar el pedido.',
    data: null, error: error.status ? error.message : 'Error interno',
  });
}

export async function list(req, res) {
  try { return res.json({ success: true, data: await listLocalOrders(req.session.user.id), error: null }); }
  catch (error) { return errorResponse(res, error); }
}

export async function changeStatus(req, res) {
  try {
    const result = await changeLocalOrder(req.session.user.id, req.params.code, req.body);
    return res.json({ success: true, data: result, error: null });
  } catch (error) { return errorResponse(res, error); }
}
