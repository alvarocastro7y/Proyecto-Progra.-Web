// Bandeja del local: pedidos SQL compartidos con el comensal.
import { useSyncExternalStore } from 'react';
import { useLocalActivo } from './estadoLocal';

export const RUTAS = { bandeja: '/local/bandeja', entrega: '/local/entrega', resumen: '/local/resumen', carta: '/local/carta' };
const partesLima = fecha => new Intl.DateTimeFormat('en-US', { timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(fecha);
const valor = (partes, tipo) => partes.find(parte => parte.type === tipo)?.value;
export const fechaLocal = fecha => { const p = partesLima(new Date(fecha)); return `${valor(p, 'year')}-${valor(p, 'month')}-${valor(p, 'day')}`; };
export const horaActual = () => { const p = partesLima(new Date()); return `${valor(p, 'hour')}:${valor(p, 'minute')}`; };
export const hoyLocal = () => fechaLocal(new Date());
export const ESTADOS = { recibido: 'Recibido', preparacion: 'En preparación', listo: 'Listo para recoger', entregado: 'Entregado', rechazado: 'Rechazado', cancelado: 'Cancelado', no_recogido: 'No recogido', vencido: 'Vencido' };
const CLAVES = Object.fromEntries(Object.entries(ESTADOS).map(([key, name]) => [name, key]));
export const MOTIVOS_RECHAZO = [
  { id: 'agotado', texto: 'Producto agotado' }, { id: 'horario', texto: 'Fuera del horario de atención' },
  { id: 'capacidad', texto: 'Capacidad de preparación llena' }, { id: 'otro', texto: 'Otro motivo' },
];
export const soles = n => `S/ ${Number(n).toFixed(2)}`;
export const totalPedido = p => Number(p.total);
export const nombreCorto = n => String(n || '').split(' ').slice(0, 2).join(' ');
const aMin = hhmm => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
export const minutosHasta = hhmm => aMin(hhmm) - aMin(horaActual());
const ORDEN = ['recibido', 'preparacion', 'listo', 'entregado'];
export const nivel = p => ORDEN.reduce((n, key, i) => p.historial[key] ? i : n, 0);

function adaptar(row) {
  const historial = {};
  for (const event of row.history) { const key = CLAVES[event.status]; if (key) historial[key] = event.changed_at; }
  const estadoBase = row.status_key || CLAVES[row.status] || 'recibido';
  if (['rechazado', 'cancelado', 'no_recogido'].includes(estadoBase)) historial.cierre = historial[estadoBase];
  const recojo = new Date(`${row.pickup_date}T${row.pickup_slot}:00-05:00`);
  const vencidoMin = estadoBase === 'listo' ? Math.floor((Date.now() - recojo.getTime()) / 60000) : 0;
  return {
    codigo: row.code, idLocal: Number(row.venue_id), fecha: row.pickup_date,
    recojo: row.pickup_slot, estado: vencidoMin > 15 ? 'vencido' : estadoBase,
    vencidoMin: Math.max(0, vencidoMin), historial, total: Number(row.total),
    comensal: row.diner_name, telefono: row.diner_phone || '', email: row.diner_email || '',
    pedidosTotal: Number(row.diner_order_count), noRecogidos: Number(row.diner_missed_count),
    motivo: row.rejection_reason || '', detalle: '',
    items: row.items.map(item => ({
      cant: Number(item.quantity), nombre: item.product_name,
      opciones: item.options.map(option => `${option.group_name}: ${option.option_name}`).join(' · '),
      importe: Math.round((Number(item.unit_price) + item.options.reduce((sum, option) => sum + Number(option.extra_price), 0)) * Number(item.quantity) * 100) / 100,
      nota: item.notes || '',
    })),
  };
}

let pedidos = [];
let meta = { cargando: true, error: '' };
const listeners = new Set();
const subscribe = listener => { listeners.add(listener); return () => listeners.delete(listener); };
const emit = () => listeners.forEach(listener => listener());
export const leerPedidosTienda = () => pedidos;
export const usePedidos = () => useSyncExternalStore(subscribe, () => pedidos, () => pedidos);
export const useEstadoPedidos = () => useSyncExternalStore(subscribe, () => meta, () => meta);

export async function refrescarPedidosTienda() {
  try {
    const response = await fetch('/api/v1/local/orders');
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || 'No se pudieron cargar los pedidos.');
    pedidos = result.data.map(adaptar);
    meta = { cargando: false, error: '' };
  } catch (error) { meta = { cargando: false, error: error.message }; }
  emit();
}
if (typeof window !== 'undefined') {
  refrescarPedidosTienda();
  setInterval(refrescarPedidosTienda, 15000);
  window.addEventListener('focus', refrescarPedidosTienda);
}

async function actualizar(codigo, status, motivo = '', detalle = '') {
  const pedido = pedidos.find(item => item.codigo === codigo);
  if (!pedido) throw new Error('Pedido no encontrado. Actualiza la bandeja.');
  const response = await fetch(`/api/v1/local/orders/${encodeURIComponent(codigo)}/status`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ venue_id: pedido.idLocal, status, motivo, detalle }),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || 'No se pudo actualizar el pedido.');
  await refrescarPedidosTienda();
  return result.data;
}
export const acciones = {
  preparar: codigo => actualizar(codigo, 'preparacion'),
  marcarListo: codigo => actualizar(codigo, 'listo'),
  volverARecibido: codigo => actualizar(codigo, 'recibido'),
  volverAPreparacion: codigo => actualizar(codigo, 'preparacion'),
  rechazar: (codigo, motivo, detalle) => actualizar(codigo, 'rechazado', motivo, detalle),
  entregar: codigo => actualizar(codigo, 'entregado'),
  noRecogido: codigo => actualizar(codigo, 'no_recogido'),
};

export const useEnCola = () => {
  const idLocal = useLocalActivo();
  const all = usePedidos();
  return all.filter(p => p.idLocal === idLocal && p.fecha === hoyLocal()
    && ['recibido', 'preparacion', 'listo'].includes(p.estado)).length;
};
