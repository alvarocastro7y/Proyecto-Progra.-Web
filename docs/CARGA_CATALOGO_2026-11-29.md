# Carga del catálogo (29/11/2026)

## Problema

Al entrar en «Locales», el navegador lanzaba decenas de consultas de grupos de opciones a la vez y repetía la misma carga desde dos componentes. En la captura de Red aparecían fallos de conexión en `grupos`, `venues` y `sessions`, y la pantalla mostraba «Network Error».

## Cambio

- `src/data/catalogo.js`: las instancias del catálogo comparten una consulta en curso.
- Los grupos de opciones se consultan en lotes de cuatro para limitar las solicitudes simultáneas al servidor y al pool SQL.
- `package.json`: `nodemon` deja de vigilar `sessions/**`. Los archivos de sesión tienen extensión `.json`; una actualización de sesión podía reiniciar Express en plena carga.
- No se modificaron datos ni el esquema de PostgreSQL.

## Verificación

- `npm.cmd run build`: correcto.
- La API pública de locales, cartas y grupos respondió HTTP 200 en la instancia de diagnóstico.
- La configuración de `nodemon` excluye ahora los archivos de sesión.
- Queda pendiente confirmar en el navegador del usuario que «Locales» cargue sin el error de red.
