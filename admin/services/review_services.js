// Valoraciones del comensal. La propiedad y el estado del pedido se verifican en SQL.
import { QueryTypes } from 'sequelize';
import sequelize from '../../configs/database.js';

const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
const query = (statement, replacements = {}, transaction) => sequelize.query(statement, {
  replacements, transaction, type: QueryTypes.SELECT,
});
const validScore = value => Number.isInteger(value) && value >= 1 && value <= 5;
const comment = value => {
  if (value == null) return null;
  if (typeof value !== 'string' || value.trim().length > 500) fail(400, 'El comentario debe tener 500 caracteres o menos.');
  return value.trim() || null;
};

export async function listReviews(userId, code = null) {
  const reviews = await query(`
    SELECT vr.id, vr.score, vr.comment, vr.created, o.code AS order_code,
           v.id AS venue_id, v.business_name AS venue_name
    FROM venue_reviews vr
    JOIN diners d ON d.id = vr.diner_id
    JOIN orders o ON o.id = vr.order_id
    JOIN venues v ON v.id = vr.venue_id
    WHERE d.user_id = :userId AND (:code IS NULL OR o.code = :code)
    ORDER BY vr.created DESC, vr.id DESC
  `, { userId, code });
  if (!reviews.length) return [];
  const products = await query(`
    SELECT pr.venue_review_id, pr.order_item_id, pr.score, pr.comment,
           oi.product_name
    FROM product_reviews pr JOIN order_items oi ON oi.id = pr.order_item_id
    WHERE pr.venue_review_id IN (:ids) ORDER BY pr.id
  `, { ids: reviews.map(review => review.id) });
  return reviews.map(review => ({
    ...review,
    products: products.filter(product => product.venue_review_id === review.id),
  }));
}

export async function createReview(userId, code, body = {}) {
  if (!/^PED-\d{1,6}$/.test(code)) fail(404, 'Pedido no encontrado.');
  if (!validScore(body.score)) fail(400, 'Califica el local de 1 a 5 estrellas.');
  const venueComment = comment(body.comment);
  const products = body.products ?? [];
  if (!Array.isArray(products) || products.length > 50) fail(400, 'La lista de productos no es válida.');
  const seen = new Set();
  const ratings = products.map(item => {
    const itemId = Number(item?.order_item_id);
    if (!Number.isSafeInteger(itemId) || itemId < 1 || seen.has(itemId) || !validScore(item?.score)) {
      fail(400, 'Cada producto debe tener una puntuación válida y aparecer una sola vez.');
    }
    seen.add(itemId);
    return { itemId, score: item.score, comment: comment(item.comment) };
  });

  await sequelize.transaction(async transaction => {
    // El bloqueo evita dos valoraciones simultáneas del mismo pedido.
    const [order] = await query(`
      SELECT o.id, o.venue_id, d.id AS diner_id, lower(s.name) AS status
      FROM orders o JOIN diners d ON d.id = o.diner_id
      JOIN order_statuses s ON s.id = o.order_status_id
      WHERE o.code = :code AND d.user_id = :userId FOR UPDATE OF o
    `, { code, userId }, transaction);
    if (!order) fail(404, 'Pedido no encontrado.');
    if (order.status !== 'entregado') fail(409, 'Solo se pueden valorar pedidos entregados.');
    const [existing] = await query('SELECT id FROM venue_reviews WHERE order_id = :orderId', {
      orderId: order.id,
    }, transaction);
    if (existing) fail(409, 'Este pedido ya fue valorado.');

    const items = ratings.length ? await query(`
      SELECT id, product_id FROM order_items WHERE order_id = :orderId
    `, { orderId: order.id }, transaction) : [];
    const ownItems = new Map(items.map(item => [Number(item.id), Number(item.product_id)]));
    if (ratings.some(rating => !ownItems.has(rating.itemId))) fail(400, 'Uno de los productos no pertenece al pedido.');

    const [review] = await query(`
      INSERT INTO venue_reviews (order_id, diner_id, venue_id, score, comment)
      VALUES (:orderId, :dinerId, :venueId, :score, :comment) RETURNING id
    `, {
      orderId: order.id, dinerId: order.diner_id, venueId: order.venue_id,
      score: body.score, comment: venueComment,
    }, transaction);
    for (const rating of ratings) {
      await query(`
        INSERT INTO product_reviews (venue_review_id, order_item_id, product_id, diner_id, score, comment)
        VALUES (:reviewId, :itemId, :productId, :dinerId, :score, :comment)
      `, {
        reviewId: review.id, itemId: rating.itemId, productId: ownItems.get(rating.itemId),
        dinerId: order.diner_id, score: rating.score, comment: rating.comment,
      }, transaction);
    }
  });
  const [saved] = await listReviews(userId, code);
  return saved;
}
