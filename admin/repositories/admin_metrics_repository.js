// HU-7: consultas agregadas de pedidos y ventas. Las ventas solo incluyen
// pedidos entregados; los rechazados y cancelados siguen contando como pedidos.
import { QueryTypes } from 'sequelize';
import sequelize from '../../configs/database.js';

const query = (sql, replacements) => sequelize.query(sql, { replacements, type: QueryTypes.SELECT });

export async function readMetrics({ from, to, venueId }) {
  const params = { from, to, ...(venueId ? { venueId } : {}) };
  const orderVenue = venueId ? 'AND o.venue_id = :venueId' : '';
  const venueFilter = venueId ? 'WHERE v.id = :venueId' : '';
  const productVenue = venueId ? 'AND v.id = :venueId' : '';
  // `created` se guarda sin zona horaria en UTC; el período del panel usa Lima.
  const createdLima = "(o.created AT TIME ZONE 'UTC' AT TIME ZONE 'America/Lima')";
  const dateFilter = `DATE(${createdLima}) BETWEEN CAST(:from AS date) AND CAST(:to AS date)`;
  const delivered = "lower(os.name) = 'entregado'";

  const [summary, byDay, byVenue, byHour, topProducts, inactiveProducts, venues] = await Promise.all([
    query(`
      SELECT COUNT(*)::int AS orders,
             COUNT(*) FILTER (WHERE ${delivered})::int AS delivered_orders,
             COUNT(*) FILTER (WHERE lower(os.name) = 'cancelado')::int AS cancelled_orders,
             COALESCE(SUM(o.total) FILTER (WHERE ${delivered}), 0) AS sales
      FROM orders o JOIN order_statuses os ON os.id = o.order_status_id
      WHERE ${dateFilter} ${orderVenue}
    `, params),
    query(`
      SELECT TO_CHAR(DATE(${createdLima}), 'YYYY-MM-DD') AS date,
             COUNT(*)::int AS orders,
             COALESCE(SUM(o.total) FILTER (WHERE ${delivered}), 0) AS sales
      FROM orders o JOIN order_statuses os ON os.id = o.order_status_id
      WHERE ${dateFilter} ${orderVenue}
      GROUP BY DATE(${createdLima}) ORDER BY DATE(${createdLima})
    `, params),
    query(`
      SELECT v.id AS venue_id, v.business_name AS name,
             COUNT(o.id)::int AS orders,
             COALESCE(SUM(o.total) FILTER (WHERE ${delivered}), 0) AS sales
      FROM venues v
      LEFT JOIN orders o ON o.venue_id = v.id AND ${dateFilter}
      LEFT JOIN order_statuses os ON os.id = o.order_status_id
      ${venueFilter}
      GROUP BY v.id, v.business_name ORDER BY sales DESC, v.business_name
    `, params),
    query(`
      SELECT LPAD(EXTRACT(HOUR FROM o.pickup_time)::int::text, 2, '0') || ':00' AS hour,
             COUNT(*)::int AS orders,
             COALESCE(SUM(o.total) FILTER (WHERE ${delivered}), 0) AS sales
      FROM orders o JOIN order_statuses os ON os.id = o.order_status_id
      WHERE ${dateFilter} ${orderVenue}
      GROUP BY EXTRACT(HOUR FROM o.pickup_time) ORDER BY EXTRACT(HOUR FROM o.pickup_time)
    `, params),
    query(`
      SELECT p.id AS product_id, p.name,
             SUM(oi.quantity)::int AS quantity,
             COALESCE(SUM((oi.unit_price + COALESCE(extras.amount, 0)) * oi.quantity), 0) AS sales
      FROM order_items oi
      JOIN products p ON p.id = oi.product_id
      JOIN categories c ON c.id = p.category_id
      JOIN venues v ON v.id = c.venue_id
      JOIN orders o ON o.id = oi.order_id
      JOIN order_statuses os ON os.id = o.order_status_id
      LEFT JOIN (
        SELECT order_item_id, SUM(extra_price) AS amount
        FROM order_item_options GROUP BY order_item_id
      ) extras ON extras.order_item_id = oi.id
      WHERE ${dateFilter} AND ${delivered} ${orderVenue}
      GROUP BY p.id, p.name ORDER BY quantity DESC, sales DESC LIMIT 10
    `, params),
    query(`
      SELECT p.id AS product_id, p.name, v.business_name AS venue_name,
             MAX(o.created) AS last_sold_at
      FROM products p
      JOIN categories c ON c.id = p.category_id
      JOIN venues v ON v.id = c.venue_id
      LEFT JOIN order_items oi ON oi.product_id = p.id
      LEFT JOIN orders o ON o.id = oi.order_id
        AND EXISTS (SELECT 1 FROM order_statuses os WHERE os.id = o.order_status_id AND ${delivered})
      WHERE p.deleted_at IS NULL ${productVenue}
      GROUP BY p.id, p.name, v.business_name
      HAVING COUNT(o.id) FILTER (WHERE ${dateFilter}) = 0
      ORDER BY last_sold_at NULLS FIRST, p.name LIMIT 10
    `, params),
    query('SELECT id, business_name AS name FROM venues ORDER BY business_name', params),
  ]);

  return { summary: summary[0], byDay, byVenue, byHour, topProducts, inactiveProducts, venues };
}
