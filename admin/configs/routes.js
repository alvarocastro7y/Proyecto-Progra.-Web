// admin/configs/routes.js
import { Router } from 'express';
import * as admins from '../controllers/admin_controllers.js';
import * as locals from '../controllers/local_controllers.js';
import * as comensales from '../controllers/comensal_controllers.js';
import { requireAuth, soloLocal, soloRolAdmin, soloRolComensal } from '../../configs/middlewares.js';
import * as cartaApis from '../apis/carta_apis.js';
import * as opcionesApis from '../apis/opciones_apis.js';
import * as venueApis from '../apis/venue_apis.js';
import * as resenasApis from '../apis/resenas_apis.js';

const router = Router();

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
router.post('/comensal/cuenta/datos', requireAuth, soloRolComensal, comensales.guardarDatos);
router.post('/comensal/cuenta/password', requireAuth, soloRolComensal, comensales.cambiarPassword);

// api carta del local
router.get('/api/v1/local/carta', cartaApis.getCartaLocal);
router.put('/api/v1/local/carta/restablecer', cartaApis.restablecerCarta);
router.post('/api/v1/local/productos', cartaApis.uploadFoto, cartaApis.createProducto);
router.put('/api/v1/local/productos/:id', cartaApis.uploadFoto, cartaApis.updateProducto);
router.put('/api/v1/local/productos/:id/retiro', cartaApis.retirarProducto);
router.put('/api/v1/local/productos/:id/disponibilidad', cartaApis.disponibilidadProducto);
router.delete('/api/v1/local/productos/:id', cartaApis.quitarProducto);
router.post('/api/v1/local/categorias', cartaApis.createCategoria);
router.put('/api/v1/local/categorias/:id', cartaApis.updateCategoria);
router.delete('/api/v1/local/categorias/:id', cartaApis.deleteCategoria);

// api opciones y agregados
router.get('/api/v1/local/productos/:id/grupos', opcionesApis.listGrupos);
router.post('/api/v1/local/productos/:id/grupos', opcionesApis.createGrupo);
router.put('/api/v1/local/grupos/:id', opcionesApis.updateGrupo);
router.delete('/api/v1/local/grupos/:id', opcionesApis.deleteGrupo);

// react views
router.get('/admin', soloRolAdmin, admins.home);

// Perfil, horario y estado del local. Las consultas públicas sirven al directorio del comensal.
router.get('/api/v1/venues', venueApis.list);
router.get('/api/v1/venues/:id', venueApis.find);
router.put('/api/v1/local/venues/:id', requireAuth, soloLocal, venueApis.update);
router.put('/api/v1/local/venues/:id/status', requireAuth, soloLocal, venueApis.setStatus);
router.put('/api/v1/local/venues/:id/schedules', requireAuth, soloLocal, venueApis.replaceSchedules);
router.post('/api/v1/local/venues/:id/photos', requireAuth, soloLocal, venueApis.addPhoto);
router.post('/api/v1/local/venues/:id/photos/upload', requireAuth, soloLocal, venueApis.uploadImage, venueApis.uploadPhoto);
router.put('/api/v1/local/venues/:id/logo', requireAuth, soloLocal, venueApis.uploadImage, venueApis.uploadLogo);
router.delete('/api/v1/local/venues/:id/photos/:photoId', requireAuth, soloLocal, venueApis.removePhoto);
router.get('/api/v1/local/venues/:id/reviews', requireAuth, soloLocal, resenasApis.listByVenue);

export default router;
