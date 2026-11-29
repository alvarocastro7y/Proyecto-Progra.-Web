// Perfil del administrador autenticado. No expone contraseña ni tokens.
import { QueryTypes } from 'sequelize';
import sequelize from '../../configs/database.js';
import { hashPassword, verifyPassword } from '../../website/passwords.js';
import { validarPassword } from '../../website/validaciones.js';

const invalid = (message, status = 400) => Object.assign(new Error(message), { status });

export async function getAdminProfile(sessionUser) {
  const rows = await sequelize.query(`
    SELECT u.id, u.email, u.display_name, u.created AS created_at, u.is_blocked,
           p.name AS role
    FROM users u JOIN profiles p ON p.id = u.profile_id
    WHERE u.id = :id AND lower(p.name) = 'administrador'
  `, { replacements: { id: sessionUser.id }, type: QueryTypes.SELECT });
  const account = rows[0];
  if (!account) throw Object.assign(new Error('Cuenta administradora no encontrada.'), { status: 404 });
  const activity = await sequelize.query(`
    SELECT id, description, created AS created_at, is_demo
    FROM logs WHERE user_id = :id ORDER BY created DESC, id DESC LIMIT 10
  `, { replacements: { id: sessionUser.id }, type: QueryTypes.SELECT });
  return {
    id: account.id, name: account.display_name || account.email,
    email: account.email, role: account.role,
    created_at: account.created_at, is_blocked: account.is_blocked,
    recent_activity: activity,
  };
}

// Cambiar el nombre visible y registrar la acción como actividad real.
export async function updateAdminName(userId, value) {
  const name = typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
  if (name.length < 2 || name.length > 80 || /[\x00-\x1f\x7f<>]/.test(name)) {
    throw invalid('Escribe un nombre de 2 a 80 caracteres.');
  }
  await sequelize.transaction(async transaction => {
    const rows = await sequelize.query(`
      UPDATE users SET display_name = :name, updated = CURRENT_TIMESTAMP
      WHERE id = :userId AND profile_id = (SELECT id FROM profiles WHERE lower(name) = 'administrador')
      RETURNING id
    `, { replacements: { name, userId }, type: QueryTypes.SELECT, transaction });
    if (!rows[0]) throw invalid('Cuenta administradora no encontrada.', 404);
    await sequelize.query(`INSERT INTO logs (user_id, description) VALUES (:userId, 'Nombre del perfil actualizado')`, {
      replacements: { userId }, transaction,
    });
  });
  return name;
}

// Verificar la clave actual, cambiarla y revocar otras sesiones del administrador.
export async function changeAdminPassword(userId, current, next, confirmation) {
  if (typeof current !== 'string' || typeof next !== 'string' || typeof confirmation !== 'string') {
    throw invalid('Completa las contraseñas solicitadas.');
  }
  const errors = {};
  validarPassword(errors, next || '', confirmation || '');
  if (Object.keys(errors).length) throw invalid(Object.values(errors).join(' '));
  if (!current) throw invalid('Ingresa tu contraseña actual.');
  if (current === next) throw invalid('La contraseña nueva debe ser diferente.');
  return sequelize.transaction(async transaction => {
    const rows = await sequelize.query(`
      SELECT u.password FROM users u JOIN profiles p ON p.id = u.profile_id
      WHERE u.id = :userId AND lower(p.name) = 'administrador'
      FOR UPDATE OF u
    `, { replacements: { userId }, type: QueryTypes.SELECT, transaction });
    if (!rows[0]) throw invalid('Cuenta administradora no encontrada.', 404);
    if (!verifyPassword(current, rows[0].password)) throw invalid('La contraseña actual no es correcta.');
    const updated = await sequelize.query(`
      UPDATE users SET password = :passwordHash, session_version = session_version + 1,
        reset_token = NULL, reset_token_expires = NULL, updated = CURRENT_TIMESTAMP
      WHERE id = :userId RETURNING session_version
    `, { replacements: { userId, passwordHash: hashPassword(next) }, type: QueryTypes.SELECT, transaction });
    await sequelize.query(`INSERT INTO logs (user_id, description) VALUES (:userId, 'Contraseña del perfil actualizada')`, {
      replacements: { userId }, transaction,
    });
    return Number(updated[0].session_version);
  });
}
