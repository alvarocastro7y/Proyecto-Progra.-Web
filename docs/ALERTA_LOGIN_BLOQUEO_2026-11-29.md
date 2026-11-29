# Alerta de cuenta bloqueada en el inicio de sesión

## Cambio

- `website/controllers.js`: identifica la denegación por bloqueo administrativo y envía un tipo de error específico a la vista.
- `views/website/login.ejs`: presenta el mensaje de bloqueo; los demás errores conservan su alerta. El mensaje de validación del navegador se construye con nodos de texto.
- `public/assets/css/coffeebreak.css`: añade el estilo de la alerta de bloqueo dentro de la tarjeta de acceso.

## Comprobación

- Una solicitud local `POST /login` con la cuenta bloqueada devolvió HTTP 403, contenido HTML y la alerta `cb-alert-blocked`.
- No se modificó la base de datos ni se usó Git.
