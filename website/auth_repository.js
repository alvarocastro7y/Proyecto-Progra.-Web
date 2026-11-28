// Lecturas mínimas para autenticar las cuentas aprobadas en SQL.
import { QueryTypes } from 'sequelize';
import sequelize from '../configs/database.js';
import { databaseConfigured } from '../admin/repositories/admin_accounts_repository.js';

const BASE = `
  SELECT u.id, u.email, u.password, u.is_blocked, u.session_version,
         lower(p.name) AS profile, v.business_name AS venue_name
  FROM users u JOIN profiles p ON p.id = u.profile_id
  LEFT JOIN venues v ON v.user_id = u.id
`;

export async function findLoginUser(email) {
  if (!databaseConfigured()) return null;
  try {
    const rows = await sequelize.query(BASE + ' WHERE lower(u.email) = :email LIMIT 1', {
      replacements: { email: email.toLowerCase() }, type: QueryTypes.SELECT,
    });
    return rows[0] || null;
  } catch (error) {
    if ((error?.parent?.code || error?.original?.code) !== '42703') throw error;
    // Compatibilidad con la base anterior a HU-7: aún no tiene session_version.
    const rows = await sequelize.query(BASE.replace('u.session_version,', '0 AS session_version,') + ' WHERE lower(u.email) = :email LIMIT 1', {
      replacements: { email: email.toLowerCase() }, type: QueryTypes.SELECT,
    });
    return rows[0] || null;
  }
}

export async function findSessionUser(id) {
  if (!databaseConfigured()) return null;
  const rows = await sequelize.query(BASE + ' WHERE u.id = :id LIMIT 1', {
    replacements: { id }, type: QueryTypes.SELECT,
  });
  return rows[0] || null;
}
