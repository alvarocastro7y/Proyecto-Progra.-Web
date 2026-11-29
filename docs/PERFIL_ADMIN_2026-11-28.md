# Perfil del administrador

Fecha: 28/11/2026. No se realizaron operaciones de Git.

## Hallazgo

La base ya tenía dos usuarios administradores y el panel `/admin` ya incluía métricas, cuentas, bloqueos y solicitudes. Faltaba una sección visible «Mi perfil». El layout intentaba cargar `/dist/css/index.css`, un archivo inexistente que devolvía 404.

## Archivos modificados

- `admin/services/admin_profile_service.js`: lee del usuario autenticado el correo, rol, estado y hasta diez registros de actividad; no devuelve contraseña ni tokens.
- `admin/apis/admin_apis.js` y `admin/configs/admin_routes.js`: agregan `GET /api/v1/admin/me`, protegido por la sesión administradora existente.
- `src/entries/admin/adminApi.js`, `adminViews.jsx`, `admin.jsx` y `admin.css`: añaden «Mi perfil» a la barra superior y navegación, con datos y actividad reciente.
- `views/layouts/admin.ejs`: elimina la referencia al CSS inexistente.
- `admin/controllers/admin_controllers.js`: corrige el título de `/admin`.
- `public/dist/`: compilación de Vite actualizada.

## Comprobaciones

- La cuenta administradora de demostración inicia sesión y redirige a `/admin` (302); la página responde 200.
- `GET /api/v1/admin/me` responde 200 con su correo y dos entradas de actividad. Sin sesión o con rol de comensal responde 403.
- El archivo compilado contiene la sección de perfil y la página ya no pide `index.css`.
- Compilación de Vite y comprobaciones de sintaxis completadas.

El perfil es de consulta. La edición de credenciales requiere completar la migración del inicio de sesión de las cuentas semilla a contraseñas cifradas en SQL; el login de demostración aún da prioridad a `website/usuarios.js`.
