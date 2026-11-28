# CoffeeBreak · Pedidos anticipados en cafeterías del campus

Programación Web · 2026-2 · Tema 8 · Grupo 8

Plataforma web para pedir con anticipación en las cafeterías y concesionarios de la Universidad de Lima y recoger el pedido sin hacer cola. Los requerimientos completos están en [`docs/Proyecto_PW_2026-2_Tema8_Pedidos_en_Cafeterias.docx`](docs/Proyecto_PW_2026-2_Tema8_Pedidos_en_Cafeterias.docx) y el diseño de cada pantalla en `docs/Tema8_Mockups_f.pdf`.

| Componente | Tecnología |
|---|---|
| Servidor | Node.js + Express 5 |
| Vistas del servidor | EJS + `ejs-mate` (layouts) |
| Interfaz de los paneles | React 18 + React Router, empaquetado con Vite |
| Estilos | Bootstrap 5 + CSS propio (`public/assets/css/coffeebreak.css`) |
| Sesiones | `express-session` + `session-file-store` + `connect-flash` |

---

## 1. Cómo levantar el proyecto

```bash
npm install
npm run dev
```

Luego abrir **http://localhost:3000**.

`npm run dev` usa `concurrently` para ejecutar **dos procesos a la vez**:

| Proceso | Comando | Qué hace |
|---|---|---|
| `REACT` | `vite build & npm run watch` | Compila el código React de `src/` hacia `public/dist/` y lo vuelve a compilar cada vez que se guarda un archivo de `src/` o `views/` (con `chokidar`). |
| `EXPRESS` | `npm run dev-server` → `nodemon server.js` | Levanta el servidor Express en el puerto `PORT` (por defecto 3000) y lo reinicia al cambiar un archivo del servidor. |

> Express es el único servidor que atiende al navegador. Vite **no** se usa como servidor de desarrollo, solo como compilador: genera archivos `.js` y `.css` que Express sirve como estáticos desde `/dist/...`.

### `vite.config.js`

```js
base: '/dist/',            // las rutas generadas empiezan con /dist/
build: {
  outDir: 'public/dist',   // Express sirve esta carpeta en /dist
  rollupOptions: {
    input: {               // una "entrada" (un programa React) por rol
      web:      'src/entries/web/web.jsx',
      comensal: 'src/entries/comensal/comensal.jsx',
      local:    'src/entries/local/local.jsx',
      admin:    'src/entries/admin/admin.jsx'
    },
    output: {
      entryFileNames: 'js/[name].js',  // → public/dist/js/comensal.js
      // los .css importados por cada entrada → public/dist/css/comensal.css
    }
  }
}
```

Cada rol tiene **su propio programa React**. Por ejemplo, el layout del comensal (`views/layouts/comensal.ejs`) carga solo `/dist/js/comensal.js` y `/dist/css/comensal.css`, así el comensal no descarga el código del panel del local.

> `public/dist/` está en `.gitignore`: se genera al compilar. Los CSS que usan las vistas EJS y que **no** pasan por Vite (cabecera y pie del comensal, páginas de error, estilos de CoffeeBreak) están en `public/assets/css/`.

### Otros comandos

| Comando | Uso |
|---|---|
| `npm run build` | Compila React una vez (lo usa Vercel al desplegar). |
| `npm run db:new <nombre>` / `db:up` / `db:rollback` | Migraciones de base de datos con `dbmate` (entrega 2). |

---

## 2. Estructura de carpetas

| Carpeta / archivo | Contenido |
|---|---|
| `server.js` | Punto de entrada en local: crea la app y llama a `bootstrap`. |
| `api/index.js` | Punto de entrada en Vercel. |
| `configs/bootstrap.js` | Configura Express: sesiones, flash, EJS, archivos estáticos y rutas. |
| `configs/middlewares.js` | `requireAuth`, `soloRolComensal`, `soloLocal`, `soloRolAdmin`, `redirecionarSiLogueado`, 404. |
| `website/` | Parte pública y de acceso: `routes.js`, `controllers.js`, `usuarios.js` (datos temporales), `validaciones.js`. |
| `admin/` | Paneles con sesión: `configs/routes.js` y los controladores del comensal, del local y del administrador. |
| `views/` | Vistas EJS: `layouts/`, `partials/` (cabeceras y pies), `website/`, `comensal/`, `local/`, `admin/`. |
| `src/` | Código React: `entries/` (una por rol), `routes/` (listas de rutas), `pages/`, `layouts/`, `partials/`, `widgets/`, `data/`. |
| `public/` | Archivos estáticos: imágenes, CSS propio y el `dist/` generado por Vite. |
| `docs/` | Requerimientos, mockups y diagrama ER (`pedidos_campus.puml`). |

