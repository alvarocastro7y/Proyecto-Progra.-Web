# Etapa 3: confirmación de compra desde el carrito

> Actualización: la etapa 4 ya conectó «Mis pedidos», historial y detalle con SQL. La confirmación ahora abre el detalle real. Véase `LECTURA_PEDIDOS_SQL_2026-11-28.md`.

Fecha: 28/11/2026. No se realizaron operaciones de Git.

## Cambios

- `src/data/pedidosApi.js`: transforma las líneas del carrito en el contrato de `POST /api/v1/comensal/orders`, incluyendo identificadores de opciones y la fecha de Lima. Muestra el mensaje de rechazo de la API.
- `src/pages/comensal/ConfirmarPedido.jsx`: confirma mediante la API SQL, bloquea envíos repetidos mientras espera y vacía el carrito solo después de un 201. Muestra el código y total en la pantalla de éxito. No redirige al detalle de demostración, que todavía no puede leer el pedido SQL.
- `src/helpers/carrito.js`, `src/context/CarritoContext.jsx` y `src/pages/comensal/Carrito.jsx`: ajustan las notas a los 200 caracteres permitidos por SQL. Los carritos anteriores con notas más largas se conservan recortando la nota.
- `public/dist/`: se recompiló con Vite para que el servidor sirva la nueva interfaz.

## Comprobaciones

- Compilación de Vite completada sin errores.
- Prueba aislada del transformador: dos cafés con opción «Grande» enviaron `option_ids: [30]`, cantidad 2 y fecha de Lima; un rechazo de la API mostró su mensaje.
- La prueba de usuario previa devolvió 201 desde el navegador tras ajustar el horario del local. Ese pedido quedó guardado en SQL.

## Alcance pendiente

«Mis pedidos», historial, detalle, cancelación y el panel de pedidos del local aún consumen el almacén de demostración. El siguiente paso es crear las consultas SQL y conectar esas pantallas. Hasta entonces, el código mostrado en la confirmación es la referencia del pedido real, aunque no aparezca en «Mis pedidos».
