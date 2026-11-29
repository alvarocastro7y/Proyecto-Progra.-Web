// Envío de la compra: el servidor decide precios, disponibilidad y código final.
function fechaActualLima() {
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  const valor = tipo => partes.find(parte => parte.type === tipo)?.value;
  return `${valor('year')}-${valor('month')}-${valor('day')}`;
}

function opcionesSeleccionadas(linea, grupos) {
  return grupos.flatMap(grupo => (linea.selecciones[grupo.id] || []).map(nombre => {
    const opcion = grupo.alternativas.find(alternativa => alternativa.nombre === nombre);
    if (!opcion?.id) throw new Error('Las opciones cambiaron. Revisa el carrito.');
    return opcion.id;
  }));
}

export async function confirmarPedidoApi(local, lineas, gruposPorProducto, horaRecojo) {
  const items = lineas.map(linea => ({
    product_id: linea.idProducto,
    quantity: linea.cantidad,
    notes: linea.nota,
    option_ids: opcionesSeleccionadas(linea, gruposPorProducto[linea.idProducto] || []),
  }));
  const respuesta = await fetch('/api/v1/comensal/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      venue_id: local.id,
      pickup_date: fechaActualLima(),
      pickup_slot: horaRecojo,
      items,
    }),
  });
  const resultado = await respuesta.json();
  if (!respuesta.ok) throw new Error(resultado.message || 'No se pudo confirmar el pedido.');
  return resultado.data;
}
