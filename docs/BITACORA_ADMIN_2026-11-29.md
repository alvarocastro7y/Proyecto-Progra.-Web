# Bitácora de acciones administrativas (29/11/2026)

## Archivos modificados

- `admin/repositories/admin_accounts_repository.js`: bloquear y desbloquear una cuenta SQL crea una fila en `logs` con el administrador que actuó. El log se guarda dentro de la misma transacción que `users` y `user_blocks`. Repetir el estado actual no crea otro registro.
- `admin/repositories/admin_applications_repository.js`: aprobar o rechazar una solicitud crea una fila en `logs` dentro de la transacción de la decisión. Una aprobación fallida se revierte sin log.

La tabla `logs` ya existía y `is_demo` tiene valor por defecto `FALSE`, por lo que no se necesitó una migración. Los nuevos registros aparecen en «Actividad reciente» del administrador que realizó la acción.

## Verificación

- `node --check` de ambos archivos: correcto.
- Con un administrador, un comensal y solicitudes temporales se probaron bloqueo, repetición sin cambio, desbloqueo, rechazo y aprobación. Se verificaron cuatro logs reales (`is_demo = FALSE`).
- Una aprobación con correo duplicado devolvió 409 y no creó un quinto log.
- Se retiraron los usuarios, bloqueos, solicitudes, local y logs temporales. Una consulta final confirmó que no quedó ninguno.

No se usó Git ni se cambiaron registros reales de usuarios.
