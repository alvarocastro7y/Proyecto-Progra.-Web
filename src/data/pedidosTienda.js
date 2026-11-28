// src/data/pedidosTienda.js
// Pedidos de ejemplo de HU-5 y pedidos reales de la demostración de HU-4.
// Ambas vistas comparten los pedidos nuevos mediante el almacenamiento del navegador.
import { useSyncExternalStore } from 'react';
import { actualizarEstadoPedido, leerTodosPedidos, suscribirPedidos } from './pedidosComensal';
import { useLocalActivo } from './estadoLocal';

/* ---- Constantes que conviene tener en un solo lugar ---- */
// Ajusta estas rutas si en src/routes/localRoutes.js se llaman distinto.
export const RUTAS = {
  bandeja: '/local/bandeja',
  entrega: '/local/entrega',
  resumen: '/local/resumen',
  carta: '/local/carta',
};
export const fechaLocal = fecha => {
  const dia = new Date(fecha);
  return `${dia.getFullYear()}-${String(dia.getMonth() + 1).padStart(2, '0')}-${String(dia.getDate()).padStart(2, '0')}`;
};
export const horaActual = () => new Date().toTimeString().slice(0, 5);
export const hoyLocal = () => fechaLocal(new Date());

export const ESTADOS = {
  recibido: 'Recibido',
  preparacion: 'En preparación',
  listo: 'Listo para recoger',
  entregado: 'Entregado',
  rechazado: 'Rechazado',
  cancelado: 'Cancelado',
  no_recogido: 'No recogido',
  vencido: 'Vencido',
};

export const MOTIVOS_RECHAZO = [
  { id: 'agotado', texto: 'Producto agotado' },
  { id: 'horario', texto: 'Fuera del horario de atención' },
  { id: 'capacidad', texto: 'Capacidad de preparación llena' },
  { id: 'otro', texto: 'Otro motivo' },
];

/* ---- Helpers ---- */
export const soles = (n) => `S/ ${Number(n).toFixed(2)}`;
export const totalPedido = (p) => p.items.reduce((s, i) => s + i.importe, 0);
export const nombreCorto = (n) => n.split(' ').slice(0, 2).join(' ');
const aMin = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
export const minutosHasta = (hhmm) => aMin(hhmm) - aMin(horaActual());
const ORDEN = ['recibido', 'preparacion', 'listo', 'entregado'];
// Último paso del avance que tiene hora registrada (0..3)
export const nivel = (p) => ORDEN.reduce((n, k, i) => (p.historial[k] ? i : n), 0);

/* ---- Datos de prueba ---- */
const it = (cant, nombre, opciones, importe, nota) => ({ cant, nombre, opciones, importe, nota });
const c = (comensal, telefono, email, pedidosTotal, noRecogidos) =>
  ({ comensal, telefono, email, pedidosTotal, noRecogidos });

