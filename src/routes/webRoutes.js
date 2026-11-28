// src/routes/webRoutes.js
// Direcciones públicas del visitante (cartas en modo lectura, sin carrito).
// Si agregas una ruta aquí, agrégala también en website/routes.js.
export const SECCIONES_WEB = [
  { id: 'locales',  ruta: '/locales',                                titulo: 'Locales' },
  { id: 'carta',    ruta: '/locales/:idLocal',                       titulo: 'Carta del local' },
  { id: 'producto', ruta: '/locales/:idLocal/productos/:idProducto', titulo: 'Detalle del producto' }
];

// rutaWeb('carta', { idLocal: 2 })  →  '/locales/2'
export function rutaWeb(id, params = {}) {
  const seccion = SECCIONES_WEB.find(s => s.id === id);
  return seccion.ruta.replace(/:(\w+)/g, (_, nombre) => params[nombre]);
}
