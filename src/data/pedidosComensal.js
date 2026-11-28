// src/data/pedidosComensal.js
// Pedidos de demostración de HU-4. En la entrega final vendrán de la API.
import { useSyncExternalStore } from 'react';
import { leerDemo, guardarDemo, escucharDemo } from './persistenciaDemo';
import { evaluarCarrito } from '../helpers/carrito';

const CLAVE = 'campuspide.hu4.pedidos';
const listeners = new Set();
let pedidosGuardados;
export const MINUTOS_CANCELACION = 5;

export const ESTADOS_PEDIDO = {
  recibido: 'Recibido',
  preparacion: 'En preparación',
  listo: 'Listo para recoger',
  entregado: 'Entregado',
  rechazado: 'Rechazado',
  cancelado: 'Cancelado',
  no_recogido: 'No recogido',
};

const dinero = valor => Math.round(Number(valor) * 100) / 100;
const minutos = hora => {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
};
const horaTexto = valor => `${String(Math.floor(valor / 60)).padStart(2, '0')}:${String(valor % 60).padStart(2, '0')}`;

function todosLosPedidos() {
  if (!pedidosGuardados) pedidosGuardados = leerDemo(CLAVE, [], valor => Array.isArray(valor));
  return pedidosGuardados;
}

function avisar() {
  listeners.forEach(listener => listener());
}

function guardarPedidos(pedidos) {
  if (!guardarDemo(CLAVE, pedidos)) return false;
  pedidosGuardados = pedidos;
  avisar();
  return true;
}

