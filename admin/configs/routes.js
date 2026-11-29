// admin/configs/routes.js
import { Router } from 'express';
import * as admins from '../controllers/admin_controllers.js';
import * as locals from '../controllers/local_controllers.js';
import * as comensales from '../controllers/comensal_controllers.js';
import { requireAuth, soloLocal, soloRolAdmin, soloRolComensal, soloDuenoLocal } from '../../configs/middlewares.js';
import * as cartaApis from '../apis/carta_apis.js';
import * as opcionesApis from '../apis/opciones_apis.js';
import * as venueApis from '../apis/venue_apis.js';
import * as resenasApis from '../apis/resenas_apis.js';
import * as orderApis from '../apis/order_apis.js';
import * as localOrderApis from '../apis/local_order_apis.js';
import * as reviewApis from '../apis/review_apis.js';
import { autorizarLocalDelFormulario, autorizarProducto, autorizarCategoria, autorizarGrupo } from './carta_permissions.js';

const router = Router();

// Los datos de la API cambian seguido (carta, estado del local): que el navegador no los guarde en caché.
router.use('/api/v1', (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

// Todas las URL del panel cargan la entrada React local.jsx.
router.get([
  "/local",
  "/local/perfil",   
  "/local/perfil/editar",
  "/local/bandeja",
  "/local/bandeja/:codigo",
  "/local/entrega",
  "/local/resumen",
  "/local/carta",
  "/local/carta/nuevo",
  "/local/carta/:id/editar",
  "/local/opciones",
  "/local/agotados",
  "/local/horario",
  "/local/resenas"
], requireAuth, soloLocal, locals.perfilLocal);

// Panel del comensal: todas las URL cargan la entrada React comensal.jsx.
// Mantener sincronizado con src/routes/comensalRoutes.js
router.get('/comensal', requireAuth, soloRolComensal, (req, res) => res.redirect('/comensal/locales'));
router.get([
  "/comensal/locales",
  "/comensal/locales/:idLocal",
  "/comensal/locales/:idLocal/productos/:idProducto",
  "/comensal/carrito",
  "/comensal/confirmar",
  "/comensal/pedidos",
  "/comensal/pedidos/historial",
  "/comensal/pedidos/:codigo",
  "/comensal/pedidos/:codigo/calificar",
  "/comensal/calificaciones"
], requireAuth, soloRolComensal, comensales.panelComensal);

// Mi cuenta (EJS con formularios, no React)
router.get('/comensal/cuenta', requireAuth, soloRolComensal, comensales.cuenta);
router.post('/api/v1/comensal/orders', requireAuth, soloRolComensal, orderApis.create);
router.get('/api/v1/comensal/orders', requireAuth, soloRolComensal, orderApis.list);
router.get('/api/v1/comensal/orders/:code', requireAuth, soloRolComensal, orderApis.detail);
router.post('/api/v1/comensal/orders/:code/cancel', requireAuth, soloRolComensal, orderApis.cancel);
router.get('/api/v1/comensal/reviews', requireAuth, soloRolComensal, reviewApis.list);
router.get('/api/v1/comensal/orders/:code/review', requireAuth, soloRolComensal, reviewApis.byOrder);
router.post('/api/v1/comensal/orders/:code/review', requireAuth, soloRolComensal, reviewApis.create);
router.get('/api/v1/local/orders', requireAuth, soloLocal, localOrderApis.list);
router.patch('/api/v1/local/orders/:code/status', requireAuth, soloLocal, localOrderApis.changeStatus);
router.post('/comensal/cuenta/datos', requireAuth, soloRolComensal, comensales.guardarDatos);
router.post('/comensal/cuenta/password', requireAuth, soloRolComensal, comensales.cambiarPassword);

// Lectura pública de la carta; las escrituras exigen encargado del local dueño.
router.get('/api/v1/local/carta', cartaApis.getCartaLocal);
router.put('/api/v1/local/carta/restablecer', requireAuth, soloLocal, autorizarLocalDelFormulario, cartaApis.restablecerCarta);
router.post('/api/v1/local/productos', requireAuth, soloLocal, cartaApis.uploadFoto, autorizarLocalDelFormulario, cartaApis.createProducto);
router.put('/api/v1/local/productos/:id', requireAuth, soloLocal, autorizarProducto, cartaApis.uploadFoto, cartaApis.updateProducto);
router.put('/api/v1/local/productos/:id/retiro', requireAuth, soloLocal, autorizarProducto, cartaApis.retirarProducto);
router.put('/api/v1/local/productos/:id/disponibilidad', requireAuth, soloLocal, autorizarProducto, cartaApis.disponibilidadProducto);
router.delete('/api/v1/local/productos/:id', requireAuth, soloLocal, autorizarProducto, cartaApis.quitarProducto);
router.post('/api/v1/local/categorias', requireAuth, soloLocal, autorizarLocalDelFormulario, cartaApis.createCategoria);
router.put('/api/v1/local/categorias/:id', requireAuth, soloLocal, autorizarCategoria, cartaApis.updateCategoria);
router.delete('/api/v1/local/categorias/:id', requireAuth, soloLocal, autorizarCategoria, cartaApis.deleteCategoria);

// api opciones y agregados
router.get('/api/v1/local/productos/:id/grupos', opcionesApis.listGrupos);
router.post('/api/v1/local/productos/:id/grupos', requireAuth, soloLocal, autorizarProducto, opcionesApis.createGrupo);
router.put('/api/v1/local/grupos/:id', requireAuth, soloLocal, autorizarGrupo, opcionesApis.updateGrupo);
router.delete('/api/v1/local/grupos/:id', requireAuth, soloLocal, autorizarGrupo, opcionesApis.deleteGrupo);

// react views
router.get('/admin', soloRolAdmin, admins.home);

// Perfil, horario y estado del local. Las consultas públicas sirven al directorio del comensal.
router.get('/api/v1/venues', venueApis.list);
router.get('/api/v1/venues/:id', venueApis.find);
router.get('/api/v1/local/venues', requireAuth, soloLocal, venueApis.myVenues);
router.get('/api/v1/local/venues/me', requireAuth, soloLocal, venueApis.mine);
router.get('/api/v1/local/venues/:id', requireAuth, soloLocal, soloDuenoLocal, venueApis.findOwn);
router.put('/api/v1/local/venues/:id', requireAuth, soloLocal, soloDuenoLocal, venueApis.update);
router.put('/api/v1/local/venues/:id/status', requireAuth, soloLocal, soloDuenoLocal, venueApis.setStatus);
router.put('/api/v1/local/venues/:id/schedules', requireAuth, soloLocal, soloDuenoLocal, venueApis.replaceSchedules);
router.post('/api/v1/local/venues/:id/photos', requireAuth, soloLocal, soloDuenoLocal, venueApis.addPhoto);
router.post('/api/v1/local/venues/:id/photos/upload', requireAuth, soloLocal, soloDuenoLocal, venueApis.uploadImage, venueApis.uploadPhoto);
router.put('/api/v1/local/venues/:id/logo', requireAuth, soloLocal, soloDuenoLocal, venueApis.uploadImage, venueApis.uploadLogo);
router.delete('/api/v1/local/venues/:id/photos/:photoId', requireAuth, soloLocal, soloDuenoLocal, venueApis.removePhoto);
router.get('/api/v1/local/venues/:id/reviews', requireAuth, soloLocal, soloDuenoLocal, resenasApis.listByVenue);

export default router;
