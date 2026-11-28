# Acceso a la edición del perfil — 28 de noviembre de 2026

- `src/widgets/MenusTopbar.jsx`: la opción del menú del encargado ahora se llama «Editar perfil del local» y abre `/local/perfil/editar`. Antes enviaba a `/local/perfil`, lo que no producía un cambio visible cuando ya se estaba en esa página.
- `src/entries/local/local.css`: en pantallas amplias, el menú se despliega a la izquierda del control de usuario para dejar visible el botón de edición de la página.
- `src/pages/local/PerfilLocal.jsx`: se declara explícitamente el tipo del botón de edición.
- `public/dist/`: compilación actualizada. `npm.cmd run build` finalizó correctamente.
