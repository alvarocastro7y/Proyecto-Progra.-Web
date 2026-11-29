# Etapa 2: creación de pedidos en SQL

Fecha: 28/11/2026. Se modificó el proyecto local; no se realizaron operaciones de Git.

## Archivos modificados

- `db/migrations/20261128210000_prepare_orders_api.sql`: índice único para `orders.code`, secuencia `order_code_seq` inicializada por encima de los códigos existentes y estado «No recogido». Migración aplicada en la base local.
- `admin/services/order_services.js`: valida sesión de comensal, local, horario de Lima, franja de recojo, productos, cantidades y opciones. Recalcula precios desde SQL y crea pedido, ítems, opciones e historial «Recibido» en una transacción.
- `admin/apis/order_apis.js`: respuesta JSON de creación y errores.
- `admin/configs/routes.js`: registra `POST /api/v1/comensal/orders` con autenticación y rol de comensal.
- `configs/middlewares.js`: devuelve JSON 403 si otra clase de usuario llama a una ruta API de comensal.
- `docs/CONTRATO_PEDIDOS_2026-11-28.md`: nota de actualización del contrato inicial.

## Petición y respuesta

`POST /api/v1/comensal/orders` requiere una sesión de comensal y JSON como el siguiente:

```json
{
  "venue_id": 1,
  "pickup_date": "AAAA-MM-DD",
  "pickup_slot": "11:00",
  "items": [
    { "product_id": 1, "quantity": 2, "option_ids": [30], "notes": "Sin azúcar" }
  ]
}
```

La fecha debe ser hoy en `America/Lima`; la franja es de 30 minutos y debe quedar dentro del horario del local, con tiempo suficiente para preparar el pedido. Los identificadores de opciones del ejemplo pertenecen a los datos locales actuales y pueden cambiar. El servidor obtiene el comensal de la sesión, nunca del cuerpo de la petición. El precio base y los recargos provienen de SQL; las notas admiten hasta 200 caracteres según la columna existente. Un 201 devuelve `success: true` y `data` con `id`, `code`, `pickup_time`, `subtotal`, `total`, `created`, `venue_id` y `status`. Los errores se devuelven en JSON con códigos 400, 403, 404, 409 o 500.

## Comprobaciones realizadas

- Antes de aplicar la migración se creó un respaldo local en `tmp/campuspide_before_orders_20261128.dump`, fuera del repositorio del proyecto. Puede contener datos de usuarios y no debe publicarse.
- La migración se aplicó en la base local. La inserción de un pedido con dos cafés «Grande» calculó S/ 10.00: dos veces S/ 3.50 de precio base más S/ 1.50 de opción. Se comprobó que el ítem, la opción y una fila de historial quedaron en la misma transacción; luego se revirtió expresamente la transacción de prueba.
- Una opción obligatoria omitida devolvió 409. La ruta HTTP devolvió 403 sin sesión y 400 JSON con sesión de comensal y cuerpo inválido; esas solicitudes no crearon pedidos.
- La secuencia avanza aun cuando se revierten las pruebas, por lo que puede haber saltos en los códigos. No afecta su unicidad.

## Pendiente para la siguiente etapa

El carrito y la confirmación de compra de React aún usan datos de demostración. Hay que conectar la confirmación con esta ruta, armonizar el límite de notas de 200 caracteres y mostrar los errores de disponibilidad sin vaciar el carrito. También faltan las APIs SQL de consulta, cancelación y cambio de estado de pedidos, y la persistencia SQL del registro de nuevos comensales.
