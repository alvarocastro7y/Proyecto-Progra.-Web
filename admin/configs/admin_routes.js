// API de HU-7. Separada de las rutas de perfil/carta para mantener sus contratos.
import { Router } from 'express';
import { buscarUsuarioPorId } from '../../website/usuarios.js';
import { isDbEmailBlocked } from '../repositories/admin_accounts_repository.js';
import * as api from '../apis/admin_apis.js';

const router = Router();

// Solo una sesión vigente de administrador puede consultar o modificar cuentas.
router.use(async (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  const sesion = req.session;
  const usuario = sesion?.user?.id ? buscarUsuarioPorId(sesion.user.id) : null;
  if (!usuario || usuario.rol !== 'administrador' || sesion.role !== 'administrador' ||
      (usuario.versionSesion || 0) !== (sesion.versionSesion || 0) ||
      usuario.estado === 'bloqueado' || usuario.bloqueado) {
    return res.status(403).json({ success: false, message: 'Acceso no autorizado.', data: null, error: 'Acceso no autorizado.' });
  }
  try {
    if (await isDbEmailBlocked(usuario.correo)) {
      return res.status(403).json({ success: false, message: 'Cuenta bloqueada.', data: null, error: 'Cuenta bloqueada.' });
    }
    return next();
  } catch (error) {
    console.error('[admin auth]', error);
    return res.status(503).json({ success: false, message: 'No se pudo verificar la cuenta administradora.', data: null, error: 'Servicio no disponible.' });
  }
});

router.get('/metrics', api.metrics);
router.get('/accounts', api.accounts);
router.get('/accounts/:id', api.account);
router.patch('/accounts/:id/block', api.block);
router.get('/requests', api.requests);
router.patch('/requests/:id', api.decide);

export default router;
