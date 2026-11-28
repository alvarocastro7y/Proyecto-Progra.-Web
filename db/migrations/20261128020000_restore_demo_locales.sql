-- migrate:up
-- Recupera los perfiles y la carta de demostración anteriores a la conexión con BD.
-- Fuente: src/data/perfilLocal.js, productosCarta.js, categoriasCarta.js y horarioLocal.js.
-- Solo toca filas que aún conservan la identidad/nombre del seed original. RUC,
-- dueño, pedidos, productos históricos y sus relaciones permanecen intactos.

-- Un encargado puede administrar varios locales sin sustituir al dueño original.
CREATE TABLE IF NOT EXISTS venue_manager_assignments (
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    venue_id INT NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, venue_id)
);
CREATE INDEX IF NOT EXISTS venue_manager_assignments_venue_idx
    ON venue_manager_assignments (venue_id);

INSERT INTO venue_manager_assignments (user_id, venue_id)
SELECT u.id, v.id
FROM users u
JOIN venues v ON (v.id, v.ruc, v.user_id) IN (
    (1, '20601234561', 2), (2, '20601234572', 5),
    (3, '20601234583', 6), (4, '20601234594', 7)
)
WHERE u.id = 2 AND u.email = 'encargado@ulima.edu.pe'
ON CONFLICT (user_id, venue_id) DO NOTHING;

-- Identifica las filas realmente transformadas para que el rollback no revierta
-- un nombre o un horario que ya era personalizado antes de esta migración.
CREATE TABLE migration_demo_restore_changes (
    entity VARCHAR(20) NOT NULL CHECK (entity IN ('venue', 'site', 'schedule', 'category_name')),
    row_id INT NOT NULL,
    PRIMARY KEY (entity, row_id)
);

INSERT INTO migration_demo_restore_changes (entity, row_id)
SELECT 'venue', v.id FROM venues v
WHERE (v.id, v.ruc, v.user_id, v.business_name) IN (
    (1, '20601234561', 2, 'Coffee Break'),
    (2, '20601234572', 5, 'Sabor Criollo'),
    (3, '20601234583', 6, 'Dulce Antojo'),
    (4, '20601234594', 7, 'Fresh Bar')
);

-- Perfil: cambia cada campo solo si todavía contiene el valor sembrado.
UPDATE venues SET
    business_name = 'Cafetería Central',
    campus_location = CASE WHEN campus_location = 'Edificio Q, primer piso, frente a la biblioteca'
        THEN 'Pabellón A, primer piso' ELSE campus_location END,
    description = CASE WHEN description = 'Cafetería universitaria con café de especialidad, sándwiches, empanadas caseras, postres y menú del día.'
        THEN 'Desayunos, menú del día y café pasado. Atendemos pedidos anticipados desde las 07:00 con recojo en el mostrador principal del pabellón A.' ELSE description END,
    email = CASE WHEN email = 'coffeebreak@ulima.edu.pe'
        THEN 'cafeteriacentral@ulima.edu.pe' ELSE email END,
    phone = CASE WHEN phone = '987000111' THEN '945 112 330' ELSE phone END,
    pickup_slot_minutes = CASE WHEN pickup_slot_minutes = 15 THEN 12 ELSE pickup_slot_minutes END,
    logo_url = CASE WHEN logo_url = '/assets/img/CoffeeBreak.png' THEN NULL ELSE logo_url END
WHERE id = 1 AND ruc = '20601234561' AND user_id = 2 AND business_name = 'Coffee Break';

UPDATE venues SET
    business_name = 'Sanguchería pabellón E',
    campus_location = CASE WHEN campus_location = 'Pabellón A, segundo piso'
        THEN 'Pabellón E' ELSE campus_location END,
    description = CASE WHEN description = 'Comida criolla casera para el almuerzo: arroz con pollo, lomo saltado y ají de gallina.'
        THEN 'Información del local pendiente de completar.' ELSE description END,
    pickup_slot_minutes = CASE WHEN pickup_slot_minutes = 15 THEN 10 ELSE pickup_slot_minutes END
WHERE id = 2 AND ruc = '20601234572' AND user_id = 5 AND business_name = 'Sabor Criollo';