> **Convención del grupo:** cada archivo `.js`, `.jsx`, `.css` y `.ejs` lleva su ruta como comentario en la primera línea, por ejemplo `// website/controllers.js` o `<!-- views/website/login.ejs -->`.

---

## 3. Cómo funciona el ruteo

Cada rol tiene un **prefijo** en sus URL:

| Rol | Prefijo | Ejemplo | Protección |
|---|---|---|---|
| Visitante | `/` | `/locales/2` | Ninguna |
| Comensal | `/comensal/` | `/comensal/pedidos/1234` | `requireAuth` + `soloRolComensal` |
| Local (encargado) | `/local/` | `/local/bandeja` | `requireAuth` + `soloLocal` |
| Administrador | `/admin` | `/admin` | `soloRolAdmin` |

Cuando el navegador pide una URL de un panel, intervienen **tres capas**:

```
1. Express  (admin/configs/routes.js)
   ¿La URL existe? ¿Inició sesión? ¿Tiene el rol correcto?  → si no: 403 / 404
        │
2. Controlador  (admin/controllers/comensal_controllers.js)
   Devuelve una vista EJS con la cabecera, el pie y un <div id="root"></div>
        │
3. React Router  (src/entries/comensal/comensal.jsx)
   Lee la URL y dibuja dentro de #root la pantalla que corresponde
```

Las rutas de React no se escriben una por una: están en una **lista central** (`src/routes/comensalRoutes.js`, `localRoutes.js`, `webRoutes.js`) y la entrada las genera con `.map()`. Si una URL cambia, se cambia en un solo sitio. La función `rutaComensal('carta', { idLocal: 2 })` devuelve `/comensal/locales/2`.

**Para conectar una pantalla nueva** del comensal o del visitante, se agrega al objeto `PANTALLAS` de su entrada:

```jsx
const PANTALLAS = {
  locales: <ListadoLocales />,
};
```

Las secciones que aún no tienen pantalla muestran "pendiente de implementación". Si se crea una URL nueva, hay que agregarla **en la lista de React y en las rutas de Express**.

### Rutas del comensal

| Ruta | Pantalla | Historia |
|---|---|---|
| `/comensal` | Redirige a `/comensal/locales` | — |
| `/comensal/locales` | Locales abiertos | HU-3 |
| `/comensal/locales/:idLocal` | Carta del local | HU-3 |
| `/comensal/locales/:idLocal/productos/:idProducto` | Detalle del producto | HU-3 |
| `/comensal/carrito` | Carrito | HU-3 |
| `/comensal/confirmar` | Confirmar pedido | HU-4 |
| `/comensal/pedidos` | Mis pedidos | HU-4 |
| `/comensal/pedidos/historial` | Historial y total gastado | HU-4 |
| `/comensal/pedidos/:codigo` | Detalle del pedido | HU-4 |
| `/comensal/pedidos/:codigo/calificar` | Calificar pedido | HU-6 |
| `/comensal/calificaciones` | Mis calificaciones | HU-6 |
| `/comensal/cuenta` | Mi cuenta (EJS, ver HU-1) | HU-1 |

### Rutas del visitante

`/locales`, `/locales/:idLocal` y `/locales/:idLocal/productos/:idProducto` muestran las cartas **en modo lectura**. Si un comensal con sesión abre una de ellas, se le redirige a la misma página dentro de su panel (`/locales/2` → `/comensal/locales/2`).

---

## 4. HU-1 · Cuenta y acceso

