// src/routes/comensalRoutes.js
// Direcciones compartidas por las rutas y la navegación del comensal.
// Si agregas una ruta aquí, agrégala también en admin/configs/routes.js.
export const SECCIONES_COMENSAL = [
  // HU-3 · Catálogo y carrito
  { id: 'locales',      ruta: '/comensal/locales',                                titulo: 'Locales abiertos' },
  { id: 'carta',        ruta: '/comensal/locales/:idLocal',                       titulo: 'Carta del local' },
  { id: 'producto',     ruta: '/comensal/locales/:idLocal/productos/:idProducto', titulo: 'Detalle del producto' },
  { id: 'carrito',      ruta: '/comensal/carrito',                                titulo: 'Carrito' },

  // HU-4 · Pedidos
  { id: 'confirmar',    ruta: '/comensal/confirmar',                              titulo: 'Confirmar pedido' },
  { id: 'pedidos',      ruta: '/comensal/pedidos',                                titulo: 'Mis pedidos' },
  { id: 'historial',    ruta: '/comensal/pedidos/historial',                      titulo: 'Historial de pedidos' },
  { id: 'detallePedido', ruta: '/comensal/pedidos/:codigo',                       titulo: 'Detalle del pedido' },

  // HU-6 · Valoraciones
  { id: 'calificar',    ruta: '/comensal/pedidos/:codigo/calificar',              titulo: 'Calificar pedido' },
  { id: 'calificaciones', ruta: '/comensal/calificaciones',                       titulo: 'Mis calificaciones' }

  // HU-1 · Mi cuenta (/comensal/cuenta) no está aquí: es una vista EJS (views/comensal/cuenta.ejs)
];

// rutaComensal('carta', { idLocal: 2 })  →  '/comensal/locales/2'
export function rutaComensal(id, params = {}) {
  const seccion = SECCIONES_COMENSAL.find(s => s.id === id);
  return seccion.ruta.replace(/:(\w+)/g, (_, nombre) => params[nombre]);
}
