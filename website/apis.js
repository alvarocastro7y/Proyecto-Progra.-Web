// website/apis.js
import { findSessionUser } from './auth_repository.js';
import { buscarUsuarioPorId } from './usuarios.js';

export const sessionInfo = async (req, res) => {
  res.set('Cache-Control', 'no-store');
  // No hay sesión o no está autenticado
  if (!req.session || !req.session.user) {
    return res.status(403).json({
      success: false,
      message: 'No active session',
      data: null,
      error: 'SESSION_NOT_FOUND'
    });
  }

  // La página abierta consulta este estado para avisar de un bloqueo reciente.
  try {
    const user = req.session.user.source === 'database'
      ? await findSessionUser(req.session.user.id)
      : buscarUsuarioPorId(req.session.user.id);
    if (user?.is_blocked || user?.bloqueado || user?.estado === 'bloqueado') {
      return res.status(403).json({ success: false, message: 'Tu cuenta ha sido bloqueada.', data: null, error: 'ACCOUNT_BLOCKED' });
    }
    const version = user?.session_version ?? user?.versionSesion ?? 0;
    if (!user || Number(version) !== Number(req.session.versionSesion || 0)) {
      return res.status(403).json({ success: false, message: 'Tu sesión ha terminado.', data: null, error: 'SESSION_EXPIRED' });
    }
    return res.json({ success: true, message: 'Active session', data: { user: req.session.user } });
  } catch (error) {
    console.error('[session] No se pudo verificar la cuenta:', error);
    return res.status(503).json({ success: false, message: 'No se pudo verificar tu sesión.', data: null, error: 'SESSION_CHECK_FAILED' });
  }
}
