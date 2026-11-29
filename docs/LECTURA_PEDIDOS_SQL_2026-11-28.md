# Etapa 4: pedidos del comensal desde SQL

> Actualización: la etapa 5 conectó la bandeja, entrega y resumen del local a pedidos SQL. Véase `BANDEJA_SQL_2026-11-28.md`.

Fecha: 28/11/2026. No se realizaron operaciones de Git.

## Archivos modificados

- `admin/services/order_read_services.js`: consultas de pedidos, ítems, opciones e historial restringidas al usuario autenticado. Devuelve la franja como fecha y hora de Lima, sin desplazarla por la zona horaria del servidor. La cancelación bloquea el pedido, comprueba estado, plazo de cinco minutos y hora de recojo, y escribe el cambio y el historial en una transacción.
- `admin/apis/order_apis.js` y `admin/configs/routes.js`: agregan `GET /api/v1/comensal/orders`, `GET /api/v1/comensal/orders/:code` y `POST /api/v1/comensal/orders/:code/cancel`.
- `src/data/pedidosSql.js`: adapta las respuestas SQL a las pantallas existentes y consulta de nuevo cuando vuelve el foco o cada 15 segundos.
- `src/pages/comensal/MisPedidos.jsx`, `HistorialPedidos.jsx` y `DetallePedido.jsx`: leen SQL en lugar del almacén de demostración. El detalle envía la cancelación a la API.
- `src/pages/comensal/ConfirmarPedido.jsx`: después de un 201 abre el detalle del pedido real.
- `docs/CONFIRMACION_SQL_2026-11-28.md`: nota que reemplaza su limitación anterior.
- `public/dist/`: compilación de Vite actualizada.

## Comprobaciones

- Compilación de Vite y comprobación de sintaxis JavaScript completadas.
- La API devolvió los siete pedidos SQL del comensal de demostración, incluido `PED-5003`, y el detalle de ese código.
- Consultar ese código desde otro usuario devolvió 404. Un código inexistente devolvió 404 por HTTP.
- Cancelar `PED-5003` fuera de plazo devolvió 409 y revirtió la transacción. No se cambió ese pedido.

## Pendiente

- Falta verificar una cancelación dentro de los cinco minutos con un pedido nuevo desde la interfaz.
- El panel del local aún usa pedidos de demostración; no verá estos pedidos SQL hasta conectar su bandeja y las transiciones de estado.
- Las valoraciones y las cuentas nuevas todavía no están completamente conectadas a los pedidos SQL.