export function suscribirPedidos(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

escucharDemo(CLAVE, valor => {
  pedidosGuardados = Array.isArray(valor) ? valor : [];
  avisar();
});

export function leerTodosPedidos() {
  return todosLosPedidos();
}

export function usePedidosComensal(usuarioId) {
  const pedidos = useSyncExternalStore(suscribirPedidos, todosLosPedidos, todosLosPedidos);
  return pedidos.filter(pedido => String(pedido.usuarioId) === String(usuarioId))
    .sort((a, b) => b.creadoEn.localeCompare(a.creadoEn));
}

export function leerPedidos(usuarioId) {
  return todosLosPedidos()
    .filter(pedido => String(pedido.usuarioId) === String(usuarioId))
    .sort((a, b) => b.creadoEn.localeCompare(a.creadoEn));
}

export function buscarPedido(usuarioId, codigo) {
  return leerPedidos(usuarioId).find(pedido => pedido.codigo === codigo);
}

// Ofrece franjas de media hora y deja media hora libre antes del cierre.
export function franjasRecojo(local, ahora = new Date()) {
  if (!local || local.estado !== 'abierto' || local.sinHorarioHoy) return [];
  const actual = ahora.getHours() * 60 + ahora.getMinutes()
    + ahora.getSeconds() / 60 + ahora.getMilliseconds() / 60000;
  const primera = Math.max(minutos(local.apertura), actual + Math.max(1, Number(local.preparacion || 0)));
  const ultima = minutos(local.cierre) - 30;
  const inicio = Math.ceil(primera / 30) * 30;
  const franjas = [];
  for (let hora = inicio; hora <= ultima; hora += 30) franjas.push(horaTexto(hora));
  return franjas;
}

export function crearPedido(usuarioId, local, lineas, horaRecojo, ahora = new Date(), comensal = {}) {
  if (!lineas.length || lineas.some(linea => linea.errores.length)) return null;
  if (!franjasRecojo(local, ahora).includes(horaRecojo)) return null;

  const pedidos = todosLosPedidos();
  const ultimo = pedidos.reduce((mayor, pedido) => {
    const numero = Number(pedido.codigo?.replace('PED-', ''));
    return Number.isInteger(numero) ? Math.max(mayor, numero) : mayor;
  }, 5000);
  const codigo = `PED-${ultimo + 1}`;
  const fechaRecojo = new Date(ahora);
  fechaRecojo.setHours(...horaRecojo.split(':').map(Number), 0, 0);
  const creadoEn = ahora.toISOString();
  const items = lineas.map(linea => ({
    idProducto: linea.idProducto,
    idLocal: linea.idLocal,
    nombre: linea.producto.nombre,
    cantidad: linea.cantidad,
    nota: linea.nota,
    selecciones: linea.selecciones,
    opciones: linea.opciones,
    precioUnitario: linea.unitario,
    importe: linea.importe,
  }));
  const subtotal = dinero(items.reduce((total, item) => total + item.importe, 0));
  const pedido = {
    codigo, usuarioId: String(usuarioId), idLocal: local.id,
    comensal: comensal.nombre || `Comensal ${usuarioId}`,
    telefono: comensal.telefono || '', email: comensal.email || '',
    localNombre: local.nombre, localUbicacion: local.ubicacion,
    creadoEn, fechaRecojo: fechaRecojo.toISOString(), horaRecojo,
    estado: 'recibido', historial: [{ estado: 'recibido', fecha: creadoEn }],
    items, subtotal, total: subtotal,
  };
  return guardarPedidos([pedido, ...pedidos]) ? pedido : null;
}

export function puedeCancelar(pedido, ahora = new Date()) {
  if (!pedido || pedido.estado !== 'recibido') return false;
  const transcurrido = ahora.getTime() - new Date(pedido.creadoEn).getTime();
  return transcurrido >= 0 && transcurrido <= MINUTOS_CANCELACION * 60 * 1000
    && ahora.getTime() < new Date(pedido.fechaRecojo).getTime();
}

export function cancelarPedido(usuarioId, codigo) {
  const pedidos = todosLosPedidos();
  const pedido = pedidos.find(item => item.codigo === codigo && String(item.usuarioId) === String(usuarioId));
  if (!puedeCancelar(pedido)) return { ok: false, mensaje: 'Ya no se puede cancelar este pedido.' };
  const fecha = new Date().toISOString();
  const actualizados = pedidos.map(item => item === pedido
    ? { ...item, estado: 'cancelado', historial: [...item.historial, { estado: 'cancelado', fecha }] }
    : item);
  if (!guardarPedidos(actualizados)) return { ok: false, mensaje: 'No se pudo guardar la cancelación.' };
  return { ok: true, mensaje: 'El pedido fue cancelado.' };
}

// HU-5 cambia el mismo pedido que consulta el comensal.
const SIGUIENTES = {
  recibido: ['preparacion', 'rechazado', 'cancelado'],
  preparacion: ['listo', 'recibido', 'rechazado'],
  listo: ['preparacion', 'entregado', 'no_recogido'],
};

export function actualizarEstadoPedido(codigo, estado, motivo = '', detalle = '') {
  const pedidos = todosLosPedidos();
  const pedido = pedidos.find(item => item.codigo === codigo);
  if (!pedido || !SIGUIENTES[pedido.estado]?.includes(estado)) return false;
  const fecha = new Date().toISOString();
  let historial = [...pedido.historial, { estado, fecha }];
  if (estado === 'recibido') historial = historial.filter(item => item.estado === 'recibido');
  if (estado === 'preparacion' && pedido.estado === 'listo') {
    historial = historial.filter(item => item.estado !== 'listo');
  }
  const actualizado = {
    ...pedido, estado, historial,
    ...(estado === 'rechazado' ? { motivoRechazo: motivo, detalleRechazo: detalle } : {}),
  };
  return guardarPedidos(pedidos.map(item => item.codigo === codigo ? actualizado : item));
}

// Recupera los productos de un pedido, pero usa la carta de hoy para validarlos.
export function repetirPedido(pedido, carrito) {
  if (!pedido?.items?.length) return { ok: false, mensaje: 'Este pedido no tiene productos para repetir.' };
  const items = pedido.items.map((item, indice) => ({
    key: `repetir-${indice}`, idLocal: item.idLocal, idProducto: item.idProducto,
    cantidad: item.cantidad, nota: item.nota, selecciones: item.selecciones,
  }));
  const revisados = evaluarCarrito(items, carrito.catalogo);
  if (revisados.some(item => item.errores.length)) {
    return { ok: false, mensaje: 'Hay productos agotados o modificados. Revisa la carta antes de repetir.' };
  }
  carrito.vaciar();
  for (const item of items) {
    const resultado = carrito.agregar(item);
    if (!resultado.ok) return { ok: false, mensaje: resultado.mensaje || 'No se pudo repetir el pedido.' };
  }
  return { ok: true };
}
