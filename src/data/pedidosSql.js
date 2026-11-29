// Adapta los pedidos de SQL a las tarjetas y al detalle del comensal.
import { useEffect, useState } from 'react';

const ESTADOS = {
  'Recibido': 'recibido', 'En preparación': 'preparacion',
  'Listo para recoger': 'listo', 'Entregado': 'entregado',
  'Cancelado': 'cancelado', 'Rechazado': 'rechazado', 'No recogido': 'no_recogido',
};

export function adaptarPedido(row) {
  return {
    codigo: row.code, idLocal: Number(row.venue_id),
    localNombre: row.venue_name, localUbicacion: row.venue_location,
    creadoEn: row.created_at,
    fechaRecojo: `${row.pickup_date}T${row.pickup_slot}:00-05:00`,
    fechaRecojoLocal: row.pickup_date, horaRecojo: row.pickup_slot,
    estado: ESTADOS[row.status] || row.status.toLowerCase(),
    calificado: Boolean(row.review_id),
    motivoRechazo: row.rejection_reason,
    subtotal: Number(row.subtotal), total: Number(row.total),
    historial: row.history.map(evento => ({
      estado: ESTADOS[evento.status] || evento.status.toLowerCase(),
      fecha: evento.created_at, motivo: evento.reason,
    })),
    items: row.items.map(item => {
      const opciones = item.options.map(option => ({
        grupo: option.group_name, nombre: option.option_name,
        precio: Number(option.extra_price), grupoId: Number(option.group_id),
      }));
      const selecciones = {};
      for (const opcion of opciones) {
        (selecciones[opcion.grupoId] ||= []).push(opcion.nombre);
      }
      const unitario = Number(item.unit_price) + opciones.reduce((suma, option) => suma + option.precio, 0);
      return {
        idItem: Number(item.id), idProducto: Number(item.product_id), idLocal: Number(row.venue_id),
        nombre: item.product_name, cantidad: Number(item.quantity), nota: item.notes || '',
        selecciones, opciones, precioUnitario: unitario,
        importe: Math.round(unitario * Number(item.quantity) * 100) / 100,
      };
    }),
  };
}

async function pedir(url, options) {
  const response = await fetch(url, options);
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || 'No se pudieron cargar los pedidos.');
  return result.data;
}

function useConsultaPedidos(code = null) {
  const [estado, setEstado] = useState({ data: code ? null : [], cargando: true, error: '' });
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let activo = true;
    const cargar = async () => {
      try {
        const data = await pedir(`/api/v1/comensal/orders${code ? `/${encodeURIComponent(code)}` : ''}`);
        if (activo) setEstado({ data: code ? adaptarPedido(data) : data.map(adaptarPedido), cargando: false, error: '' });
      } catch (error) {
        if (activo) setEstado(actual => ({ ...actual, cargando: false, error: error.message }));
      }
    };
    cargar();
    const timer = setInterval(cargar, 15000);
    window.addEventListener('focus', cargar);
    return () => { activo = false; clearInterval(timer); window.removeEventListener('focus', cargar); };
  }, [code, version]);
  return { ...estado, recargar: () => setVersion(value => value + 1) };
}

export const usePedidosSql = () => useConsultaPedidos();
export const usePedidoSql = code => useConsultaPedidos(code);

export async function cancelarPedidoSql(code) {
  return adaptarPedido(await pedir(`/api/v1/comensal/orders/${encodeURIComponent(code)}/cancel`, {
    method: 'POST',
  }));
}
