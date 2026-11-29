// Consultas del comensal: todas restringen los pedidos al usuario de sesión.
import { QueryTypes } from 'sequelize';
import sequelize from '../../configs/database.js';

const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
const sql = (query, replacements = {}, transaction) => sequelize.query(query, {
  replacements, transaction, type: QueryTypes.SELECT,
});

export async function listOrders(userId, code = null) {
  const pedidos = await sql(`
    SELECT o.id, o.code, o.total, o.subtotal, o.rejection_reason,
           to_char(o.pickup_time, 'YYYY-MM-DD') AS pickup_date,
           to_char(o.pickup_time, 'HH24:MI') AS pickup_slot,
           to_char(o.created, 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS created_at,
           v.id AS venue_id, v.business_name AS venue_name,
           v.campus_location AS venue_location, s.name AS status,
           vr.id AS review_id
    FROM orders o
    JOIN diners d ON d.id = o.diner_id
    JOIN venues v ON v.id = o.venue_id
    JOIN order_statuses s ON s.id = o.order_status_id
    LEFT JOIN venue_reviews vr ON vr.order_id = o.id
    WHERE d.user_id = :userId AND (:code IS NULL OR o.code = :code)
    ORDER BY o.created DESC, o.id DESC
  `, { userId, code });
  if (!pedidos.length) return [];
  const ids = pedidos.map(pedido => pedido.id);
  const [items, options, history] = await Promise.all([
    sql(`SELECT id, order_id, product_id, product_name, unit_price, quantity, notes
         FROM order_items WHERE order_id IN (:ids) ORDER BY id`, { ids }),
    sql(`SELECT oi.order_item_id, oi.group_name, oi.option_name, oi.extra_price,
                g.id AS group_id
         FROM order_item_options oi
         JOIN product_options po ON po.id = oi.product_option_id
         JOIN product_option_groups g ON g.id = po.option_group_id
         JOIN order_items i ON i.id = oi.order_item_id
         WHERE i.order_id IN (:ids) ORDER BY oi.id`, { ids }),
    sql(`SELECT h.order_id, s.name AS status, h.reason,
                to_char(h.created, 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS created_at
         FROM order_status_history h JOIN order_statuses s ON s.id = h.order_status_id
         WHERE h.order_id IN (:ids) ORDER BY h.id`, { ids }),
  ]);
  return pedidos.map(pedido => ({
    ...pedido,
    items: items.filter(item => item.order_id === pedido.id).map(item => ({
      ...item, options: options.filter(option => option.order_item_id === item.id),
    })),
    history: history.filter(evento => evento.order_id === pedido.id),
  }));
}

export async function getOrder(userId, code) {
  if (!/^PED-\d{1,6}$/.test(code)) fail(404, 'Pedido no encontrado.');
  const [pedido] = await listOrders(userId, code);
  if (!pedido) fail(404, 'Pedido no encontrado.');
  return pedido;
}

export async function cancelOrder(userId, code) {
  if (!/^PED-\d{1,6}$/.test(code)) fail(404, 'Pedido no encontrado.');
  await sequelize.transaction(async transaction => {
    const [pedido] = await sql(`
      SELECT o.id, lower(s.name) AS status,
             o.pickup_time > (NOW() AT TIME ZONE 'America/Lima') AS before_pickup,
             o.created >= NOW() - INTERVAL '5 minutes' AS within_limit
      FROM orders o JOIN diners d ON d.id = o.diner_id
      JOIN order_statuses s ON s.id = o.order_status_id
      WHERE d.user_id = :userId AND o.code = :code FOR UPDATE OF o
    `, { userId, code }, transaction);
    if (!pedido) fail(404, 'Pedido no encontrado.');
    if (pedido.status !== 'recibido' || !pedido.before_pickup || !pedido.within_limit)
      fail(409, 'El pedido ya no se puede cancelar. Solo se permite durante los primeros cinco minutos y antes del recojo.');
    const [estado] = await sql("SELECT id FROM order_statuses WHERE lower(name) = 'cancelado' LIMIT 1", {}, transaction);
    if (!estado) fail(500, 'Falta el estado Cancelado en la base de datos.');
    await sql(`UPDATE orders SET order_status_id = :statusId, cancelled_at = NOW(), updated = NOW()
               WHERE id = :orderId`, { statusId: estado.id, orderId: pedido.id }, transaction);
    await sql(`INSERT INTO order_status_history (order_id, order_status_id, changed_by)
               VALUES (:orderId, :statusId, :userId)`,
      { orderId: pedido.id, statusId: estado.id, userId }, transaction);
  });
  return getOrder(userId, code);
}
