# Permisos de edición de la carta

## Problema

Las rutas de escritura de productos, categorías y grupos de opciones no comprobaban la sesión ni la relación del encargado con el local. Las rutas de lectura son públicas porque las usan el directorio y la carta del comensal.

## Cambio

- `admin/configs/routes.js`: exige `requireAuth` y `soloLocal` en cada ruta de escritura; la lectura pública permanece disponible.
- `admin/configs/carta_permissions.js`: obtiene el local asociado al producto, categoría o grupo solicitado y comprueba que el usuario sea dueño o encargado asignado mediante `canManage`. Al crear productos o categorías, verifica el `venue_id` del formulario.
- No se modificó el esquema ni los datos de la base.

## Verificación

- Carta pública: HTTP 200.
- Escritura sin sesión: HTTP 403; sesión de comensal: HTTP 403.
- Encargado de otro local: HTTP 403 al modificar producto, categoría o grupo, y al crear un producto o categoría en el local ajeno.
- Encargado asignado: una solicitud propia con datos inválidos llega a la validación normal y devuelve HTTP 400.
- Las solicitudes de prueba no crearon, editaron ni borraron registros. No se usó Git.
