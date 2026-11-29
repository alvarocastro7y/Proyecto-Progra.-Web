// Lecturas mínimas para autenticar las cuentas aprobadas en SQL.
import { QueryTypes } from 'sequelize';
import sequelize from '../configs/database.js';
import { databaseConfigured } from '../admin/repositories/admin_accounts_repository.js';

const BASE = `
  SELECT u.id, u.email, u.password, u.is_blocked, u.session_version, u.display_name,
         lower(p.name) AS profile, v.business_name AS venue_name,
         trim(concat_ws(' ', d.names, d.last_names)) AS diner_name
  FROM users u JOIN profiles p ON p.id = u.profile_id
  LEFT JOIN venues v ON v.user_id = u.id
  LEFT JOIN diners d ON d.user_id = u.id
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

// Registro atómico: una cuenta de comensal siempre tiene su fila en diners.
export async function createDiner({ email, passwordHash, names, lastNames, phone }) {
  return sequelize.transaction(async (transaction) => {
    const profiles = await sequelize.query("SELECT id FROM profiles WHERE lower(name) = 'comensal' LIMIT 1", {
      type: QueryTypes.SELECT, transaction,
    });
    if (!profiles[0]) throw new Error('No existe el perfil comensal en la base de datos.');
    const users = await sequelize.query(`
      INSERT INTO users (email, password, email_verified_at, profile_id)
      VALUES (:email, :passwordHash, CURRENT_TIMESTAMP, :profileId)
      RETURNING id
    `, { replacements: { email, passwordHash, profileId: profiles[0].id }, type: QueryTypes.SELECT, transaction });
    await sequelize.query(`
      INSERT INTO diners (names, last_names, phone, user_id)
      VALUES (:names, :lastNames, :phone, :userId)
    `, { replacements: { names, lastNames, phone, userId: users[0].id }, transaction });
    return users[0].id;
  });
}

// Datos editables del comensal y cambio de contraseña con invalidación de sesiones.
export async function findDinerAccount(userId) {
  const rows = await sequelize.query(`
    SELECT u.id, u.email, u.password, u.session_version,
           d.names, d.last_names, d.phone
    FROM users u JOIN diners d ON d.user_id = u.id
    WHERE u.id = :userId LIMIT 1
  `, { replacements: { userId }, type: QueryTypes.SELECT });
  return rows[0] || null;
}

export async function updateDinerAccount(userId, { names, lastNames, phone }) {
  await sequelize.query(`
    UPDATE diners SET names = :names, last_names = :lastNames,
      phone = :phone, updated = CURRENT_TIMESTAMP WHERE user_id = :userId
  `, { replacements: { userId, names, lastNames, phone } });
}

export async function updateAccountPassword(userId, passwordHash) {
  const rows = await sequelize.query(`
    UPDATE users SET password = :passwordHash, session_version = session_version + 1,
      reset_token = NULL, reset_token_expires = NULL, updated = CURRENT_TIMESTAMP
    WHERE id = :userId RETURNING session_version
  `, { replacements: { userId, passwordHash }, type: QueryTypes.SELECT });
  return Number(rows[0]?.session_version);
}

// El enlace de recuperación usa un token aleatorio; en SQL solo se guarda su hash.
export async function setPasswordReset(email, tokenHash) {
  const rows = await sequelize.query(`
    UPDATE users SET reset_token = :tokenHash,
      reset_token_expires = CURRENT_TIMESTAMP + INTERVAL '60 minutes'
    WHERE lower(email) = :email RETURNING id
  `, { replacements: { email, tokenHash }, type: QueryTypes.SELECT });
  return Boolean(rows[0]);
}

export async function findPasswordReset(tokenHash) {
  const rows = await sequelize.query(`
    SELECT id, email FROM users WHERE reset_token = :tokenHash
      AND reset_token_expires > CURRENT_TIMESTAMP LIMIT 1
  `, { replacements: { tokenHash }, type: QueryTypes.SELECT });
  return rows[0] || null;
}

export async function consumePasswordReset(tokenHash, passwordHash) {
  const rows = await sequelize.query(`
    UPDATE users SET password = :passwordHash, session_version = session_version + 1,
      reset_token = NULL, reset_token_expires = NULL, updated = CURRENT_TIMESTAMP
    WHERE reset_token = :tokenHash AND reset_token_expires > CURRENT_TIMESTAMP
    RETURNING email
  `, { replacements: { tokenHash, passwordHash }, type: QueryTypes.SELECT });
  return rows[0]?.email || null;
}
