# Etapa 5: bandeja y estados del local en SQL

Fecha: 28/11/2026. No se realizaron operaciones de Git.

## Archivos modificados

- `admin/services/local_order_services.js`: lista únicamente los pedidos de locales propios o asignados al encargado, con ítems, opciones, historial y datos del comensal. Valida las transiciones y guarda estado e historial en una transacción.
- `admin/apis/local_order_apis.js` y `admin/configs/routes.js`: agregan `GET /api/v1/local/orders` y `PATCH /api/v1/local/orders/:code/status` con sesión de encargado.
- `src/data/pedidosTienda.js`: sustituye los pedidos semilla y los del navegador por pedidos SQL; actualiza la bandeja cada 15 segundos y al volver a la pestaña. Conserva las funciones que usan bandeja, detalle, entrega, resumen y contador lateral.
- `src/pages/local/Bandeja.jsx`, `DetallePedido.jsx`, `EntregaCodigo.jsx` y `ResumenDia.jsx`: muestran el estado de carga y errores. Las acciones esperan la respuesta del servidor antes de anunciar éxito. La entrega acepta códigos de 4 a 6 dígitos.
- `public/dist/`: compilación de Vite actualizada.

## Reglas

- Recibido → En preparación o Rechazado.
- En preparación → Listo para recoger, Recibido o Rechazado.
- Listo para recoger → En preparación, Entregado o No recogido.
- «No recogido» solo se permite más de 15 minutos después de la hora de recojo en Lima.
- Los estados finales no se modifican. Cada cambio agrega una fila a `order_status_history`; los pasos previos permanecen.
- El servidor comprueba que el código pertenece al local indicado y que el encargado lo administra.

## Comprobaciones

- La cuenta de encargado recibió los 21 pedidos SQL, incluido `PED-5003` de Fabrizio. La API HTTP respondió 200.
- Un comensal no pudo cambiar el pedido (403). Usar un local distinto con el código de `PED-5003` devolvió 404.
- En una transacción de prueba se creó un pedido y pasó por Recibido → En preparación → Listo para recoger → Entregado. Se comprobaron las cuatro filas de historial y después se revirtió toda la transacción.
- Se probó también Recibido → En preparación → Listo para recoger → No recogido dentro de otra transacción revertida.
- La interfaz compiló sin errores. La prueba de transición desde botones del navegador queda para la validación visual del usuario.
