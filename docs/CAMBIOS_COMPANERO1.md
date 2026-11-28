# Cambios del Compañero 1 (Local) — sin tocar la base de datos

No se modificó ninguna migración ni `db/`. El Admin no se implementó (indicación del profesor).

## Archivos modificados
| Archivo | Cambio |
|---|---|
| `configs/middlewares.js` | Import de `Venue` y nuevo `soloDuenoLocal` (al final). |
| `admin/configs/routes.js` | Cabecera `Cache-Control: no-store` en `/api/v1`; import de `soloDuenoLocal`; nuevas rutas `GET /api/v1/local/venues/me` y `GET /api/v1/local/venues/:id`; las rutas `/api/v1/local/venues/:id/*` ahora exigen ser dueño. |
| `admin/repositories/venue_repositories.js` | Nuevas: `findByUser`, `findStatusByName`, `findPhoto`. |
| `admin/services/venue_services.js` | Vista pública sin `ruc`/`user_id`; `findPublic`, `findOwn`, `findByUser`; estados leídos de `venue_statuses`; teléfono `^9\d{8}$`; borrado de archivos al quitar foto o cambiar logo; rechazo de rutas con `..`. |
| `admin/apis/venue_apis.js` | `findOwn`, `mine`; `req.body ?? {}` para evitar 500 con cuerpo vacío. |
| `src/data/venueApi.js` | `obtenerMiLocalApi`, `obtenerLocalPublicoApi`; `obtenerLocalApi` ahora usa la ruta del dueño. |
| `src/data/estadoLocal.js` | Sin ids fijos 1–4; el local activo viene de `/me` (`cargarLocalActivo`, `useSesionLocal`). Se eliminó `cambiarLocalActivo` y la clave `campuspide.localActivo`. |
| `src/layouts/LocalLayout.jsx` | Carga el local de la sesión antes de mostrar el panel (con botón Reintentar). |
| `src/widgets/MenusTopbar.jsx` | `SelectorLocal` solo muestra el nombre de su local (se quitó la lista de 4 locales de ejemplo). |
| `src/data/catalogo.js` | El catálogo del comensal se refresca al volver a la pestaña, cuando el panel del local avisa y cada 30 s. |
| `src/data/cartaApi.js` | Import de `avisoCambios` (para avisar al comensal cuando el local escribe). |
| `src/pages/local/EditarPerfil.jsx` | Teléfono `^9\d{8}$`; aviso y recarga si el guardado falla a medias. |

## Archivos nuevos
- `src/data/avisoCambios.js`: avisa a otras pestañas cuando el local guarda cambios (carta, perfil, horario, estado).
- `docs/CAMBIOS_COMPANERO1.md` (este archivo)

## Archivos eliminados
- Ninguno.

## Para el Compañero 3
`GET /api/v1/venues` y `GET /api/v1/venues/:id` ya no devuelven `ruc` ni `user_id`. Si necesitan el RUC en el comensal, avísenme.
