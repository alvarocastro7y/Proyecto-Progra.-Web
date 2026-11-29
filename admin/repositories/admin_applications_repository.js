// Persistencia de solicitudes HU-7. El local no se publica hasta aprobarlo.
import { QueryTypes } from 'sequelize';
import sequelize from '../../configs/database.js';

const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
const query = (sql, replacements = {}, transaction) => sequelize.query(sql, {
  replacements, type: QueryTypes.SELECT, transaction,
});

const PUBLIC_FIELDS = `
  id, business_name, ruc, campus_site, campus_location, email, phone,
  status, decision_reason, reviewed_by, user_id, venue_id, created, decided_at
`;

export async function listApplications() {
  return query('SELECT ' + PUBLIC_FIELDS + ' FROM venue_applications ORDER BY created DESC, id DESC');
}

export async function findApplication(id) {
  const rows = await query('SELECT ' + PUBLIC_FIELDS + ' FROM venue_applications WHERE id = :id', { id });
  return rows[0] || null;
}

// Verifica duplicados en cuentas y locales ya aceptados antes de crear la solicitud.
export async function conflicts(email, ruc) {
  const rows = await query(`
    SELECT EXISTS(SELECT 1 FROM users WHERE lower(email) = :email) AS email_used,
           EXISTS(SELECT 1 FROM venues WHERE ruc = :ruc) AS ruc_used,
           EXISTS(SELECT 1 FROM venue_applications WHERE status = 'pending' AND lower(email) = :email) AS email_pending,
           EXISTS(SELECT 1 FROM venue_applications WHERE status = 'pending' AND ruc = :ruc) AS ruc_pending
  `, { email, ruc });
  return rows[0];
}

export async function createApplication(values) {
  const rows = await query(`
    INSERT INTO venue_applications
      (business_name, ruc, campus_site, campus_location, email, phone, password_hash)
    VALUES (:businessName, :ruc, :campusSite, :campusLocation, :email, :phone, :passwordHash)
    RETURNING ${PUBLIC_FIELDS}
  `, values);
  return rows[0];
}

// La aprobación crea cuenta y local en una sola transacción. Un fallo deja la
// solicitud pendiente y evita una cuenta sin local o un local sin encargado.
export async function decideApplication(id, approved, reason, adminId) {
  return sequelize.transaction(async transaction => {
    const rows = await query('SELECT * FROM venue_applications WHERE id = :id FOR UPDATE', { id }, transaction);
    const application = rows[0];
    if (!application) fail(404, 'Solicitud no encontrada.');
    if (application.status !== 'pending') fail(409, 'La solicitud ya fue resuelta.');

    if (!approved) {
      const rejected = await query(`
        UPDATE venue_applications
        SET status = 'rejected', decision_reason = :reason, reviewed_by = :adminId, decided_at = NOW()
        WHERE id = :id RETURNING ${PUBLIC_FIELDS}
      `, { id, reason, adminId }, transaction);
      await query(`
        INSERT INTO logs (user_id, description)
        VALUES (:adminId, :description)
      `, { adminId, description: `Solicitud de local ${application.business_name} rechazada` }, transaction);
      return rejected[0];
    }

    const duplicates = await query(`
      SELECT EXISTS(SELECT 1 FROM users WHERE lower(email) = lower(:email)) AS email_used,
             EXISTS(SELECT 1 FROM venues WHERE ruc = :ruc) AS ruc_used
    `, { email: application.email, ruc: application.ruc }, transaction);
    if (duplicates[0].email_used || duplicates[0].ruc_used)
      fail(409, 'Ya existe una cuenta o local con el correo o RUC de esta solicitud.');

    const profiles = await query("SELECT id FROM profiles WHERE lower(name) = 'local' LIMIT 1", {}, transaction);
    const sites = await query('SELECT id FROM campus_sites ORDER BY id LIMIT 1', {}, transaction);
    const statuses = await query("SELECT id FROM venue_statuses WHERE lower(name) = 'cerrado' LIMIT 1", {}, transaction);
    if (!profiles[0] || !sites[0] || !statuses[0])
      fail(500, 'Faltan datos base de perfiles, sede o estados del local.');

    const users = await query(`
      INSERT INTO users (email, password, email_verified_at, is_blocked, profile_id)
      VALUES (:email, :passwordHash, NOW(), FALSE, :profileId) RETURNING id
    `, {
      email: application.email, passwordHash: application.password_hash, profileId: profiles[0].id,
    }, transaction);
    const userId = users[0].id;
    const venues = await query(`
      INSERT INTO venues
        (business_name, ruc, email, phone, campus_location, pickup_slot_minutes,
         campus_site_id, venue_status_id, user_id)
      VALUES (:businessName, :ruc, :email, :phone, :campusLocation, 15,
              :campusSiteId, :statusId, :userId) RETURNING id
    `, {
      businessName: application.business_name, ruc: application.ruc,
      email: application.email, phone: application.phone,
      campusLocation: application.campus_location,
      campusSiteId: sites[0].id, statusId: statuses[0].id, userId,
    }, transaction);
    const venueId = venues[0].id;
    const approvedRows = await query(`
      UPDATE venue_applications
      SET status = 'approved', reviewed_by = :adminId, decided_at = NOW(),
          user_id = :userId, venue_id = :venueId
      WHERE id = :id RETURNING ${PUBLIC_FIELDS}
    `, { id, adminId, userId, venueId }, transaction);
    await query(`
      INSERT INTO logs (user_id, description)
      VALUES (:adminId, :description)
    `, { adminId, description: `Solicitud de local ${application.business_name} aprobada` }, transaction);
    return approvedRows[0];
  });
}
