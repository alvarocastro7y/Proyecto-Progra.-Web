-- migrate:up
-- Nombre visible del administrador y origen de la actividad cargada como ejemplo.
ALTER TABLE users ADD COLUMN display_name VARCHAR(80);
ALTER TABLE logs ADD COLUMN is_demo BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE users SET display_name = 'Administración' WHERE id = 1 AND email = 'admin@ulima.edu.pe';
UPDATE users SET display_name = 'Eduardo Cuba' WHERE id = 4 AND email = 'eduardocuba@ulima.edu.pe';
UPDATE logs SET is_demo = TRUE WHERE id BETWEEN 1 AND 12;

-- migrate:down
ALTER TABLE logs DROP COLUMN is_demo;
ALTER TABLE users DROP COLUMN display_name;
