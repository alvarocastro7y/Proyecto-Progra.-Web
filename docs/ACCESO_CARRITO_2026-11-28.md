# Acceso al carrito — 28 de noviembre de 2026

- La captura muestra una sesión de **Encargado**. Las rutas `/comensal/*`, incluido el carrito, exigen el rol **Comensal**. El 403 es la protección prevista; una cuenta de encargado no puede ver ni confirmar pedidos como comensal.
- `configs/middlewares.js`: el 403 ahora explica que hay otro rol activo y que se debe iniciar sesión con una cuenta de comensal.
- `views/403.ejs`: las acciones muestran «Volver a mi panel» y «Cambiar a cuenta de comensal» cuando la sesión es de encargado o administrador. Se eliminó el enlace engañoso «Ir a mis pedidos» para esos roles.
- La acción de cambiar de cuenta usa `/sign-out`, que cierra la sesión y redirige a `/login`.
- Verificación: `node --check configs/middlewares.js` y renderizado EJS para los roles local, comensal y administrador.
