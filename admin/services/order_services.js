// Creación de pedidos: el servidor valida la carta y conserva los precios de compra.
import { QueryTypes } from 'sequelize';
import sequelize from '../../configs/database.js';

const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
const entero = value => Number.isInteger(value) && value > 0;
const centimos = value => Math.round(Number(value) * 100);
const horaMinutos = value => Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5));
const DIA = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };

function fechaLima(now) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit',
    weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(now);
  const part = type => parts.find(item => item.type === type)?.value;
  return {
    fecha: `${part('year')}-${part('month')}-${part('day')}`,
    weekday: DIA[part('weekday')],
    minutos: Number(part('hour')) * 60 + Number(part('minute')),
  };
}

function validarEntrada(body, hoy) {
  const venueId = Number(body?.venue_id);
  if (!entero(venueId)) fail(400, 'Elige un local válido.');
  if (body?.pickup_date !== hoy.fecha) fail(400, 'El recojo debe ser hoy, según la hora de Lima.');
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(body?.pickup_slot || '') || horaMinutos(body.pickup_slot) % 30 !== 0)
    fail(400, 'Elige una franja de recojo válida.');
  if (!Array.isArray(body?.items) || !body.items.length || body.items.length > 30)
    fail(400, 'El pedido debe contener entre 1 y 30 productos.');
  const items = body.items.map(item => {
    const productId = Number(item.product_id);
    const quantity = Number(item.quantity);
    const optionIds = item.option_ids ?? [];
    const notes = item.notes ?? '';
    if (!entero(productId) || !entero(quantity) || quantity > 99 ||
        !Array.isArray(optionIds) || optionIds.length > 30 ||
        optionIds.some(id => !entero(Number(id))) || new Set(optionIds.map(Number)).size !== optionIds.length ||
        typeof notes !== 'string' || notes.length > 200)
      fail(400, 'Revisa las cantidades, opciones y notas del carrito (máximo 200 caracteres).');
    return { productId, quantity, optionIds: optionIds.map(Number), notes: notes.trim() };
  });
  return { venueId, items, pickupSlot: body.pickup_slot };
}

