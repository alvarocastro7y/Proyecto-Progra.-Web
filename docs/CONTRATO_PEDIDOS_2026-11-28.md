# Paso 1 — contrato de pedidos y estado de la base (28 de noviembre de 2026)

## Estado comprobado sin modificar datos

- La base actual registra las seis migraciones hasta `20261128200000`. Esto cambió respecto al diagnóstico anterior: la de aprobación (`20261128180000`) y las dos de imágenes ya figuran aplicadas.
- Existen `orders`, `order_items`, `order_item_options` y `order_status_history`, con 20 pedidos y 60 filas de historial de ejemplo.
- `diners.user_id` vincula la sesión con el comensal. El usuario de demostración Fabrizio (`users.id = 3`) tiene `diners.id = 1`.
- Los 20 códigos sembrados son distintos, pero `orders.code` no tiene restricción UNIQUE.
- La base contiene Recibido, En preparación, Listo para recoger, Entregado, Cancelado y Rechazado. La interfaz también usa No recogido, que falta en el catálogo SQL.
- `order_items.notes` admite 200 caracteres; el carrito actual permite 240. El servidor deberá validar 200 o ampliar la columna antes de conectar la compra.
- El registro nuevo de comensales aún usa memoria. Una cuenta creada allí no obtiene fila en `diners`, por lo que todavía no podría crear pedidos SQL.

## Contrato propuesto para la implementación

> Actualización del 28/11/2026: la creación de pedidos ya está implementada en `POST /api/v1/comensal/orders`. El código se obtiene de `order_code_seq` (no del ID del pedido), la respuesta 201 devuelve los datos principales del pedido y la migración de código único y estado «No recogido» ya se aplicó. Los apartados de consulta, cambio de estado e integración de la interfaz siguen siendo propuestas. Véase `API_CREAR_PEDIDOS_2026-11-28.md` para el contrato implementado y las pruebas.

### Crear pedido

`POST /api/v1/comensal/orders`, sesión vigente con rol `comensal`.

```json
{
  "venue_id": 1,
  "pickup_date": "2026-11-28",
  "pickup_slot": "12:30",
  "items": [
    { "product_id": 15, "quantity": 2, "notes": "Sin ají", "option_ids": [7] }
  ]
}
```

- El servidor obtiene `diner_id` desde `req.session.user.id`; nunca lo acepta del cuerpo.
- El servidor comprueba que el local esté abierto, que atienda ese día y que la franja siga disponible en hora de Lima. Valida que cada producto pertenezca al local, esté activo y disponible, y que sus opciones pertenezcan a él y respeten sus grupos.
- Precios, nombres y recargos se leen de SQL al confirmar. El cliente no envía importes fiables. `order_items.unit_price` conserva el precio base del producto; `order_item_options.extra_price` conserva cada recargo; `orders.subtotal` y `total` se calculan como suma de `(precio base + recargos) × cantidad`.
- La creación de `orders`, ítems, opciones y la primera fila de historial (Recibido, `changed_by` igual al usuario de sesión) ocurre en una sola transacción.
- El código se deriva del ID insertado (`PED-<id>`), con índice UNIQUE para evitar colisiones. Antes de usarlo se debe comprobar el espacio de códigos existente y elegir una secuencia que no choque con los códigos semilla.
- La respuesta devuelve el código y el pedido completo. La interfaz solo vacía el carrito después de un 201 confirmado.

### Consultar y cambiar estado

- `GET /api/v1/comensal/orders` y `GET /api/v1/comensal/orders/:code`: solo pedidos del comensal autenticado.
- `POST /api/v1/comensal/orders/:code/cancel`: permite cancelar únicamente desde Recibido y dentro del límite actual de cinco minutos; actualiza `orders` y agrega historial en la misma transacción.
- `GET /api/v1/local/orders?venue_id=...` y `GET /api/v1/local/orders/:code`: exigen que el encargado tenga acceso al local.
- `PATCH /api/v1/local/orders/:code/status`: acepta solo transiciones autorizadas; guarda estado, motivo y una nueva fila de `order_status_history` en una transacción. El historial previo nunca se borra.
- La entrega contra código consulta el pedido de ese local y verifica su estado antes de marcarlo Entregado.

## Ajustes previos al primer POST

1. Añadir índices/restricciones para el código y considerar el estado No recogido.
2. Resolver el límite de notas de 200 frente a 240 caracteres.
3. Usar explícitamente `America/Lima` al convertir fecha y hora de recojo porque las columnas SQL son `timestamp without time zone`.
4. Mantener la compatibilidad temporal con pedidos de demostración mientras se conectan las pantallas, sin borrar `src/data/` antes de terminar la migración funcional.

Este documento define el siguiente paso; no se ejecutó SQL ni se cambiaron rutas o pantallas durante esta revisión.
