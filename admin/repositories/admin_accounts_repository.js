// Consultas de cuentas para HU-7. Ninguna consulta devuelve contraseñas o tokens.
import { QueryTypes } from 'sequelize';
import sequelize from '../../configs/database.js';

export const databaseConfigured = () => Boolean(process.env.DB_HOST && process.env.DB_USER);

const BASE_ACCOUNTS = `
  SELECT u.id, u.email, u.is_blocked, u.email_verified_at, u.created AS created_at,
         CASE lower(p.name) WHEN 'comensal' THEN 'diner' WHEN 'local' THEN 'venue' ELSE 'admin' END AS type,
         COALESCE(v.business_name, NULLIF(TRIM(CONCAT(d.names, ' ', d.last_names)), ''), u.email) AS name,
         COALESCE(v.phone, d.phone) AS phone, v.business_name AS venue_name,
         v.ruc, v.campus_location, v.description, v.id AS venue_id,
         cs.name AS campus_site
  FROM users u
  JOIN profiles p ON p.id = u.profile_id
  LEFT JOIN diners d ON d.user_id = u.id
  LEFT JOIN venues v ON v.user_id = u.id
  LEFT JOIN campus_sites cs ON cs.id = v.campus_site_id
`;

// Carga las cuentas para combinar los registros persistidos con los registros
// temporales de HU-1. El filtrado y la paginación se hacen tras esa combinación.
export async function listDbAccounts() {
  if (!databaseConfigured()) return [];
  return sequelize.query(BASE_ACCOUNTS + " WHERE lower(p.name) IN ('comensal', 'local') ORDER BY u.id", {
    type: QueryTypes.SELECT,
  });
}

export async function findDbAccount(id) {
  if (!databaseConfigured()) return null;
  const rows = await sequelize.query(BASE_ACCOUNTS + ' WHERE u.id = :id', {
    replacements: { id }, type: QueryTypes.SELECT,
  });
  return rows[0] || null;
}

export async function listDbBlocks(id) {
  if (!databaseConfigured()) return [];
  return sequelize.query(`
    SELECT id, admin_id, reason, is_active, created, lifted_at, lift_reason
    FROM user_blocks WHERE user_id = :id ORDER BY created DESC, id DESC
  `, { replacements: { id }, type: QueryTypes.SELECT });
}

// Bloqueo y bitácora se guardan juntos. La fila del usuario se bloquea para
// evitar dos acciones simultáneas que dejen el historial desalineado.
export async function setDbBlocked(id, adminId, blocked, reason) {
  return sequelize.transaction(async transaction => {
    const rows = await sequelize.query(`
      SELECT u.id, u.email, u.is_blocked, lower(p.name) AS profile
      FROM users u JOIN profiles p ON p.id = u.profile_id
      WHERE u.id = :id FOR UPDATE OF u
    `, { replacements: { id }, type: QueryTypes.SELECT, transaction });
    const account = rows[0];
    if (!account) return null;
    if (!['comensal', 'local'].includes(account.profile)) {
      const error = new Error('No se puede bloquear una cuenta administradora.');
      error.status = 403;
      throw error;
    }
    if (account.is_blocked === blocked) return account;

    await sequelize.query('UPDATE users SET is_blocked = :blocked, session_version = session_version + 1, updated = NOW() WHERE id = :id', {
      replacements: { id, blocked }, transaction,
    });
    if (blocked) {
      await sequelize.query(`
        INSERT INTO user_blocks (user_id, admin_id, reason, is_active)
        VALUES (:id, :adminId, :reason, TRUE)
      `, { replacements: { id, adminId, reason }, transaction });
    } else {
      await sequelize.query(`
        UPDATE user_blocks SET is_active = FALSE, lifted_at = NOW(), lift_reason = :reason
        WHERE user_id = :id AND is_active = TRUE
      `, { replacements: { id, reason }, transaction });
    }
    // La acción y su bitácora se confirman juntas; un intento sin cambio no crea log.
    await sequelize.query(`
      INSERT INTO logs (user_id, description)
      VALUES (:adminId, :description)
    `, {
      replacements: { adminId, description: `Usuario ${account.email} ${blocked ? 'bloqueado' : 'desbloqueado'}` },
      transaction,
    });
    return { ...account, is_blocked: blocked };
  });
}

export async function isDbEmailBlocked(email) {
  if (!databaseConfigured()) return false;
  const rows = await sequelize.query(`
    SELECT is_blocked FROM users WHERE lower(email) = :email LIMIT 1
  `, { replacements: { email: email.toLowerCase() }, type: QueryTypes.SELECT });
  return rows[0]?.is_blocked === true;
}
