// website/routes.js
import { Router } from 'express';
import * as api from './apis.js';
import * as controller from './controllers.js';
import { redirecionarSiLogueado } from '../configs/middlewares.js';

const router = Router();

router.get('/', controller.home);
router.get('/login', redirecionarSiLogueado,controller.login);
router.post('/login', controller.ingresar);
router.get('/registro', redirecionarSiLogueado, controller.registro);
router.post('/registro', controller.registrar);
router.get('/registro-local', redirecionarSiLogueado, controller.registroLocal);
router.post('/registro-local', controller.registrarLocal);
router.get('/reset-password', controller.resetPassword);
router.post('/reset-password', controller.enviarEnlace);
router.get('/reset-password/:token', controller.nuevaPassword);
router.post('/reset-password/:token', controller.guardarPassword);

// Cartas en modo lectura (visitante). Mantener sincronizado con src/routes/webRoutes.js
router.get([
  '/locales',
  '/locales/:idLocal',
  '/locales/:idLocal/productos/:idProducto'
], controller.localesPublicos);
router.get('/sign-out', controller.logout);
router.get('/api/v1/sessions', api.sessionInfo);

export default router;
