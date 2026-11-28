// HU-7: valida el período y prepara las series para el panel.
import { databaseConfigured } from '../repositories/admin_accounts_repository.js';
import { readMetrics } from '../repositories/admin_metrics_repository.js';

const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
const money = value => Math.round((Number(value) || 0) * 100) / 100;

function todayLima() {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  const part = name => parts.find(item => item.type === name).value;
  return [part('year'), part('month'), part('day')].join('-');
}

function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00.000Z');
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export async function getMetrics(query = {}) {
  const to = query.to || todayLima();
  if (!validDate(to)) fail(400, 'Indica un período válido (YYYY-MM-DD).');
  const from = query.from || new Date(Date.parse(to + 'T00:00:00.000Z') - 29 * 86400000).toISOString().slice(0, 10);
  if (!validDate(from) || !validDate(to) || from > to)
    fail(400, 'Indica un período válido (YYYY-MM-DD).');
  if ((Date.parse(to) - Date.parse(from)) / 86400000 > 366)
    fail(400, 'El período no puede superar 366 días.');
  const venueId = query.venue_id ? Number(query.venue_id) : null;
  if (query.venue_id && (!Number.isInteger(venueId) || venueId < 1))
    fail(400, 'Identificador de local inválido.');
  if (!databaseConfigured()) fail(503, 'Configura la base de datos para consultar las métricas.');

  const data = await readMetrics({ from, to, venueId });
  const orders = Number(data.summary?.orders || 0);
  const delivered = Number(data.summary?.delivered_orders || 0);
  const cancelled = Number(data.summary?.cancelled_orders || 0);
  const sales = money(data.summary?.sales);
  return {
    period: { from, to, venue_id: venueId },
    summary: {
      orders, sales,
      average_ticket: delivered ? money(sales / delivered) : 0,
      cancellation_rate: orders ? Math.round(cancelled / orders * 10000) / 100 : 0,
    },
    by_day: data.byDay.map(row => ({ date: row.date, orders: Number(row.orders), sales: money(row.sales) })),
    by_venue: data.byVenue.map(row => ({ venue_id: Number(row.venue_id), name: row.name, orders: Number(row.orders), sales: money(row.sales) })),
    by_hour: data.byHour.map(row => ({ hour: row.hour, orders: Number(row.orders), sales: money(row.sales) })),
    top_products: data.topProducts.map(row => ({ product_id: Number(row.product_id), name: row.name, quantity: Number(row.quantity), sales: money(row.sales) })),
    inactive_products: data.inactiveProducts.map(row => ({ product_id: Number(row.product_id), name: row.name, venue_name: row.venue_name, last_sold_at: row.last_sold_at || null })),
    venues: data.venues.map(row => ({ id: Number(row.id), name: row.name })),
  };
}