let pedidosSemilla = [
  { codigo: 'PED-4842', ...c('Mateo Rojas Ibáñez', '987 654 321', 'mateo.rojas@aloe.ulima.edu.pe', 24, 0),
    recojo: '11:30', estado: 'recibido', historial: { recibido: '11:20' },
    items: [it(2, 'Menú ejecutivo', 'Entrada del día · sin ají', 28), it(1, 'Agua mineral', 'Sin gas', 4), it(1, 'Brownie', '', 4)] },
  { codigo: 'PED-4843', ...c('Lucía Farfán Delgado', '986 112 340', 'lucia.farfan@aloe.ulima.edu.pe', 11, 1),
    recojo: '11:30', estado: 'recibido', historial: { recibido: '11:21' },
    items: [it(1, 'Alfajor de maicena', '', 3.5)] },
  { codigo: 'PED-4845', ...c('Diego Salazar Trigoso', '955 301 872', 'diego.salazar@aloe.ulima.edu.pe', 7, 0),
    recojo: '12:00', estado: 'recibido', historial: { recibido: '11:22' },
    items: [it(1, 'Menú ejecutivo', 'Segundo: lomo saltado', 14), it(1, 'Gaseosa', 'Personal · helada', 4)] },
  { codigo: 'PED-4821', ...c('Mateo Rojas Ibáñez', '987 654 321', 'mateo.rojas@aloe.ulima.edu.pe', 24, 0),
    recojo: '11:30', estado: 'preparacion', historial: { recibido: '11:02', preparacion: '11:14' },
    items: [it(2, 'Sándwich de pollo deshilachado', 'Pan francés · agregar queso · en el local', 23, 'sin cebolla, por favor.'),
            it(1, 'Jugo surtido', 'Tamaño grande · sin azúcar', 9), it(1, 'Café pasado', 'Empaque para llevar', 4)] },
  { codigo: 'PED-4830', ...c('Camila Ayala Prado', '944 210 118', 'camila.ayala@aloe.ulima.edu.pe', 15, 0),
    recojo: '12:00', estado: 'preparacion', historial: { recibido: '11:10', preparacion: '11:18' },
    items: [it(1, 'Wrap de pollo', 'Salsa criolla', 11), it(1, 'Jugo de naranja', 'Sin azúcar', 6), it(1, 'Brownie', '', 4.5), it(1, 'Café americano', '', 3.5)] },
  { codigo: 'PED-4835', ...c('Andrea Núñez Lozano', '933 876 120', 'andrea.nunez@aloe.ulima.edu.pe', 9, 0),
    recojo: '11:00', estado: 'listo', historial: { recibido: '10:41', preparacion: '10:48', listo: '11:10' },
    items: [it(1, 'Café pasado', 'Empaque para llevar', 4), it(1, 'Alfajor de maicena', '', 3.5)] },
  { codigo: 'PED-4838', ...c('Joaquín Bravo Mena', '922 118 604', 'joaquin.bravo@aloe.ulima.edu.pe', 3, 0),
    recojo: '11:00', estado: 'listo', historial: { recibido: '10:44', preparacion: '10:52', listo: '11:12' },
    items: [it(1, 'Sándwich mixto', 'Pan ciabatta', 9), it(1, 'Gaseosa', 'Personal', 4)] },
  { codigo: 'PED-4805', ...c('Renzo Vílchez Paredes', '911 440 275', 'renzo.vilchez@aloe.ulima.edu.pe', 31, 2),
    recojo: '10:30', estado: 'entregado', historial: { recibido: '10:05', preparacion: '10:12', listo: '10:28', entregado: '10:34' },
    items: [it(1, 'Pan con pollo', '', 8.5), it(1, 'Café americano', '', 4)] },
  { codigo: 'PED-4808', ...c('Paula Zegarra Ruiz', '977 530 019', 'paula.zegarra@aloe.ulima.edu.pe', 12, 0),
    recojo: '10:30', estado: 'entregado', historial: { recibido: '10:08', preparacion: '10:15', listo: '10:30', entregado: '10:41' },
    items: [it(1, 'Empanada de queso', '', 4.5)] },
  { codigo: 'PED-4812', ...c('Sofía Cárdenas Loayza', '966 204 713', 'sofia.cardenas@aloe.ulima.edu.pe', 18, 0),
    recojo: '11:00', estado: 'entregado', historial: { recibido: '10:20', preparacion: '10:30', listo: '10:58', entregado: '11:05' },
    items: [it(1, 'Menú ejecutivo', '', 14), it(1, 'Jugo surtido', '', 4), it(1, 'Brownie', '', 3)] },
  { codigo: 'PED-4790', ...c('Lucía Farfán Delgado', '986 112 340', 'lucia.farfan@aloe.ulima.edu.pe', 11, 1),
    recojo: '10:30', estado: 'vencido', vencidoMin: 22, historial: { recibido: '10:05', preparacion: '10:12', listo: '10:25' },
    items: [it(1, 'Wrap de pollo', '', 8), it(1, 'Gaseosa', '', 4)] },
  { codigo: 'PED-4795', ...c('Valeria Quispe Mena', '955 667 201', 'valeria.quispe@aloe.ulima.edu.pe', 5, 0),
    recojo: '10:30', estado: 'vencido', vencidoMin: 18, historial: { recibido: '10:10', preparacion: '10:15', listo: '10:28' },
    items: [it(1, 'Tequeños', 'x6', 5)] },
].map(pedido => ({ ...pedido, idLocal: 1, fecha: '2026-09-15' }));

export function estadoEnLocal(pedido, ahora = new Date()) {
  if (pedido.estado !== 'listo') return pedido.estado;
  const minutosPasados = Math.floor((ahora.getTime() - new Date(pedido.fechaRecojo).getTime()) / 60000);
  return minutosPasados > 15 ? 'vencido' : 'listo';
}