UPDATE venues SET
    business_name = 'Café de Biblioteca',
    campus_location = CASE WHEN campus_location = 'Edificio Q, segundo piso'
        THEN 'Biblioteca, piso 1' ELSE campus_location END,
    description = CASE WHEN description = 'Pastelería y postres artesanales: tortas, cheesecakes y galletas.'
        THEN 'Información del local pendiente de completar.' ELSE description END,
    pickup_slot_minutes = CASE WHEN pickup_slot_minutes = 20 THEN 6 ELSE pickup_slot_minutes END
WHERE id = 3 AND ruc = '20601234583' AND user_id = 6 AND business_name = 'Dulce Antojo';

UPDATE venues SET
    business_name = 'Juguería La Fuente',
    campus_location = CASE WHEN campus_location = 'Pabellón B, patio central'
        THEN 'Patio central' ELSE campus_location END,
    description = CASE WHEN description = 'Jugos naturales, batidos y bebidas frías.'
        THEN 'Información del local pendiente de completar.' ELSE description END,
    pickup_slot_minutes = CASE WHEN pickup_slot_minutes = 10 THEN 8 ELSE pickup_slot_minutes END
WHERE id = 4 AND ruc = '20601234594' AND user_id = 7 AND business_name = 'Fresh Bar';

-- La sede y el horario de Central son los únicos definidos en los datos demo.
INSERT INTO migration_demo_restore_changes (entity, row_id)
SELECT 'site', id FROM campus_sites
WHERE id = 1 AND name = 'Campus Universidad de Lima';

UPDATE campus_sites SET name = 'Sede Monterrico'
WHERE id = 1 AND name = 'Campus Universidad de Lima';

INSERT INTO migration_demo_restore_changes (entity, row_id)
SELECT 'schedule', s.id
FROM venue_schedules s JOIN venues v ON v.id = s.venue_id
WHERE v.id = 1 AND v.ruc = '20601234561' AND v.user_id = 2
  AND v.business_name = 'Cafetería Central'
  AND s.weekday BETWEEN 1 AND 5 AND s.opens_at = TIME '07:30'
  AND s.closes_at = TIME '19:00' AND s.is_closed = FALSE;

UPDATE venue_schedules s SET opens_at = TIME '07:00'
FROM venues v
WHERE s.venue_id = v.id AND v.id = 1 AND v.ruc = '20601234561'
  AND v.user_id = 2 AND v.business_name = 'Cafetería Central'
  AND s.weekday BETWEEN 1 AND 5 AND s.opens_at = TIME '07:30'
  AND s.closes_at = TIME '19:00' AND s.is_closed = FALSE;

-- Renombra solo categorías del seed que tienen equivalente en la carta demo.
INSERT INTO migration_demo_restore_changes (entity, row_id)
SELECT 'category_name', c.id
FROM categories c
JOIN (VALUES
    (1, 1, 'Café y bebidas calientes'),
    (2, 1, 'Bebidas frías'),
    (4, 1, 'Empanadas'),
    (6, 1, 'Menús y platos'),
    (10, 4, 'Jugos y batidos')
) AS original(id, venue_id, name) ON c.id = original.id
JOIN venues v ON v.id = original.venue_id
WHERE c.venue_id = original.venue_id AND c.name = original.name
  AND ((v.id = 1 AND v.ruc = '20601234561' AND v.user_id = 2 AND v.business_name = 'Cafetería Central')
    OR (v.id = 4 AND v.ruc = '20601234594' AND v.user_id = 7 AND v.business_name = 'Juguería La Fuente'));

UPDATE categories c SET name = cambios.nuevo
FROM (VALUES
    (1, 1, 'Café y bebidas calientes', 'Café'),
    (2, 1, 'Bebidas frías', 'Jugos y bebidas'),
    (4, 1, 'Empanadas', 'Snacks'),
    (6, 1, 'Menús y platos', 'Menú del día'),
    (10, 4, 'Jugos y batidos', 'Jugos y bebidas')
) AS cambios(id, venue_id, anterior, nuevo)
JOIN venues v ON v.id = cambios.venue_id
WHERE c.id = cambios.id AND c.venue_id = cambios.venue_id
  AND c.name = cambios.anterior
  AND NOT EXISTS (SELECT 1 FROM categories otra
                  WHERE otra.venue_id = c.venue_id AND otra.id <> c.id
                    AND lower(otra.name) = lower(cambios.nuevo))
  AND ((v.id = 1 AND v.ruc = '20601234561' AND v.user_id = 2 AND v.business_name = 'Cafetería Central')
    OR (v.id = 4 AND v.ruc = '20601234594' AND v.user_id = 7 AND v.business_name = 'Juguería La Fuente'));

