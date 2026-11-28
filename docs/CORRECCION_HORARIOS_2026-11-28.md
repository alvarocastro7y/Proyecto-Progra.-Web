# Aclaración de horarios — 28 de noviembre de 2026

## Diagnóstico

- El 28 de noviembre de 2026 es sábado en Lima. Cafetería Central tiene guardado sábado de 08:00 a 13:00 y domingo de 08:00 a 17:00.
- La ficha del comensal mostraba el horario del sábado. La vista previa del encargado estaba seleccionada en domingo. Eran días distintos, aunque la interfaz no lo explicaba suficientemente.
- A las 15:55 del sábado, «Abierto · fuera de horario» corresponde al cierre de las 13:00. «Abierto» es el estado manual del local; las horas determinan si se pueden recibir pedidos.

## Archivos modificados

- `src/data/diaLima.js`: calcula el día de la semana en la zona `America/Lima`.
- `src/data/catalogo.js`: usa ese día para leer el horario y entrega el nombre del día a la vista.
- `src/pages/comensal/ListaLocales.jsx`: muestra el día junto al horario de cada local.
- `src/pages/local/HorarioAtencion.jsx`: abre la vista previa en el día actual de Lima y aclara que esta puede mostrar otro día seleccionado.
- `public/dist/`: compilación actualizada de Vite.

## Verificación

- `npm.cmd run build`: correcto.
- Se compararon las copias de los archivos fuente y los paquetes compilados con el proyecto original en D: mediante SHA-256.
- No se modificaron datos ni horarios de la base de datos.
