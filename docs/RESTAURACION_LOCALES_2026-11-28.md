# Restauración de cuatro locales — 28 de noviembre de 2026

## Motivo

La cuenta `encargado@ulima.edu.pe` solo veía Coffee Break en el selector porque la base no tenía la tabla de asignaciones. El código del selector ya estaba preparado para listar todos los locales autorizados.

## Respaldo previo

Se guardó un respaldo completo en formato `pg_dump -Fc` antes del cambio:

`C:\Users\Luz Mera\.codex\.chatgpt-projects\g-p-6ab5c53940588191a3c84dc1ae23e40f\tmp\campuspide_before_restore_20261128.dump`

El respaldo está fuera del repositorio y puede contener datos de usuarios. No incluirlo al subir el proyecto.

## Cambio aplicado a la base configurada en `.env`

Se aplicó **solo** `db/migrations/20261128020000_restore_demo_locales.sql` mediante dbmate. La versión `20261128020000` quedó registrada en `schema_migrations`. La migración posterior de solicitudes de administrador (`20261128180000`) no se aplicó.

La migración creó `venue_manager_assignments` y asignó los locales 1, 2, 3 y 4 al encargado de la cuenta 2. Conservó los dueños originales (`venues.user_id`: 2, 5, 6 y 7). También recuperó los nombres y datos de demostración en las filas semilla correspondientes: perfiles, sede, horario de Central, fotos, categorías y productos faltantes. No modificó los pedidos históricos ni cambió los estados Abierto/Suspendido/Cerrado.

## Verificación posterior

La consulta que usa el selector para la cuenta 2 devolvió, en orden:

1. Cafetería Central
2. Sanguchería pabellón E
3. Café de Biblioteca
4. Juguería La Fuente

Se comprobaron las cuatro asignaciones, los dueños originales y los productos por local (27, 6, 4 y 3 respectivamente). La base conserva las migraciones `20261128011558`, `20261128011945` y `20261128020000`.

## Alcance

No se realizaron operaciones de Git ni se subió el proyecto. En esta intervención no se cambiaron archivos de código; este documento deja constancia de la migración aplicada.