-- Registro de filas añadidas: el rollback no borra filas preexistentes ni pedidos.
CREATE TABLE migration_demo_restore_rows (
    entity VARCHAR(12) NOT NULL CHECK (entity IN ('category', 'product', 'photo')),
    row_id INT NOT NULL,
    expected_value TEXT NOT NULL,
    PRIMARY KEY (entity, row_id)
);

WITH desired (venue_id, name) AS (VALUES
    (2, 'Sándwiches'), (2, 'Jugos y bebidas'), (3, 'Café')
), added AS (
    INSERT INTO categories (venue_id, name)
    SELECT d.venue_id, d.name
    FROM desired d
    JOIN venues v ON v.id = d.venue_id
    WHERE (v.id, v.ruc, v.user_id, v.business_name) IN (
        (2, '20601234572', 5, 'Sanguchería pabellón E'),
        (3, '20601234583', 6, 'Café de Biblioteca')
    )
    AND NOT EXISTS (
        SELECT 1 FROM categories c
        WHERE c.venue_id = d.venue_id AND lower(c.name) = lower(d.name)
    )
    RETURNING id, name
)
INSERT INTO migration_demo_restore_rows (entity, row_id, expected_value)
SELECT 'category', id, name FROM added;

-- Fotos anteriores: solo completar una galería que todavía contiene su única
-- foto original, sin agregar imágenes a una galería ya modificada por el usuario.
WITH desired (venue_id, url, seed_url) AS (VALUES
    (2, '/assets/img/productos/sandwich-pollo.jpg', '/assets/img/local-2.jfif'),
    (2, '/assets/img/productos/sandwich-mixto.jpg', '/assets/img/local-2.jfif'),
    (3, '/assets/img/productos/cappuccino.jpg', '/assets/img/local-3.jfif'),
    (3, '/assets/img/productos/brownie.jpg', '/assets/img/local-3.jfif'),
    (4, '/assets/img/productos/jugo-naranja.jpg', '/assets/img/local-4.jfif'),
    (4, '/assets/img/productos/jugo-surtido.jpg', '/assets/img/local-4.jfif')
), added AS (
    INSERT INTO venue_photos (venue_id, url)
    SELECT d.venue_id, d.url
    FROM desired d
    JOIN venues v ON v.id = d.venue_id
    WHERE (v.id, v.ruc, v.user_id, v.business_name) IN (
        (2, '20601234572', 5, 'Sanguchería pabellón E'),
        (3, '20601234583', 6, 'Café de Biblioteca'),
        (4, '20601234594', 7, 'Juguería La Fuente')
    )
    AND (SELECT count(*) FROM venue_photos p WHERE p.venue_id = d.venue_id) = 1
    AND EXISTS (SELECT 1 FROM venue_photos p
                WHERE p.venue_id = d.venue_id AND p.url = d.seed_url)
    AND NOT EXISTS (SELECT 1 FROM venue_photos p
                    WHERE p.venue_id = d.venue_id AND p.url = d.url)
    RETURNING id, url
)
INSERT INTO migration_demo_restore_rows (entity, row_id, expected_value)
SELECT 'photo', id, url FROM added;