| Pantalla (mockup) | Ruta | Vista | Controlador |
|---|---|---|---|
| 1.2 Inicio de sesión | `GET/POST /login` | `views/website/login.ejs` | `website/controllers.js` → `login`, `ingresar` |
| 1.3 Crear cuenta (comensal) | `GET/POST /registro` | `views/website/registro.ejs` | `registro`, `registrar` |
| 1.4 Registrar mi local | `GET/POST /registro-local` | `views/website/registro-local.ejs` | `registroLocal`, `registrarLocal` |
| 1.5 Recuperar contraseña | `/reset-password` y `/reset-password/:token` | `views/website/reset-password.ejs` | `resetPassword`, `enviarEnlace`, `nuevaPassword`, `guardarPassword` |
| 1.6 Mi cuenta | `GET /comensal/cuenta`, `POST /comensal/cuenta/datos`, `POST /comensal/cuenta/password` | `views/comensal/cuenta.ejs` | `admin/controllers/comensal_controllers.js` |
| Cerrar sesión | `GET /sign-out` | — | `logout` |
| 403 / 404 | — | `views/403.ejs`, `views/404.ejs` | `configs/middlewares.js` |

### 4.1 Validación en dos lados

Todos los formularios de la HU-1 siguen el mismo patrón:

```
Usuario presiona el botón
   │
   ▼
1. JavaScript de la vista (en el navegador)
   función ingresar() / registrar() / registrarLocal() ...
   ├─ hay errores → evento.preventDefault(): NO se envía, se marcan los campos
   └─ todo bien  → se envía el formulario (POST)
   │
   ▼
2. Controlador (en el servidor)
   repite las mismas reglas y las que solo él puede revisar
   ├─ hay errores → vuelve a mostrar la vista con los mensajes y lo que escribió el usuario
   └─ todo bien  → guarda y redirige
```

- **El navegador** valida para que el usuario vea el error al instante. Usa `getElementById`, `if` y las clases de Bootstrap.
- **El servidor** valida porque el navegador no es confiable: cualquiera puede desactivar el JavaScript o enviar el formulario con Postman. Además, solo el servidor puede revisar si la contraseña es correcta o si un correo o RUC ya está registrado.

Los formularios llevan `novalidate` para que el navegador no muestre sus propios avisos. Las reglas que se repiten están en `website/validaciones.js`: `validarPassword`, `validarNombres` y `validarCelular`.

**Cómo se muestran los errores (Bootstrap).** El login usa una alerta que siempre existe y se oculta con `d-none`. Los demás formularios marcan el error **junto al campo**:

```html
<input class="cb-input is-invalid" id="txtCorreo" name="correo">
<div class="invalid-feedback" id="errCorreo">Debe terminar en @aloe.ulima.edu.pe</div>
```

`invalid-feedback` está oculto y Bootstrap solo lo muestra cuando el input de al lado tiene `is-invalid`. Esa clase la pone la función `marcarError()` en el navegador, o el EJS cuando el error viene del servidor.

| Regla | Dónde se usa |
|---|---|
| Correo termina en `@aloe.ulima.edu.pe` o `@ulima.edu.pe` | Login, registro, recuperar contraseña |
| Contraseña: mínimo 8 caracteres, una mayúscula y un número; confirmación igual | Registro, registro de local, recuperar contraseña, Mi cuenta |
| Nombres y apellidos: solo letras (con tildes y ñ) | Registro, Mi cuenta |
| Celular: 9 dígitos que empiezan con 9 (`/^9[0-9]{8}$/`) | Registro, registro de local, Mi cuenta |
| RUC: 11 dígitos que empiezan con 10 o 20 (`/^(10\|20)[0-9]{9}$/`) | Registro de local |
| Correo o RUC ya registrado | Registro, registro de local (**solo servidor**) |

### 4.2 Inicio de sesión (`/login`)

1. Valida que el correo y la contraseña no estén vacíos y que el correo sea de Ulima.
2. **Bloqueo por intentos:** tras 5 intentos fallidos, la sesión queda bloqueada 15 minutos. El mensaje dice cuántos intentos quedan.
3. Si el usuario es un local en estado `pendiente`, responde "Tu local está en revisión".
4. Si todo está bien, crea una sesión nueva (`req.session.regenerate`), guarda `user`, `role` y `versionSesion`, y **redirige según el rol**: administrador → `/admin`, local → `/local`, comensal → `/comensal/locales`.
5. "Recordarme" extiende la sesión a 30 días.

`redirecionarSiLogueado` impide que alguien con sesión vuelva a ver `/login`, `/registro` o `/registro-local`.

### 4.3 Crear cuenta de comensal (`/registro`)

Pide nombres, apellidos, correo institucional, contraseña, confirmación, teléfono y la aceptación de los términos. Si hay errores, el servidor vuelve a mostrar el formulario con lo escrito (nunca devuelve las contraseñas). Si todo está bien, agrega al comensal y redirige a `/login` con el aviso verde "Tu cuenta fue creada" y el correo ya escrito. Esos mensajes viajan con `req.flash()`, que dura **una sola petición**.

