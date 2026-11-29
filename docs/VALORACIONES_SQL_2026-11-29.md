# Valoraciones del comensal conectadas a PostgreSQL (29/11/2026)

## Archivos modificados

- `admin/services/review_services.js` y `admin/apis/review_apis.js` (nuevos): guardan y consultan valoraciones de locales y productos. Solo el dueño de un pedido entregado puede valorarlo; la operación es transaccional y se rechazan duplicados y productos ajenos.
- `admin/configs/routes.js`: agrega `GET /api/v1/comensal/reviews`, `GET /api/v1/comensal/orders/:code/review` y `POST /api/v1/comensal/orders/:code/review` con sesión de comensal.
- `admin/services/order_read_services.js` y `src/data/pedidosSql.js`: exponen si el pedido ya fue calificado y el identificador real de cada ítem.
- `src/data/resenasComensal.js` (nuevo): cliente HTTP de valoraciones.
- `src/pages/comensal/CalificarPedido.jsx` y `MisCalificaciones.jsx` (nuevos): formulario de valoración y lista de valoraciones propias.
- `src/pages/comensal/DetallePedido.jsx`, `MisPedidos.jsx`, `src/entries/comensal/comensal.jsx` y `pedidos.css`: enlaces desde pedidos entregados, rutas y estilos.
- `public/dist/`: compilación Vite actualizada.

Las tablas `venue_reviews` y `product_reviews` ya existían; no se creó ni aplicó una migración nueva.

## Pruebas realizadas

- `node --check` en los archivos JavaScript del servidor y `npm.cmd run build`: correctos.
- Pedido temporal Recibido: valorar devuelve 409. Producto ajeno: 400. Pedido entregado con valoración del local y un producto: 201. Segundo intento: 409. Otro comensal: 404.
- La valoración aparece en `GET /api/v1/comensal/reviews` y en `GET /api/v1/local/venues/1/reviews`.
- Tras la prueba se retiraron la cuenta, el pedido y las reseñas temporales; una consulta confirmó cero restos. No se usó Git.

## Cómo verlo

Entra como comensal, abre un pedido con estado «Entregado» y pulsa «Calificar pedido». Después consulta «Mis calificaciones». La reseña del local se verá también en «Reseñas» del encargado.
