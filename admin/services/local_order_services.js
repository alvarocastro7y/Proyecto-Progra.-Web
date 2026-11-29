// Pedidos del encargado: acceso por local y cambios de estado con historial.
import { QueryTypes } from 'sequelize';
import sequelize from '../../configs/database.js';
import { canManage, listManageableByUser } from '../repositories/venue_repositories.js';

const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
const query = (text, replacements = {}, transaction) => sequelize.query(text, {
  replacements, transaction, type: QueryTypes.SELECT,
});
const estados = {
  recibido: 'Recibido', preparacion: 'En preparación', listo: 'Listo para recoger',
  entregado: 'Entregado', rechazado: 'Rechazado', no_recogido: 'No recogido',
};
const siguientes = {
  recibido: ['preparacion', 'rechazado'],
  preparacion: ['listo', 'recibido', 'rechazado'],
  listo: ['preparacion', 'entregado', 'no_recogido'],
};
const claveEstado = name => Object.keys(estados).find(key => estados[key].toLowerCase() === name.toLowerCase());

export async function listLocalOrders(userId) {
  const venues = await listManageableByUser(userId);
  const ids = venues.map(venue => Number(venue.id));
  if (!ids.length) return [];
  const orders = await query(`
    SELECT o.id, o.code, o.venue_id, o.total, o.rejection_reason,
           to_char(o.pickup_time, 'YYYY-MM-DD') AS pickup_date,
           to_char(o.pickup_time, 'HH24:MI') AS pickup_slot,
           s.name AS status, d.names || ' ' || d.last_names AS diner_name,
           d.phone AS diner_phone, u.email AS diner_email,
           (SELECT COUNT(*)::int FROM orders x WHERE x.diner_id = d.id) AS diner_order_count,
           (SELECT COUNT(*)::int FROM orders x JOIN order_statuses xs ON xs.id = x.order_status_id
            WHERE x.diner_id = d.id AND lower(xs.name) = 'no recogido') AS diner_missed_count
    FROM orders o JOIN order_statuses s ON s.id = o.order_status_id
    JOIN diners d ON d.id = o.diner_id JOIN users u ON u.id = d.user_id
    WHERE o.venue_id IN (:ids)
    ORDER BY o.pickup_time DESC, o.id DESC
  `, { ids });
  if (!orders.length) return [];
  const orderIds = orders.map(order => order.id);
  const [items, options, history] = await Promise.all([
    query(`SELECT id, order_id, product_name, unit_price, quantity, notes FROM order_items
           WHERE order_id IN (:ids) ORDER BY id`, { ids: orderIds }),
    query(`SELECT io.order_item_id, io.group_name, io.option_name, io.extra_price
           FROM order_item_options io JOIN order_items i ON i.id = io.order_item_id
           WHERE i.order_id IN (:ids) ORDER BY io.id`, { ids: orderIds }),
    query(`SELECT h.order_id, s.name AS status, h.reason,
                  to_char(h.created AT TIME ZONE 'UTC' AT TIME ZONE 'America/Lima', 'HH24:MI') AS changed_at
           FROM order_status_history h JOIN order_statuses s ON s.id = h.order_status_id
           WHERE h.order_id IN (:ids) ORDER BY h.id`, { ids: orderIds }),
  ]);
  return orders.map(order => ({
    ...order,
    status_key: claveEstado(order.status),
    items: items.filter(item => item.order_id === order.id).map(item => ({
      ...item, options: options.filter(option => option.order_item_id === item.id),
    })),
    history: history.filter(event => event.order_id === order.id),
  }));
}

export async function changeLocalOrder(userId, code, body, existingTransaction = null) {
  const venueId = Number(body?.venue_id);
  const next = body?.status;
  const motivo = typeof body?.motivo === 'string' ? body.motivo.trim() : '';
  const detalle = typeof body?.detalle === 'string' ? body.detalle.trim() : '';
  if (!Number.isInteger(venueId) || venueId < 1 || !/^PED-\d{1,6}$/.test(code) || !estados[next])
    fail(400, 'Local, código o estado inválido.');
  if (!(await canManage(userId, venueId))) fail(403, 'No tienes acceso a este local.');
  if (next === 'rechazado' && (!motivo || motivo.length + detalle.length + 2 > 200))
    fail(400, 'Indica un motivo de rechazo de hasta 200 caracteres.');
  const cambiar = async transaction => {
    const [order] = await query(`
      SELECT o.id, s.name AS status,
             o.pickup_time + INTERVAL '15 minutes' < (NOW() AT TIME ZONE 'America/Lima') AS pickup_expired
      FROM orders o
      JOIN order_statuses s ON s.id = o.order_status_id
      WHERE o.code = :code AND o.venue_id = :venueId FOR UPDATE OF o
    `, { code, venueId }, transaction);
    if (!order) fail(404, 'Pedido no encontrado en este local.');
    if (!siguientes[claveEstado(order.status)]?.includes(next))
      fail(409, 'El pedido cambió de estado. Actualiza la bandeja e inténtalo de nuevo.');
    if (next === 'no_recogido' && !order.pickup_expired)
      fail(409, 'Espera 15 minutos después de la hora de recojo para marcarlo como no recogido.');
    const [status] = await query('SELECT id FROM order_statuses WHERE name = :name',
      { name: estados[next] }, transaction);
    if (!status) fail(500, 'Falta el estado del pedido en SQL.');
    const reason = next === 'rechazado' ? `${motivo}${detalle ? `: ${detalle}` : ''}` : null;
    await query(`UPDATE orders SET order_status_id = :statusId, updated = NOW(),
                 rejection_reason = CASE WHEN :isRejected THEN :reason ELSE rejection_reason END,
                 delivered_at = CASE WHEN :isDelivered THEN NOW() ELSE delivered_at END
                 WHERE id = :orderId`, {
      statusId: status.id, isRejected: next === 'rechazado', isDelivered: next === 'entregado',
      reason, orderId: order.id,
    }, transaction);
    await query(`INSERT INTO order_status_history (order_id, order_status_id, changed_by, reason)
                 VALUES (:orderId, :statusId, :userId, :reason)`,
      { orderId: order.id, statusId: status.id, userId, reason }, transaction);
  };
  if (existingTransaction) await cambiar(existingTransaction);
  else await sequelize.transaction(cambiar);
  return { code, status: estados[next] };
}
