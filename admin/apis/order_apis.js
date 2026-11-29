import { createOrder } from '../services/order_services.js';
import { listOrders, getOrder, cancelOrder } from '../services/order_read_services.js';

function responderError(res, error, action) {
  if (!error.status) console.error(`[orders.${action}]`, error);
  return res.status(error.status || 500).json({
    success: false,
    message: error.status ? error.message : 'No se pudo consultar el pedido.',
    data: null,
    error: error.status ? error.message : 'Error interno',
  });
}

export async function create(req, res) {
  try {
    const order = await createOrder(req.session.user.id, req.body);
    return res.status(201).json({ success: true, message: 'Pedido confirmado.', data: order, error: null });
  } catch (error) {
    return responderError(res, error, 'create');
  }
}

export async function list(req, res) {
  try {
    const pedidos = await listOrders(req.session.user.id);
    return res.json({ success: true, data: pedidos, error: null });
  } catch (error) { return responderError(res, error, 'list'); }
}

export async function detail(req, res) {
  try {
    const pedido = await getOrder(req.session.user.id, req.params.code);
    return res.json({ success: true, data: pedido, error: null });
  } catch (error) { return responderError(res, error, 'detail'); }
}

export async function cancel(req, res) {
  try {
    const pedido = await cancelOrder(req.session.user.id, req.params.code);
    return res.json({ success: true, message: 'Pedido cancelado.', data: pedido, error: null });
  } catch (error) { return responderError(res, error, 'cancel'); }
}