### 4.4 Registrar mi local (`/registro-local`)

Pide nombre comercial, RUC, sede, ubicación en el campus, correo de contacto, teléfono, contraseña y la declaración de autorización. El local se guarda con `estado: 'pendiente'`: no puede iniciar sesión hasta que un administrador lo habilite (HU-7). Al terminar se muestra "Solicitud enviada".

El botón "Subir imagen" muestra una **vista previa** del logotipo (`URL.createObjectURL`) y valida el tipo y el peso (hasta 2 MB), pero la imagen todavía **no se envía**. Recibir archivos requiere `multer` y corresponde a la entrega 2.

### 4.5 Recuperar contraseña (`/reset-password`)

Una sola vista con 4 estados, según la variable `paso`:

| Paso | Ruta | Qué pasa |
|---|---|---|
| 1 | `GET /reset-password` | Pide el correo institucional. |
| 2 | `POST /reset-password` | Si la cuenta existe, genera un **token** aleatorio (`crypto.randomBytes`) que vence en 60 minutos. Siempre muestra "Revisa tu correo", exista o no la cuenta, para no revelar qué correos están registrados. El botón "Reenviar enlace" espera 45 s (cuenta regresiva con `setInterval`). |
| 3 | `GET /reset-password/:token` | Formulario de contraseña nueva con indicador **Débil / Media / Segura**. |
| — | `POST /reset-password/:token` | Cambia la contraseña, **borra el token** (un solo uso) y redirige al login. |
| Inválido | — | "El enlace ya no es válido" si el token venció, ya se usó o no existe. |

> El proyecto no envía correos reales. El "correo" se simula imprimiendo el enlace en la terminal del servidor (`[Correo simulado] ...`) y, fuera de producción, en un recuadro **Modo demo** del paso 2.

### 4.6 Mi cuenta (`/comensal/cuenta`)

- **Datos personales:** se pueden editar nombres, apellidos y teléfono. El correo es `readonly` y no tiene `name`, así que no se envía. Al guardar, también se actualiza el nombre de la cabecera (`req.session.user.nombre`).
- **Cambiar contraseña:** pide la actual (solo el servidor sabe si es correcta), la nueva (distinta de la actual) y la confirmación.
- **Cierra las demás sesiones:** cada usuario tiene un número `versionSesion` que se guarda en la sesión al iniciar sesión. Al cambiar la contraseña ese número sube, y `requireAuth` cierra cualquier sesión que tenga el número viejo. La sesión actual se actualiza y sigue abierta.
- Después de guardar, el servidor **redirige** a la misma página en lugar de mostrarla directamente. Así, al recargar con F5, el formulario no se vuelve a enviar.

### 4.7 Usuarios de prueba

Las cuentas iniciales usan `Coffee123`. La cuenta adicional `eduardocuba` usa `coffee123` (en minúsculas):

| Rol | Correo |
|---|---|
| Administrador | `admin@ulima.edu.pe` |
| Administrador | `eduardocuba` (también `eduardocuba@ulima.edu.pe`) |
| Local | `encargado@ulima.edu.pe` |
| Comensal | `fabrizio.salazar@aloe.ulima.edu.pe` |

### 4.8 Pendiente para la entrega 2

En la entrega 1 los datos viven en memoria (`website/usuarios.js`), así que las cuentas nuevas, los cambios y los enlaces de recuperación se pierden al reiniciar el servidor. Para la entrega 2:

- Reemplazar `website/usuarios.js` por un repositorio con la base de datos.
- Guardar las contraseñas **cifradas** (por ejemplo, con `bcrypt`).
- Subir el logotipo del local con `multer`.
- Pantalla del administrador para aprobar los locales pendientes (HU-7).

---

## 5. Despliegue en Vercel

```bash
npm install -g vercel
vercel login
vercel --prod
```

`vercel.json` ejecuta `npm run build` y envía todas las peticiones a `api/index.js`, excepto `/dist/...`, que se sirve como estático.

## 6. Comandos Git útiles

```bash
git checkout -b feature/hu-1     # crear una rama
git branch                       # ver ramas
git checkout <rama>              # cambiar de rama
git add . && git commit -m "..." # guardar cambios
git push -u origin <rama>        # subir la rama
```