export async function createOrder(userId, body, now = new Date(), existingTransaction = null) {
  const hoy = fechaLima(now);
  const entrada = validarEntrada(body, hoy);
  if (!entero(Number(userId))) fail(403, 'Inicia sesión como comensal para comprar.');

  const crear = async transaction => {
    const query = (sql, replacements = {}) => sequelize.query(sql, { replacements, transaction, type: QueryTypes.SELECT });
    const [diner] = await query('SELECT id FROM diners WHERE user_id = :userId', { userId });
    if (!diner) fail(409, 'Esta cuenta aún no tiene perfil de comensal en la base de datos.');

    const [venue] = await query(`
      SELECT v.id, v.pickup_slot_minutes, lower(s.name) AS status,
             vs.opens_at, vs.closes_at, vs.is_closed
      FROM venues v JOIN venue_statuses s ON s.id = v.venue_status_id
      LEFT JOIN venue_schedules vs ON vs.venue_id = v.id AND vs.weekday = :weekday
      WHERE v.id = :venueId FOR UPDATE OF v
    `, { venueId: entrada.venueId, weekday: hoy.weekday });
    if (!venue) fail(404, 'El local ya no existe.');
    if (venue.status !== 'abierto' || !venue.opens_at || !venue.closes_at || venue.is_closed)
      fail(409, 'El local no está recibiendo pedidos en este horario.');

    const lineas = [];
    let subtotal = 0;
    let preparacion = Math.max(1, Number(venue.pickup_slot_minutes) || 1);
    for (const item of entrada.items) {
      const [product] = await query(`
        SELECT p.id, p.name, p.price, p.prep_time_minutes, p.deleted_at,
               lower(a.name) AS availability
        FROM products p JOIN categories c ON c.id = p.category_id
        JOIN product_availabilities a ON a.id = p.availability_id
        WHERE p.id = :productId AND c.venue_id = :venueId FOR UPDATE OF p
      `, { productId: item.productId, venueId: entrada.venueId });
      if (!product || product.deleted_at || product.availability !== 'disponible')
        fail(409, 'Un producto fue retirado o se agotó. Revisa el carrito.');
      preparacion = Math.max(preparacion, Number(product.prep_time_minutes) || 0);

      const rows = await query(`
        SELECT g.id AS group_id, g.name AS group_name, g.selection_type,
               g.is_required, g.max_choices, o.id AS option_id,
               o.name AS option_name, o.extra_price
        FROM product_option_groups g LEFT JOIN product_options o ON o.option_group_id = g.id
        WHERE g.product_id = :productId ORDER BY g.id, o.id
      `, { productId: item.productId });
      const groups = new Map();
      for (const row of rows) {
        if (!groups.has(row.group_id)) groups.set(row.group_id, { ...row, options: [] });
        if (row.option_id) groups.get(row.group_id).options.push(row);
      }
      const selected = [];
      for (const group of groups.values()) {
        const choices = group.options.filter(option => item.optionIds.includes(option.option_id));
        if ((group.is_required && !choices.length) ||
            (group.selection_type === 'single' && choices.length > 1) ||
            (group.max_choices && choices.length > group.max_choices))
          fail(409, `Revisa las opciones de «${group.group_name}».`);
        selected.push(...choices);
      }
      if (selected.length !== item.optionIds.length) fail(409, 'Una opción cambió o no pertenece al producto.');
      const base = centimos(product.price);
      const extras = selected.reduce((sum, option) => sum + centimos(option.extra_price), 0);
      if (!Number.isSafeInteger(base) || base < 0 || !Number.isSafeInteger(extras)) fail(500, 'Precio inválido en la carta.');
      subtotal += (base + extras) * item.quantity;
      lineas.push({ ...item, product, selected, base });
    }

    const slot = horaMinutos(entrada.pickupSlot);
    if (slot < horaMinutos(String(venue.opens_at)) ||
        slot > horaMinutos(String(venue.closes_at)) - 30 ||
        slot < hoy.minutos + preparacion)
      fail(409, 'La franja de recojo ya no está disponible. Elige otra hora.');
    const [status] = await query("SELECT id FROM order_statuses WHERE lower(name) = 'recibido' LIMIT 1");
    if (!status) fail(500, 'Falta el estado inicial de pedidos.');

    const [codeRow] = await query("SELECT nextval('order_code_seq') AS number");
    const code = `PED-${codeRow.number}`;
    if (code.length > 10) fail(500, 'Se agotó el espacio de códigos de pedido.');
    const total = (subtotal / 100).toFixed(2);
    const [order] = await query(`
      INSERT INTO orders (code, pickup_time, subtotal, total, diner_id, venue_id, order_status_id)
      VALUES (:code, :pickupTime, :total, :total, :dinerId, :venueId, :statusId)
      RETURNING id, code, pickup_time, subtotal, total, created
    `, { code, pickupTime: `${hoy.fecha} ${entrada.pickupSlot}:00`, total, dinerId: diner.id,
      venueId: entrada.venueId, statusId: status.id });
    for (const linea of lineas) {
      const [orderItem] = await query(`
        INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity, notes)
        VALUES (:orderId, :productId, :name, :price, :quantity, :notes) RETURNING id
      `, { orderId: order.id, productId: linea.productId, name: linea.product.name,
        price: (linea.base / 100).toFixed(2), quantity: linea.quantity, notes: linea.notes || null });
      for (const option of linea.selected) {
        await query(`
          INSERT INTO order_item_options (order_item_id, product_option_id, group_name, option_name, extra_price)
          VALUES (:itemId, :optionId, :groupName, :optionName, :price)
        `, { itemId: orderItem.id, optionId: option.option_id, groupName: option.group_name,
          optionName: option.option_name, price: (centimos(option.extra_price) / 100).toFixed(2) });
      }
    }
    await query(`
      INSERT INTO order_status_history (order_id, order_status_id, changed_by)
      VALUES (:orderId, :statusId, :userId)
    `, { orderId: order.id, statusId: status.id, userId });
    return { ...order, venue_id: entrada.venueId, status: 'Recibido' };
  };
  return existingTransaction ? crear(existingTransaction) : sequelize.transaction(crear);
}
