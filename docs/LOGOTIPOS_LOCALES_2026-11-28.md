# Logotipos de los cuatro locales — 28 de noviembre de 2026

- Se crearon cuatro logotipos SVG propios en `public/assets/img/logos/`: Cafetería Central, Sanguchería pabellón E, Café de Biblioteca y Juguería La Fuente.
- `db/migrations/20261128200000_add_demo_venue_logos.sql` asigna cada logotipo solamente si `logo_url` continúa vacío y el local conserva el nombre esperado. También se aplicó el mismo cambio a la base local actual.
- `src/widgets/MenusTopbar.jsx` y `src/entries/local/local.css` muestran el logotipo en el selector y su menú. El perfil ya muestra `logo_url` junto al nombre, por lo que no necesitó cambios.
- No se modificaron las portadas del banner, las fotos de la galería ni los productos de la carta. Si el encargado reemplaza un logotipo desde el perfil, se verá el nuevo.
- Verificación: los cuatro SVG son XML válido y `npm.cmd run build` finalizó correctamente.
