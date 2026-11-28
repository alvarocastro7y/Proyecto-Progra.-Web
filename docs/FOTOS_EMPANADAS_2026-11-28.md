# Fotos de empanadas — 28 de noviembre de 2026

- Se generaron `public/assets/img/productos/empanada-pollo.png` y `empanada-queso.png` como fotografías ilustrativas para los dos productos sin imagen de la captura.
- Los registros actuales `products.id = 16` (pollo) y `17` (queso) tenían `picture_url = NULL`; la empanada de carne ya tenía foto y no se tocó.
- `db/migrations/20261128190000_add_missing_empanada_photos.sql` asigna las rutas solo si las fotos siguen vacías. El mismo cambio se aplicó a la base local actual para que la carta se actualice de inmediato.
- No se modificaron precios, disponibilidad, categorías ni otros productos. No se requirió cambiar React ni recompilar el frontend.
