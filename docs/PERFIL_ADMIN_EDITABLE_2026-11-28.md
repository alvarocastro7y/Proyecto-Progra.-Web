# Perfil editable del administrador (28/11/2026)

## Cambios

- `db/migrations/20261128220000_admin_profile.sql`: añade `users.display_name` y `logs.is_demo`. Conserva los datos existentes, asigna «Administración» y «Eduardo Cuba» a las cuentas semilla y marca como ejemplos los doce registros de actividad iniciales. Migración aplicada en la base local.
- `website/auth_repository.js`, `website/controllers.js`: el login carga el nombre visible persistido en SQL.
- `admin/services/admin_profile_service.js`: consulta perfil y actividad, valida y guarda el nombre, comprueba la contraseña actual y guarda la nueva con bcrypt. Cada cambio crea un registro real en `logs`; cambiar la contraseña incrementa `session_version` para revocar las demás sesiones.
- `admin/apis/admin_apis.js`, `admin/configs/admin_routes.js`: rutas protegidas `PATCH /api/v1/admin/me` y `PATCH /api/v1/admin/me/password`.
- `src/entries/admin/adminApi.js`, `admin.jsx`, `adminViews.jsx`, `admin.css`: formularios de nombre y contraseña, mensajes de error y etiqueta «Ejemplo» en la actividad sembrada.

## Verificación

- La migración se aplicó y el perfil de Eduardo devuelve «Eduardo Cuba»; el registro de Pedro Vargas devuelve `is_demo: true`.
- `npm.cmd run build` y `node --check` completaron sin errores.
- Con un administrador temporal se probó: guardar nombre, rechazar contraseña actual incorrecta (400), guardar contraseña válida, mantener la sesión actual, invalidar otra sesión (403) e iniciar sesión con la nueva clave. Se eliminó la cuenta temporal al terminar.

No se usó Git ni se modificó la contraseña de las cuentas administradoras reales.
