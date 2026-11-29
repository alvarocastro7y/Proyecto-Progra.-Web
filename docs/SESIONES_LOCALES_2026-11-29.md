# Sesiones locales persistentes

## Problema

En Windows, `configs/bootstrap.js` usaba `MemoryStore`; cada reinicio de Express borraba las sesiones. Si no había `SESSION_SECRET`, la clave se generaba de nuevo en cada arranque y también invalidaba las cookies existentes.

## Cambio

- Las sesiones locales se guardan en `sessions/` mediante `session-file-store`.
- Un archivo `sessions/.session-secret` conserva la clave local si no está definida la variable `SESSION_SECRET`. La carpeta `sessions/` ya está excluida de Git.
- Las escrituras de una misma sesión se ejecutan en orden para evitar los conflictos de archivos observados en Windows.
- El almacenamiento temporal de Vercel no se cambió; para ese despliegue sigue siendo necesario configurar `SESSION_SECRET` y un almacén persistente.

## Comprobación

En un servidor de prueba local se inició sesión con una cuenta semilla, se reinició el proceso y la misma cookie siguió dando HTTP 200 en `/api/v1/sessions`. Doce peticiones simultáneas también devolvieron HTTP 200. El servidor principal respondió HTTP 200 en `/login`. No se usó Git ni se modificó el esquema de la base.