-- Faltantes de productos demo; los productos actuales se conservan, incluidos
-- los referenciados por order_items. La comparación evita nombres duplicados.
WITH desired (venue_id, category_name, name, description, price, picture_url,
              prep_time_minutes, availability_id, sold_out_date) AS (VALUES
    (1, 'Menú del día', 'Hamburguesa de la casa', 'Carne de res, queso y papas al hilo', 12.00, '/assets/img/productos/hamburguesa.jpg', 10, 1, NULL::date),
    (2, 'Sándwiches', 'Sándwich de pollo', 'Pollo, lechuga y mayonesa', 9.00, '/assets/img/productos/sandwich-pollo.jpg', 8, 1, NULL::date),
    (2, 'Sándwiches', 'Sándwich vegetariano', 'Palta, queso y tomate', 8.00, '/assets/img/productos/sandwich-vegetariano.jpg', 6, 1, NULL::date),
    (2, 'Jugos y bebidas', 'Limonada', 'Vaso personal', 4.00, '/assets/img/productos/limonada.jpg', 3, 2, CURRENT_DATE),
    (3, 'Café', 'Cappuccino', 'Espresso con leche espumada', 7.00, '/assets/img/productos/cappuccino.jpg', 5, 1, NULL::date),
    (3, 'Postres', 'Brownie', 'Chocolate y nueces', 5.00, '/assets/img/productos/brownie.jpg', 2, 1, NULL::date),
    (4, 'Jugos y bebidas', 'Jugo surtido', 'Frutas de estación', 6.00, '/assets/img/productos/jugo-surtido.jpg', 4, 1, NULL::date)
), eligible AS (
    SELECT d.*, c.id AS category_id
    FROM desired d
    JOIN venues v ON v.id = d.venue_id
    JOIN LATERAL (
        SELECT c.id FROM categories c
        WHERE c.venue_id = d.venue_id AND lower(c.name) = lower(d.category_name)
        ORDER BY c.id LIMIT 1
    ) c ON TRUE
    WHERE (v.id, v.ruc, v.user_id, v.business_name) IN (
        (1, '20601234561', 2, 'Cafetería Central'),
        (2, '20601234572', 5, 'Sanguchería pabellón E'),
        (3, '20601234583', 6, 'Café de Biblioteca'),
        (4, '20601234594', 7, 'Juguería La Fuente')
    )
    AND NOT EXISTS (
        SELECT 1 FROM products p JOIN categories pc ON pc.id = p.category_id
        WHERE pc.venue_id = d.venue_id AND lower(p.name) = lower(d.name)
    )
), added AS (
    INSERT INTO products (name, description, price, picture_url, prep_time_minutes,
                          sold_out_date, category_id, availability_id, created, updated)
    SELECT name, description, price, picture_url, prep_time_minutes,
           sold_out_date, category_id, availability_id, NOW(), NOW()
    FROM eligible
    RETURNING id, name
)
INSERT INTO migration_demo_restore_rows (entity, row_id, expected_value)
SELECT 'product', id, name FROM added;


-- migrate:down
-- No elimina un producto usado en pedidos, modificado o con opciones agregadas.
DELETE FROM products p USING migration_demo_restore_rows m
WHERE m.entity = 'product' AND m.row_id = p.id AND p.name = m.expected_value
  AND p.updated = p.created
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.product_id = p.id)
  AND NOT EXISTS (SELECT 1 FROM product_option_groups g WHERE g.product_id = p.id);

DELETE FROM categories c USING migration_demo_restore_rows m
WHERE m.entity = 'category' AND m.row_id = c.id AND c.name = m.expected_value
  AND NOT EXISTS (SELECT 1 FROM products p WHERE p.category_id = c.id);

DELETE FROM venue_photos p USING migration_demo_restore_rows m
WHERE m.entity = 'photo' AND m.row_id = p.id AND p.url = m.expected_value;

DROP TABLE migration_demo_restore_rows;

UPDATE categories c SET name = cambios.anterior
FROM (VALUES
    (1, 1, 'Café y bebidas calientes', 'Café'),
    (2, 1, 'Bebidas frías', 'Jugos y bebidas'),
    (4, 1, 'Empanadas', 'Snacks'),
    (6, 1, 'Menús y platos', 'Menú del día'),
    (10, 4, 'Jugos y batidos', 'Jugos y bebidas')
) AS cambios(id, venue_id, anterior, nuevo)
WHERE c.id = cambios.id AND c.venue_id = cambios.venue_id AND c.name = cambios.nuevo
  AND EXISTS (SELECT 1 FROM migration_demo_restore_changes m
              WHERE m.entity = 'category_name' AND m.row_id = c.id);

UPDATE venue_schedules s SET opens_at = TIME '07:30'
FROM venues v
WHERE s.venue_id = v.id AND v.id = 1 AND v.ruc = '20601234561'
  AND v.user_id = 2 AND v.business_name = 'Cafetería Central'
  AND s.weekday BETWEEN 1 AND 5 AND s.opens_at = TIME '07:00'
  AND s.closes_at = TIME '19:00' AND s.is_closed = FALSE
  AND EXISTS (SELECT 1 FROM migration_demo_restore_changes m
              WHERE m.entity = 'schedule' AND m.row_id = s.id);

