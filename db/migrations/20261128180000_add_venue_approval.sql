-- migrate:up
-- HU-7: las solicitudes se guardan antes de crear la cuenta o publicar el local.
CREATE TABLE venue_applications (
    id SERIAL PRIMARY KEY,
    business_name VARCHAR(60) NOT NULL,
    ruc VARCHAR(11) NOT NULL,
    campus_site VARCHAR(40) NOT NULL,
    campus_location VARCHAR(100) NOT NULL,
    email VARCHAR(45) NOT NULL,
    phone VARCHAR(15),
    password_hash VARCHAR(100) NOT NULL,
    status VARCHAR(10) NOT NULL DEFAULT 'pending'
      CHECK (status IN ('pending', 'approved', 'rejected')),
    decision_reason VARCHAR(200),
    reviewed_by INT REFERENCES users(id) ON DELETE SET NULL,
    user_id INT REFERENCES users(id) ON DELETE SET NULL,
    venue_id INT REFERENCES venues(id) ON DELETE SET NULL,
    created TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    decided_at TIMESTAMP WITHOUT TIME ZONE
);

CREATE UNIQUE INDEX venue_applications_pending_email
    ON venue_applications (lower(email)) WHERE status = 'pending';
CREATE UNIQUE INDEX venue_applications_pending_ruc
    ON venue_applications (ruc) WHERE status = 'pending';

-- Las sesiones de cuentas SQL se invalidan al bloquearlas o cambiar acceso.
ALTER TABLE users ADD COLUMN session_version INT NOT NULL DEFAULT 0;
ALTER TABLE user_blocks ADD COLUMN lift_reason VARCHAR(200);

-- migrate:down
ALTER TABLE user_blocks DROP COLUMN IF EXISTS lift_reason;
ALTER TABLE users DROP COLUMN IF EXISTS session_version;
DROP TABLE IF EXISTS venue_applications;