function adaptarPedido(pedido) {
  const estado = estadoEnLocal(pedido);
  const vencidoMin = estado === 'vencido'
    ? Math.floor((Date.now() - new Date(pedido.fechaRecojo).getTime()) / 60000)
    : 0;
  const historial = Object.fromEntries(pedido.historial.map(paso => [
    paso.estado, new Date(paso.fecha).toTimeString().slice(0, 5),
  ]));
  if (pedido.estado === 'rechazado' || pedido.estado === 'cancelado' || pedido.estado === 'no_recogido') {
    historial.cierre = historial[pedido.estado];
  }
  return {
    codigo: pedido.codigo, idLocal: pedido.idLocal, fecha: fechaLocal(pedido.fechaRecojo),
    recojo: pedido.horaRecojo, estado, vencidoMin, historial,
    comensal: pedido.comensal || `Comensal ${pedido.usuarioId}`,
    telefono: pedido.telefono || '', email: pedido.email || '',
    pedidosTotal: 1, noRecogidos: 0,
    motivo: pedido.motivoRechazo || '', detalle: pedido.detalleRechazo || '',
    items: pedido.items.map(item => ({
      cant: item.cantidad, nombre: item.nombre,
      opciones: item.opciones.map(opcion => `${opcion.grupo}: ${opcion.nombre}`).join(' · '),
      importe: item.importe, nota: item.nota,
    })),
  };
}

let pedidos = [...leerTodosPedidos().map(adaptarPedido), ...pedidosSemilla];

/* ---- Suscripción (useSyncExternalStore) ---- */
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };
const getSnapshot = () => pedidos;
export const leerPedidosTienda = getSnapshot;
export const usePedidos = () => useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

const sincronizar = () => {
  pedidos = [...leerTodosPedidos().map(adaptarPedido), ...pedidosSemilla];
  emit();
};
suscribirPedidos(sincronizar);
if (typeof window !== 'undefined') setInterval(sincronizar, 60000);

const actualizar = (codigo, estado, fn, motivo = '', detalle = '') => {
  if (leerTodosPedidos().some(pedido => pedido.codigo === codigo)) {
    return actualizarEstadoPedido(codigo, estado, motivo, detalle);
  }
  const anterior = pedidosSemilla.find(pedido => pedido.codigo === codigo);
  if (!anterior) return false;
  pedidosSemilla = pedidosSemilla.map(pedido => pedido.codigo === codigo ? fn(pedido) : pedido);
  sincronizar();
  return true;
};

export const acciones = {
  preparar: (codigo) => actualizar(codigo, 'preparacion', (p) => ({ ...p, estado: 'preparacion', historial: { ...p.historial, preparacion: horaActual() } })),
  marcarListo: (codigo) => actualizar(codigo, 'listo', (p) => ({ ...p, estado: 'listo', historial: { ...p.historial, listo: horaActual() } })),
  volverARecibido: (codigo) => actualizar(codigo, 'recibido', (p) => ({ ...p, estado: 'recibido', historial: { recibido: p.historial.recibido } })),
  volverAPreparacion: (codigo) => actualizar(codigo, 'preparacion', (p) => {
    const { listo, ...resto } = p.historial; // quita la hora de "listo"
    return { ...p, estado: 'preparacion', historial: resto };
  }),
  rechazar: (codigo, motivo, detalle) => actualizar(codigo, 'rechazado', (p) => ({
    ...p, estado: 'rechazado', motivo, detalle, historial: { ...p.historial, cierre: horaActual() },
  }), MOTIVOS_RECHAZO.find(opcion => opcion.id === motivo)?.texto || motivo, detalle),
  entregar: (codigo) => actualizar(codigo, 'entregado', (p) => ({ ...p, estado: 'entregado', historial: { ...p.historial, entregado: horaActual() } })),
  noRecogido: (codigo) => actualizar(codigo, 'no_recogido', (p) => ({ ...p, estado: 'no_recogido', historial: { ...p.historial, cierre: horaActual() } })),
};

// Pedidos "en cola": recibidos + en preparación + listos (igual que el subtítulo de la bandeja)
export const useEnCola = () => {
  const idLocal = useLocalActivo();
  const pedidos = usePedidos();
  return pedidos.filter((p) => p.idLocal === idLocal && p.fecha === hoyLocal()
    && ['recibido', 'preparacion', 'listo'].includes(p.estado)).length;
};