UPDATE campus_sites SET name = 'Campus Universidad de Lima'
WHERE id = 1 AND name = 'Sede Monterrico'
  AND EXISTS (SELECT 1 FROM migration_demo_restore_changes m
              WHERE m.entity = 'site' AND m.row_id = campus_sites.id);

UPDATE venues SET
    business_name = 'Coffee Break',
    campus_location = CASE WHEN campus_location = 'Pabellón A, primer piso'
        THEN 'Edificio Q, primer piso, frente a la biblioteca' ELSE campus_location END,
    description = CASE WHEN description = 'Desayunos, menú del día y café pasado. Atendemos pedidos anticipados desde las 07:00 con recojo en el mostrador principal del pabellón A.'
        THEN 'Cafetería universitaria con café de especialidad, sándwiches, empanadas caseras, postres y menú del día.' ELSE description END,
    email = CASE WHEN email = 'cafeteriacentral@ulima.edu.pe'
        THEN 'coffeebreak@ulima.edu.pe' ELSE email END,
    phone = CASE WHEN phone = '945 112 330' THEN '987000111' ELSE phone END,
    pickup_slot_minutes = CASE WHEN pickup_slot_minutes = 12 THEN 15 ELSE pickup_slot_minutes END,
    logo_url = CASE WHEN logo_url IS NULL THEN '/assets/img/CoffeeBreak.png' ELSE logo_url END
WHERE id = 1 AND ruc = '20601234561' AND user_id = 2 AND business_name = 'Cafetería Central'
  AND EXISTS (SELECT 1 FROM migration_demo_restore_changes m
              WHERE m.entity = 'venue' AND m.row_id = venues.id);

UPDATE venues SET
    business_name = 'Sabor Criollo',
    campus_location = CASE WHEN campus_location = 'Pabellón E'
        THEN 'Pabellón A, segundo piso' ELSE campus_location END,
    description = CASE WHEN description = 'Información del local pendiente de completar.'
        THEN 'Comida criolla casera para el almuerzo: arroz con pollo, lomo saltado y ají de gallina.' ELSE description END,
    pickup_slot_minutes = CASE WHEN pickup_slot_minutes = 10 THEN 15 ELSE pickup_slot_minutes END
WHERE id = 2 AND ruc = '20601234572' AND user_id = 5 AND business_name = 'Sanguchería pabellón E'
  AND EXISTS (SELECT 1 FROM migration_demo_restore_changes m
              WHERE m.entity = 'venue' AND m.row_id = venues.id);

UPDATE venues SET
    business_name = 'Dulce Antojo',
    campus_location = CASE WHEN campus_location = 'Biblioteca, piso 1'
        THEN 'Edificio Q, segundo piso' ELSE campus_location END,
    description = CASE WHEN description = 'Información del local pendiente de completar.'
        THEN 'Pastelería y postres artesanales: tortas, cheesecakes y galletas.' ELSE description END,
    pickup_slot_minutes = CASE WHEN pickup_slot_minutes = 6 THEN 20 ELSE pickup_slot_minutes END
WHERE id = 3 AND ruc = '20601234583' AND user_id = 6 AND business_name = 'Café de Biblioteca'
  AND EXISTS (SELECT 1 FROM migration_demo_restore_changes m
              WHERE m.entity = 'venue' AND m.row_id = venues.id);

UPDATE venues SET
    business_name = 'Fresh Bar',
    campus_location = CASE WHEN campus_location = 'Patio central'
        THEN 'Pabellón B, patio central' ELSE campus_location END,
    description = CASE WHEN description = 'Información del local pendiente de completar.'
        THEN 'Jugos naturales, batidos y bebidas frías.' ELSE description END,
    pickup_slot_minutes = CASE WHEN pickup_slot_minutes = 8 THEN 10 ELSE pickup_slot_minutes END
WHERE id = 4 AND ruc = '20601234594' AND user_id = 7 AND business_name = 'Juguería La Fuente'
  AND EXISTS (SELECT 1 FROM migration_demo_restore_changes m
              WHERE m.entity = 'venue' AND m.row_id = venues.id);

DROP TABLE migration_demo_restore_changes;

DELETE FROM venue_manager_assignments
WHERE user_id = 2 AND venue_id IN (1, 2, 3, 4);

-- Si se añadieron otras asignaciones después, conserva la tabla y sus datos.
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM venue_manager_assignments) THEN
        DROP TABLE venue_manager_assignments;
    END IF;
END $$;
