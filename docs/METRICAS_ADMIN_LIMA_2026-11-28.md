# Etapa 6: métricas del administrador en hora de Lima

Fecha: 28/11/2026. No se realizaron operaciones de Git.

## Hallazgo

El panel administrador y su API de métricas ya existían y consultaban SQL. El período usaba `DATE(orders.created)` en UTC, por lo que `PED-5003`, creado a las 21:14 del 28/11 en Lima, aparecía el 29/11. El filtro del 28/11 mostraba seis pedidos en vez de siete. «Pedidos por franja horaria» agrupaba por la hora UTC de creación, aunque la franja corresponde al recojo.

## Archivos modificados

- `admin/repositories/admin_metrics_repository.js`: aplica la fecha de Lima al período y a las series diarias; agrupa las franjas por la hora de `pickup_time`.
- `admin/configs/admin_routes.js`: acepta tanto administradores de demostración como cuentas administradoras SQL, siempre comprobando rol, bloqueo y versión de sesión.
- `src/entries/admin/adminApi.js`: calcula las fechas predeterminadas en Lima.
- `public/dist/`: recompilación de Vite.

## Comprobaciones

- Consulta directa: el 28/11 pasó de seis a siete pedidos; la franja 21:00 tiene un pedido y Cafetería Central suma siete.
- `GET /api/v1/admin/metrics?from=2026-11-28&to=2026-11-28` respondió 200 con siete pedidos bajo la sesión administradora.
- Sintaxis JavaScript y compilación de Vite completadas.

Las ventas y el ticket promedio siguen considerando únicamente pedidos Entregados; `PED-5003` en preparación cuenta como pedido, pero todavía no como venta.
