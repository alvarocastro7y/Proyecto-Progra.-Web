# Autenticación y cuenta conectadas a PostgreSQL (28/11/2026)

## Archivos modificados

- `package.json`, `package-lock.json`: dependencia `bcryptjs` para comprobar los hashes bcrypt ya presentes en `users`.
- `website/passwords.js`: genera hashes bcrypt para cuentas nuevas y conserva la lectura de hashes scrypt de solicitudes anteriores.
- `website/auth_repository.js`: consultas SQL para login, registro de `users` y `diners` en una transacción, datos de cuenta, cambio de contraseña y recuperación mediante token de un solo uso.
- `website/controllers.js`: login y registro de comensales basados en SQL; recuperación de contraseña almacenada en `users`. El alias `eduardocuba` apunta a su correo SQL.
- `admin/controllers/comensal_controllers.js`: «Mi cuenta» lee y guarda `diners`; la contraseña se verifica y cambia en `users`, incrementando `session_version`.
- `views/website/registro.ejs`: muestra errores generales de la base y evita prometer un correo de verificación que aún no se envía.

No se cambiaron migraciones ni datos permanentes de las cuentas existentes. La cuenta temporal usada para la prueba se eliminó al terminar.

## Verificación realizada

- Login HTTP con las cuentas semilla de comensal, encargado y administrador: redirecciones esperadas. También funciona el alias `eduardocuba` con la contraseña SQL `Coffee123`.
- Registro de una cuenta temporal, login, apertura de «Mi cuenta», edición de datos, cambio de contraseña y login con la nueva contraseña: correctos.
- Recuperación: enlace válido, cambio de contraseña, rechazo de la reutilización del mismo enlace y nuevo login: correctos.
- `node --check` en los archivos JavaScript modificados y `npm.cmd run build`: correctos.

## Límite actual

El proyecto todavía simula el envío del enlace de recuperación en la consola del servidor; no hay proveedor de correo configurado. En desarrollo, el enlace también aparece en la página. Las sesiones abiertas antes de este cambio pueden seguir usando el origen antiguo hasta cerrar sesión y volver a entrar.
