# Aviso de bloqueo en la sesión del comensal

## Causa

La página del comensal podía permanecer abierta sin hacer peticiones. El servidor aplicaba el bloqueo en la siguiente petición protegida, por lo que el aviso no aparecía hasta navegar o actualizar.

## Cambio

- `website/apis.js`: la consulta de sesión comprueba el estado actual de la cuenta y distingue bloqueo de sesión vencida.
- `configs/middlewares.js`: una API protegida sigue negando el acceso a una cuenta bloqueada, pero conserva el motivo para que la página abierta pueda mostrarlo.
- `src/entries/comensal/comensal.jsx`: comprueba el estado cada cinco segundos y al volver a la pestaña; muestra un aviso sobre la pantalla si la cuenta fue bloqueada.
- `src/entries/comensal/comensal.css`: estilos del aviso.

El servidor mantiene el control de acceso; el aviso del navegador solo comunica el cambio de estado. No se modificó la base de datos ni se usó Git.
