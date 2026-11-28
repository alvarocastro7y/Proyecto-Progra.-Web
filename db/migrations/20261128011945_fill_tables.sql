-- migrate:up
-- Contraseña de TODOS los usuarios de prueba: Coffee123
-- Hash bcrypt (10 rondas): $2b$10$KzsLRsvobiY0zsQ8vTOhy.AfIXOm15gb13fb4lLiuid/cEIsV.gIu

-- 1. CATÁLOGOS

INSERT INTO profiles (id, name) VALUES
(1, 'Comensal'),
(2, 'Local'),
(3, 'Administrador');

INSERT INTO campus_sites (id, name) VALUES
(1, 'Campus Universidad de Lima');

INSERT INTO venue_statuses (id, name) VALUES
(1, 'Abierto'),
(2, 'Suspendido'),
(3, 'Cerrado');

INSERT INTO product_availabilities (id, name) VALUES
(1, 'Disponible'),
(2, 'Agotado');

INSERT INTO order_statuses (id, name) VALUES
(1, 'Recibido'),
(2, 'En preparación'),
(3, 'Listo para recoger'),
(4, 'Entregado'),
(5, 'Cancelado'),
(6, 'Rechazado');

SELECT setval(pg_get_serial_sequence('profiles', 'id'), (SELECT MAX(id) FROM profiles));
SELECT setval(pg_get_serial_sequence('campus_sites', 'id'), (SELECT MAX(id) FROM campus_sites));
SELECT setval(pg_get_serial_sequence('venue_statuses', 'id'), (SELECT MAX(id) FROM venue_statuses));
SELECT setval(pg_get_serial_sequence('product_availabilities', 'id'), (SELECT MAX(id) FROM product_availabilities));
SELECT setval(pg_get_serial_sequence('order_statuses', 'id'), (SELECT MAX(id) FROM order_statuses));


-- 2. USUARIOS Y COMENSALES

INSERT INTO users (id, email, password, verification_token, email_verified_at, is_blocked, profile_id) VALUES
(1,  'admin@ulima.edu.pe',                 '$2b$10$KzsLRsvobiY0zsQ8vTOhy.AfIXOm15gb13fb4lLiuid/cEIsV.gIu', NULL, NOW(), FALSE, 3),
(2,  'encargado@ulima.edu.pe',             '$2b$10$KzsLRsvobiY0zsQ8vTOhy.AfIXOm15gb13fb4lLiuid/cEIsV.gIu', NULL, NOW(), FALSE, 2),
(3,  'fabrizio.salazar@aloe.ulima.edu.pe', '$2b$10$KzsLRsvobiY0zsQ8vTOhy.AfIXOm15gb13fb4lLiuid/cEIsV.gIu', NULL, NOW(), FALSE, 1),
(4,  'eduardocuba@ulima.edu.pe',           '$2b$10$KzsLRsvobiY0zsQ8vTOhy.AfIXOm15gb13fb4lLiuid/cEIsV.gIu', NULL, NOW(), FALSE, 3),
(5,  'criollo@ulima.edu.pe',               '$2b$10$KzsLRsvobiY0zsQ8vTOhy.AfIXOm15gb13fb4lLiuid/cEIsV.gIu', NULL, NOW(), FALSE, 2),
(6,  'dulceantojo@ulima.edu.pe',           '$2b$10$KzsLRsvobiY0zsQ8vTOhy.AfIXOm15gb13fb4lLiuid/cEIsV.gIu', NULL, NOW(), FALSE, 2),
(7,  'freshbar@ulima.edu.pe',              '$2b$10$KzsLRsvobiY0zsQ8vTOhy.AfIXOm15gb13fb4lLiuid/cEIsV.gIu', NULL, NOW(), FALSE, 2),
(8,  'valeria.rojas@aloe.ulima.edu.pe',    '$2b$10$KzsLRsvobiY0zsQ8vTOhy.AfIXOm15gb13fb4lLiuid/cEIsV.gIu', NULL, NOW(), FALSE, 1),
(9,  'diego.mendoza@aloe.ulima.edu.pe',    '$2b$10$KzsLRsvobiY0zsQ8vTOhy.AfIXOm15gb13fb4lLiuid/cEIsV.gIu', NULL, NOW(), FALSE, 1),
(10, 'camila.flores@aloe.ulima.edu.pe',    '$2b$10$KzsLRsvobiY0zsQ8vTOhy.AfIXOm15gb13fb4lLiuid/cEIsV.gIu', NULL, NOW(), FALSE, 1),
(11, 'luis.ramirez@aloe.ulima.edu.pe',     '$2b$10$KzsLRsvobiY0zsQ8vTOhy.AfIXOm15gb13fb4lLiuid/cEIsV.gIu', 'verif-luis-ramirez-2026', NULL, FALSE, 1),
(12, 'sofia.diaz@aloe.ulima.edu.pe',       '$2b$10$KzsLRsvobiY0zsQ8vTOhy.AfIXOm15gb13fb4lLiuid/cEIsV.gIu', NULL, NOW(), FALSE, 1),
(13, 'pedro.vargas@aloe.ulima.edu.pe',     '$2b$10$KzsLRsvobiY0zsQ8vTOhy.AfIXOm15gb13fb4lLiuid/cEIsV.gIu', NULL, NOW(), TRUE, 1);

INSERT INTO diners (id, names, last_names, phone, user_id) VALUES
(1, 'Fabrizio', 'Salazar',  '987654321', 3),
(2, 'Valeria',  'Rojas',    '912345678', 8),
(3, 'Diego',    'Mendoza',  '923456789', 9),
(4, 'Camila',   'Flores',   '934567890', 10),
(5, 'Luis',     'Ramírez',  '945678901', 11),
(6, 'Sofía',    'Díaz',     '956789012', 12),
(7, 'Pedro',    'Vargas',   '967890123', 13);

SELECT setval(pg_get_serial_sequence('users', 'id'), (SELECT MAX(id) FROM users));
SELECT setval(pg_get_serial_sequence('diners', 'id'), (SELECT MAX(id) FROM diners));

-- 3. LOCALES

INSERT INTO venues (id, business_name, ruc, email, phone, description, campus_location, logo_url, pickup_slot_minutes, campus_site_id, venue_status_id, user_id) VALUES
(1, 'Coffee Break', '20601234561', 'coffeebreak@ulima.edu.pe', '987000111',
    'Cafetería universitaria con café de especialidad, sándwiches, empanadas caseras, postres y menú del día.',
    'Edificio Q, primer piso, frente a la biblioteca', '/assets/img/CoffeeBreak.png', 15, 1, 1, 2),
(2, 'Sabor Criollo', '20601234572', 'criollo@ulima.edu.pe', '987000222',
    'Comida criolla casera para el almuerzo: arroz con pollo, lomo saltado y ají de gallina.',
    'Pabellón A, segundo piso', NULL, 15, 1, 1, 5),
(3, 'Dulce Antojo', '20601234583', 'dulceantojo@ulima.edu.pe', '987000333',
    'Pastelería y postres artesanales: tortas, cheesecakes y galletas.',
    'Edificio Q, segundo piso', NULL, 20, 1, 2, 6),
(4, 'Fresh Bar', '20601234594', 'freshbar@ulima.edu.pe', '987000444',
    'Jugos naturales, batidos y bebidas frías.',
    'Pabellón B, patio central', NULL, 10, 1, 3, 7);

INSERT INTO venue_photos (id, venue_id, url) VALUES
(1, 1, '/assets/img/local-1.jfif'),
(2, 1, '/assets/img/mostrador.jpg'),
(3, 1, '/assets/img/pedido_mostrador.jpg'),
(4, 2, '/assets/img/local-2.jfif'),
(5, 3, '/assets/img/local-3.jfif'),
(6, 4, '/assets/img/local-4.jfif');

INSERT INTO venue_schedules (id, venue_id, weekday, opens_at, closes_at, is_closed) VALUES
-- Coffee Break: lunes a viernes 07:30-19:00, sábado 08:00-13:00, domingo cerrado
(1,  1, 1, '07:30', '19:00', FALSE),
(2,  1, 2, '07:30', '19:00', FALSE),
(3,  1, 3, '07:30', '19:00', FALSE),
(4,  1, 4, '07:30', '19:00', FALSE),
(5,  1, 5, '07:30', '19:00', FALSE),
(6,  1, 6, '08:00', '13:00', FALSE),
(7,  1, 7, NULL,    NULL,    TRUE),
-- Sabor Criollo: lunes a viernes 11:00-16:00
(8,  2, 1, '11:00', '16:00', FALSE),
(9,  2, 2, '11:00', '16:00', FALSE),
(10, 2, 3, '11:00', '16:00', FALSE),
(11, 2, 4, '11:00', '16:00', FALSE),
(12, 2, 5, '11:00', '16:00', FALSE),
(13, 2, 6, NULL,    NULL,    TRUE),
(14, 2, 7, NULL,    NULL,    TRUE),
-- Dulce Antojo: lunes a viernes 09:00-18:00
(15, 3, 1, '09:00', '18:00', FALSE),
(16, 3, 2, '09:00', '18:00', FALSE),
(17, 3, 3, '09:00', '18:00', FALSE),
(18, 3, 4, '09:00', '18:00', FALSE),
(19, 3, 5, '09:00', '18:00', FALSE),
(20, 3, 6, NULL,    NULL,    TRUE),
(21, 3, 7, NULL,    NULL,    TRUE),
-- Fresh Bar: lunes a viernes 08:00-17:00
(22, 4, 1, '08:00', '17:00', FALSE),
(23, 4, 2, '08:00', '17:00', FALSE),
(24, 4, 3, '08:00', '17:00', FALSE),
(25, 4, 4, '08:00', '17:00', FALSE),
(26, 4, 5, '08:00', '17:00', FALSE),
(27, 4, 6, NULL,    NULL,    TRUE),
(28, 4, 7, NULL,    NULL,    TRUE);

SELECT setval(pg_get_serial_sequence('venues', 'id'), (SELECT MAX(id) FROM venues));
SELECT setval(pg_get_serial_sequence('venue_photos', 'id'), (SELECT MAX(id) FROM venue_photos));
SELECT setval(pg_get_serial_sequence('venue_schedules', 'id'), (SELECT MAX(id) FROM venue_schedules));


-- 4. CATEGORÍAS Y PRODUCTOS

INSERT INTO categories (id, venue_id, name) VALUES
(1,  1, 'Café y bebidas calientes'),
(2,  1, 'Bebidas frías'),
(3,  1, 'Sándwiches'),
(4,  1, 'Empanadas'),
(5,  1, 'Postres'),
(6,  1, 'Menús y platos'),
(7,  1, 'Desayunos'),
(8,  2, 'Platos criollos'),
(9,  3, 'Postres'),
(10, 4, 'Jugos y batidos');

-- availability_id: 1 = Disponible, 2 = Agotado (los agotados llevan sold_out_date de hoy)
INSERT INTO products (id, name, description, price, picture_url, prep_time_minutes, sold_out_date, category_id, availability_id) VALUES
-- Coffee Break: café y bebidas calientes
(1,  'Café pasado', 'Café de filtro recién pasado, intenso y aromático.', 3.50, '/assets/img/productos/cafe-pasado.jpg', 3, NULL, 1, 1),
(2,  'Cappuccino', 'Espresso con leche vaporizada y espuma cremosa.', 7.00, '/assets/img/productos/cappuccino.jpg', 5, NULL, 1, 1),
(3,  'Emoliente', 'Bebida caliente tradicional de cebada, linaza y hierbas.', 3.00, '/assets/img/productos/emoliente.jpg', 3, NULL, 1, 1),
-- Coffee Break: bebidas frías
(4,  'Chicha morada', 'Chicha morada casera con maíz morado y fruta.', 4.00, '/assets/img/productos/chicha-morada.jpg', 2, NULL, 2, 1),
(5,  'Limonada', 'Limonada natural recién exprimida.', 4.50, '/assets/img/productos/limonada.jpg', 3, NULL, 2, 1),
(6,  'Limonada frozen', 'Limonada helada y espumosa con hielo frappé.', 6.50, '/assets/img/productos/limonada-frozen.jpg', 4, NULL, 2, 1),
(7,  'Jugo de naranja', 'Jugo de naranja recién exprimido.', 6.00, '/assets/img/productos/jugo-naranja.jpg', 4, NULL, 2, 1),
(8,  'Jugo surtido', 'Jugo de frutas variadas de temporada.', 7.00, '/assets/img/productos/jugo-surtido.jpg', 5, CURRENT_DATE, 2, 2),
-- Coffee Break: sándwiches
(9,  'Sándwich de pollo', 'Pollo a la plancha con lechuga y tomate.', 9.50, '/assets/img/productos/sandwich-pollo.jpg', 8, NULL, 3, 1),
(10, 'Sándwich mixto', 'Jamón y queso derretido.', 8.00, '/assets/img/productos/sandwich-mixto.jpg', 6, NULL, 3, 1),
(11, 'Sándwich de pavo', 'Pechuga de pavo, queso y lechuga.', 10.50, '/assets/img/productos/sandwich-pavo.jpg', 8, NULL, 3, 1),
(12, 'Sándwich de pollo deshilachado', 'Pollo deshilachado con mayonesa y lechuga.', 10.00, '/assets/img/productos/sandwich-pollo-deshilachado.jpg', 8, CURRENT_DATE, 3, 2),
(13, 'Sándwich vegetariano', 'Palta, tomate, lechuga y queso fresco.', 9.00, '/assets/img/productos/sandwich-vegetariano.jpg', 8, NULL, 3, 1),
(14, 'Triple clásico', 'Triple de pollo, huevo y palta.', 8.50, '/assets/img/productos/triple-clasico.jpg', 7, NULL, 3, 1),
-- Coffee Break: empanadas
(15, 'Empanada de carne', 'Masa casera con carne y aceituna.', 5.00, '/assets/img/productos/empanada-carne.jpg', 5, NULL, 4, 1),
(16, 'Empanada de pollo', 'Masa casera rellena de pollo y pasas.', 5.00, NULL, 5, NULL, 4, 1),
(17, 'Empanada de queso', 'Masa casera rellena de queso fundido.', 4.50, NULL, 5, NULL, 4, 1),
-- Coffee Break: postres
(18, 'Brownie', 'Brownie de chocolate húmedo con nueces.', 6.00, '/assets/img/productos/brownie.jpg', 2, NULL, 5, 1),
(19, 'Keke de zanahoria', 'Porción de keke de zanahoria con cobertura.', 5.00, '/assets/img/productos/keke-zanahoria.jpg', 2, NULL, 5, 1),
(20, 'Gelatina de fresa', 'Gelatina de fresa con crema.', 3.50, '/assets/img/productos/gelatina-fresa.jpg', 2, CURRENT_DATE, 5, 2),
(21, 'Ensalada de frutas', 'Fruta fresca picada con yogur.', 7.00, '/assets/img/productos/ensalada-frutas.jpg', 5, NULL, 5, 1),
-- Coffee Break: menús y platos
(22, 'Menú ejecutivo', 'Entrada, plato de fondo del día y bebida.', 14.00, '/assets/img/productos/menu-ejecutivo.jpg', 15, NULL, 6, 1),
(23, 'Menú light', 'Opción ligera con proteína magra y verduras.', 15.00, '/assets/img/productos/menu-light.jpg', 15, NULL, 6, 1),
(24, 'Hamburguesa', 'Hamburguesa de carne con lechuga y tomate.', 12.00, '/assets/img/productos/hamburguesa.jpg', 12, NULL, 6, 1),
-- Coffee Break: desayunos
(25, 'Pan con palta', 'Pan artesanal con palta y limón.', 8.50, '/assets/img/productos/pan-con-palta.jpg', 6, NULL, 7, 1),
(26, 'Tostadas con mermelada', 'Tostadas con mantequilla y mermelada.', 5.50, '/assets/img/productos/tostadas-mermelada.jpg', 4, NULL, 7, 1),
-- Sabor Criollo
(27, 'Arroz con pollo', 'Arroz verde con pollo y ensalada criolla.', 13.00, NULL, 12, NULL, 8, 1),
(28, 'Lomo saltado', 'Lomo fino salteado con papas fritas y arroz.', 15.00, NULL, 15, NULL, 8, 1),
(29, 'Ají de gallina', 'Pollo deshilachado en crema de ají amarillo con arroz.', 14.00, NULL, 12, NULL, 8, 1),
-- Dulce Antojo
(30, 'Torta de chocolate', 'Porción de torta húmeda de chocolate.', 8.00, NULL, 3, NULL, 9, 1),
(31, 'Cheesecake de maracuyá', 'Cheesecake con cobertura de maracuyá.', 9.00, NULL, 3, NULL, 9, 1),
-- Fresh Bar
(32, 'Batido de fresa', 'Batido de fresa con leche.', 8.00, NULL, 5, NULL, 10, 1),
(33, 'Jugo de papaya', 'Jugo natural de papaya.', 6.00, NULL, 4, NULL, 10, 1);

SELECT setval(pg_get_serial_sequence('categories', 'id'), (SELECT MAX(id) FROM categories));
SELECT setval(pg_get_serial_sequence('products', 'id'), (SELECT MAX(id) FROM products));


-- 5. OPCIONES Y AGREGADOS

INSERT INTO product_option_groups (id, product_id, name, selection_type, is_required, max_choices) VALUES
(1,  9,  'Tipo de pan',  'single',   TRUE,  1),
(2,  10, 'Tipo de pan',  'single',   TRUE,  1),
(3,  11, 'Tipo de pan',  'single',   TRUE,  1),
(4,  13, 'Tipo de pan',  'single',   TRUE,  1),
(5,  14, 'Tipo de pan',  'single',   TRUE,  1),
(6,  9,  'Agregados',    'multiple', FALSE, 3),
(7,  11, 'Agregados',    'multiple', FALSE, 3),
(8,  2,  'Tamaño',       'single',   TRUE,  1),
(9,  2,  'Tipo de leche','single',   FALSE, 1),
(10, 1,  'Tamaño',       'single',   TRUE,  1),
(11, 22, 'Entrada',      'single',   TRUE,  1),
(12, 22, 'Bebida',       'single',   TRUE,  1),
(13, 15, 'Salsas',       'multiple', FALSE, 2),
(14, 24, 'Agregados',    'multiple', FALSE, 3);

INSERT INTO product_options (id, option_group_id, name, extra_price) VALUES
-- Tipo de pan (sándwich de pollo, mixto, pavo, vegetariano, triple)
(1,  1, 'Pan francés', 0.00), (2,  1, 'Ciabatta', 1.50), (3,  1, 'Pan integral', 1.00),
(4,  2, 'Pan francés', 0.00), (5,  2, 'Ciabatta', 1.50), (6,  2, 'Pan integral', 1.00),
(7,  3, 'Pan francés', 0.00), (8,  3, 'Ciabatta', 1.50), (9,  3, 'Pan integral', 1.00),
(10, 4, 'Pan francés', 0.00), (11, 4, 'Ciabatta', 1.50), (12, 4, 'Pan integral', 1.00),
(13, 5, 'Pan francés', 0.00), (14, 5, 'Ciabatta', 1.50), (15, 5, 'Pan integral', 1.00),
-- Agregados sándwich de pollo
(16, 6, 'Palta', 2.00), (17, 6, 'Queso extra', 1.50), (18, 6, 'Huevo frito', 2.00), (19, 6, 'Tocino', 3.00),
-- Agregados sándwich de pavo
(20, 7, 'Palta', 2.00), (21, 7, 'Queso extra', 1.50), (22, 7, 'Huevo frito', 2.00), (23, 7, 'Tocino', 3.00),
-- Cappuccino
(24, 8, 'Regular', 0.00), (25, 8, 'Grande', 2.00),
(26, 9, 'Leche entera', 0.00), (27, 9, 'Leche deslactosada', 1.00), (28, 9, 'Leche de almendras', 2.50),
-- Café pasado
(29, 10, 'Regular', 0.00), (30, 10, 'Grande', 1.50),
-- Menú ejecutivo
(31, 11, 'Ensalada fresca', 0.00), (32, 11, 'Sopa del día', 0.00),
(33, 12, 'Chicha morada', 0.00), (34, 12, 'Limonada', 0.00), (35, 12, 'Refresco de maracuyá', 0.00),
-- Empanada de carne
(36, 13, 'Ají', 0.00), (37, 13, 'Salsa huancaína', 0.50), (38, 13, 'Rocoto', 0.50),
-- Hamburguesa
(39, 14, 'Queso', 1.50), (40, 14, 'Huevo frito', 2.00), (41, 14, 'Tocino', 3.00), (42, 14, 'Papas extra', 4.00);

SELECT setval(pg_get_serial_sequence('product_option_groups', 'id'), (SELECT MAX(id) FROM product_option_groups));
SELECT setval(pg_get_serial_sequence('product_options', 'id'), (SELECT MAX(id) FROM product_options));


-- 6. PEDIDOS
-- Estados: 1 Recibido | 2 En preparación | 3 Listo | 4 Entregado | 5 Cancelado | 6 Rechazado
-- Los pedidos 15 al 20 son de HOY (bandeja activa del local).
-- total = subtotal (no hay costo de envío ni comisión).

INSERT INTO orders (id, code, pickup_time, subtotal, total, rejection_reason, cancelled_at, delivered_at, diner_id, venue_id, order_status_id, created, updated) VALUES
(1,  'PED-4698', (CURRENT_DATE - 8) + TIME '13:15', 20.50, 20.50, NULL, NULL, (CURRENT_DATE - 8) + TIME '13:16', 1, 1, 4, (CURRENT_DATE - 8) + TIME '12:40', (CURRENT_DATE - 8) + TIME '13:16'),
(2,  'PED-4699', (CURRENT_DATE - 8) + TIME '12:30', 16.00, 16.00, NULL, NULL, (CURRENT_DATE - 8) + TIME '12:32', 7, 1, 4, (CURRENT_DATE - 8) + TIME '11:50', (CURRENT_DATE - 8) + TIME '12:32'),
(3,  'PED-4700', (CURRENT_DATE - 6) + TIME '19:30', 14.00, 14.00, 'Pedido fuera del horario de atención del local.', NULL, NULL, 5, 1, 6, (CURRENT_DATE - 6) + TIME '18:40', (CURRENT_DATE - 6) + TIME '18:42'),
(4,  'PED-4701', (CURRENT_DATE - 5) + TIME '11:00', 19.50, 19.50, NULL, NULL, (CURRENT_DATE - 5) + TIME '11:03', 6, 1, 4, (CURRENT_DATE - 5) + TIME '10:20', (CURRENT_DATE - 5) + TIME '11:03'),
(5,  'PED-4702', (CURRENT_DATE - 5) + TIME '13:00', 14.00, 14.00, NULL, NULL, (CURRENT_DATE - 5) + TIME '13:05', 1, 2, 4, (CURRENT_DATE - 5) + TIME '12:10', (CURRENT_DATE - 5) + TIME '13:05'),
(6,  'PED-4703', (CURRENT_DATE - 4) + TIME '09:00', 12.00, 12.00, NULL, NULL, (CURRENT_DATE - 4) + TIME '09:02', 4, 1, 4, (CURRENT_DATE - 4) + TIME '08:30', (CURRENT_DATE - 4) + TIME '09:02'),
(7,  'PED-4704', (CURRENT_DATE - 4) + TIME '13:00', 8.50,  8.50,  NULL, (CURRENT_DATE - 4) + TIME '12:20', NULL, 1, 1, 5, (CURRENT_DATE - 4) + TIME '12:00', (CURRENT_DATE - 4) + TIME '12:20'),
(8,  'PED-4705', (CURRENT_DATE - 3) + TIME '13:15', 19.00, 19.00, NULL, NULL, (CURRENT_DATE - 3) + TIME '13:18', 1, 1, 4, (CURRENT_DATE - 3) + TIME '12:30', (CURRENT_DATE - 3) + TIME '13:18'),
(9,  'PED-4706', (CURRENT_DATE - 3) + TIME '15:45', 9.50,  9.50,  NULL, (CURRENT_DATE - 3) + TIME '15:10', NULL, 3, 1, 5, (CURRENT_DATE - 3) + TIME '15:00', (CURRENT_DATE - 3) + TIME '15:10'),
(10, 'PED-4707', (CURRENT_DATE - 3) + TIME '13:45', 28.00, 28.00, NULL, NULL, (CURRENT_DATE - 3) + TIME '13:50', 2, 2, 4, (CURRENT_DATE - 3) + TIME '13:00', (CURRENT_DATE - 3) + TIME '13:50'),
(11, 'PED-4708', (CURRENT_DATE - 2) + TIME '10:15', 18.50, 18.50, NULL, NULL, (CURRENT_DATE - 2) + TIME '10:16', 2, 1, 4, (CURRENT_DATE - 2) + TIME '09:40', (CURRENT_DATE - 2) + TIME '10:16'),
(12, 'PED-4709', (CURRENT_DATE - 2) + TIME '14:30', 21.00, 21.00, NULL, NULL, (CURRENT_DATE - 2) + TIME '14:33', 3, 1, 4, (CURRENT_DATE - 2) + TIME '13:50', (CURRENT_DATE - 2) + TIME '14:33'),
(13, 'PED-4710', (CURRENT_DATE - 1) + TIME '13:00', 17.00, 17.00, 'Productos agotados: sándwich de pollo deshilachado y jugo surtido.', NULL, NULL, 4, 1, 6, (CURRENT_DATE - 1) + TIME '12:20', (CURRENT_DATE - 1) + TIME '12:25'),
(14, 'PED-4711', (CURRENT_DATE - 1) + TIME '16:45', 22.00, 22.00, NULL, NULL, (CURRENT_DATE - 1) + TIME '16:47', 2, 1, 4, (CURRENT_DATE - 1) + TIME '16:10', (CURRENT_DATE - 1) + TIME '16:47'),
-- HOY
(15, 'PED-4712', CURRENT_DATE + TIME '13:15', 20.50, 20.50, NULL, NULL, NULL, 1, 1, 1, NOW() - INTERVAL '10 minutes', NOW() - INTERVAL '10 minutes'),
(16, 'PED-4713', CURRENT_DATE + TIME '13:30', 17.50, 17.50, NULL, NULL, NULL, 2, 1, 2, NOW() - INTERVAL '25 minutes', NOW() - INTERVAL '20 minutes'),
(17, 'PED-4714', CURRENT_DATE + TIME '13:00', 14.00, 14.00, NULL, NULL, NULL, 3, 1, 3, NOW() - INTERVAL '50 minutes', NOW() - INTERVAL '10 minutes'),
(18, 'PED-4715', CURRENT_DATE + TIME '14:00', 32.00, 32.00, NULL, NULL, NULL, 4, 1, 1, NOW() - INTERVAL '5 minutes',  NOW() - INTERVAL '5 minutes'),
(19, 'PED-4716', CURRENT_DATE + TIME '13:45', 22.00, 22.00, NULL, NULL, NULL, 6, 1, 2, NOW() - INTERVAL '35 minutes', NOW() - INTERVAL '30 minutes'),
(20, 'PED-4717', CURRENT_DATE + TIME '12:45', 17.00, 17.00, NULL, NULL, NULL, 1, 1, 3, NOW() - INTERVAL '40 minutes', NOW() - INTERVAL '8 minutes');

-- unit_price es el precio del producto al momento del pedido
INSERT INTO order_items (id, order_id, product_id, product_name, unit_price, quantity, notes) VALUES
-- Pedido 1 (20.50)
(1,  1,  11, 'Sándwich de pavo', 10.50, 1, NULL),                     -- 10.50 + tocino 3.00 = 13.50
(2,  1,  2,  'Cappuccino', 7.00, 1, NULL),                           -- 7.00
-- Pedido 2 (16.00)
(3,  2,  24, 'Hamburguesa', 12.00, 1, NULL),                         -- 12.00 + papas extra 4.00
-- Pedido 3 (14.00) rechazado
(4,  3,  22, 'Menú ejecutivo', 14.00, 1, NULL),
-- Pedido 4 (19.50)
(5,  4,  15, 'Empanada de carne', 5.00, 3, 'Calientes, por favor'),  -- 15.00
(6,  4,  5,  'Limonada', 4.50, 1, NULL),                             -- 4.50
-- Pedido 5 (14.00)
(7,  5,  29, 'Ají de gallina', 14.00, 1, NULL),
-- Pedido 6 (12.00)
(8,  6,  25, 'Pan con palta', 8.50, 1, NULL),
(9,  6,  1,  'Café pasado', 3.50, 1, NULL),
-- Pedido 7 (8.50) cancelado
(10, 7,  19, 'Keke de zanahoria', 5.00, 1, NULL),
(11, 7,  1,  'Café pasado', 3.50, 1, NULL),
-- Pedido 8 (19.00)
(12, 8,  22, 'Menú ejecutivo', 14.00, 1, NULL),
(13, 8,  15, 'Empanada de carne', 5.00, 1, NULL),
-- Pedido 9 (9.50) cancelado
(14, 9,  9,  'Sándwich de pollo', 9.50, 1, NULL),
-- Pedido 10 (28.00)
(15, 10, 28, 'Lomo saltado', 15.00, 1, NULL),
(16, 10, 27, 'Arroz con pollo', 13.00, 1, NULL),
-- Pedido 11 (18.50)
(17, 11, 14, 'Triple clásico', 8.50, 1, NULL),
(18, 11, 4,  'Chicha morada', 4.00, 1, NULL),
(19, 11, 18, 'Brownie', 6.00, 1, NULL),
-- Pedido 12 (21.00)
(20, 12, 23, 'Menú light', 15.00, 1, NULL),
(21, 12, 7,  'Jugo de naranja', 6.00, 1, NULL),
-- Pedido 13 (17.00) rechazado
(22, 13, 12, 'Sándwich de pollo deshilachado', 10.00, 1, NULL),
(23, 13, 8,  'Jugo surtido', 7.00, 1, NULL),
-- Pedido 14 (22.00)
(24, 14, 10, 'Sándwich mixto', 8.00, 2, 'Uno sin mayonesa'),          -- 2 x (8.00 + ciabatta 1.50) = 19.00
(25, 14, 3,  'Emoliente', 3.00, 1, NULL),
-- Pedido 15 (20.50) HOY: recibido
(26, 15, 15, 'Empanada de carne', 5.00, 2, 'Una con ají extra'),      -- 2 x (5.00 + huancaína 0.50) = 11.00
(27, 15, 2,  'Cappuccino', 7.00, 1, NULL),                           -- 7.00 + almendras 2.50 = 9.50
-- Pedido 16 (17.50) HOY: en preparación
(28, 16, 9,  'Sándwich de pollo', 9.50, 1, NULL),                    -- 9.50 + ciabatta 1.50 + palta 2.00 = 13.00
(29, 16, 5,  'Limonada', 4.50, 1, NULL),
-- Pedido 17 (14.00) HOY: listo
(30, 17, 22, 'Menú ejecutivo', 14.00, 1, NULL),
-- Pedido 18 (32.00) HOY: recibido
(31, 18, 13, 'Sándwich vegetariano', 9.00, 2, 'Sin cebolla'),         -- 2 x (9.00 + integral 1.00) = 20.00
(32, 18, 7,  'Jugo de naranja', 6.00, 2, NULL),                      -- 12.00
-- Pedido 19 (22.00) HOY: en preparación
(33, 19, 24, 'Hamburguesa', 12.00, 1, NULL),                         -- 12.00 + queso 1.50 + huevo 2.00 = 15.50
(34, 19, 6,  'Limonada frozen', 6.50, 1, NULL),
-- Pedido 20 (17.00) HOY: listo
(35, 20, 18, 'Brownie', 6.00, 2, NULL),                              -- 12.00
(36, 20, 1,  'Café pasado', 3.50, 1, NULL);                          -- 3.50 + grande 1.50 = 5.00

INSERT INTO order_item_options (id, order_item_id, product_option_id, group_name, option_name, extra_price) VALUES
(1,  1,  7,  'Tipo de pan',   'Pan francés', 0.00),
(2,  1,  23, 'Agregados',     'Tocino', 3.00),
(3,  2,  24, 'Tamaño',        'Regular', 0.00),
(4,  3,  42, 'Agregados',     'Papas extra', 4.00),
(5,  4,  32, 'Entrada',       'Sopa del día', 0.00),
(6,  4,  35, 'Bebida',        'Refresco de maracuyá', 0.00),
(7,  9,  29, 'Tamaño',        'Regular', 0.00),
(8,  11, 29, 'Tamaño',        'Regular', 0.00),
(9,  12, 31, 'Entrada',       'Ensalada fresca', 0.00),
(10, 12, 34, 'Bebida',        'Limonada', 0.00),
(11, 14, 1,  'Tipo de pan',   'Pan francés', 0.00),
(12, 17, 13, 'Tipo de pan',   'Pan francés', 0.00),
(13, 24, 5,  'Tipo de pan',   'Ciabatta', 1.50),
(14, 26, 36, 'Salsas',        'Ají', 0.00),
(15, 26, 37, 'Salsas',        'Salsa huancaína', 0.50),
(16, 27, 24, 'Tamaño',        'Regular', 0.00),
(17, 27, 28, 'Tipo de leche', 'Leche de almendras', 2.50),
(18, 28, 2,  'Tipo de pan',   'Ciabatta', 1.50),
(19, 28, 16, 'Agregados',     'Palta', 2.00),
(20, 30, 32, 'Entrada',       'Sopa del día', 0.00),
(21, 30, 33, 'Bebida',        'Chicha morada', 0.00),
(22, 31, 12, 'Tipo de pan',   'Pan integral', 1.00),
(23, 33, 39, 'Agregados',     'Queso', 1.50),
(24, 33, 40, 'Agregados',     'Huevo frito', 2.00),
(25, 36, 30, 'Tamaño',        'Grande', 1.50);

SELECT setval(pg_get_serial_sequence('orders', 'id'), (SELECT MAX(id) FROM orders));
SELECT setval(pg_get_serial_sequence('order_items', 'id'), (SELECT MAX(id) FROM order_items));
SELECT setval(pg_get_serial_sequence('order_item_options', 'id'), (SELECT MAX(id) FROM order_item_options));


-- 7. HISTORIAL DE ESTADOS

INSERT INTO order_status_history (id, order_id, order_status_id, changed_by, reason, created) VALUES
-- Pedido 1
(1,  1,  1, 3,  NULL, (CURRENT_DATE - 8) + TIME '12:40'),
(2,  1,  2, 2,  NULL, (CURRENT_DATE - 8) + TIME '12:45'),
(3,  1,  3, 2,  NULL, (CURRENT_DATE - 8) + TIME '13:05'),
(4,  1,  4, 2,  NULL, (CURRENT_DATE - 8) + TIME '13:16'),
-- Pedido 2
(5,  2,  1, 13, NULL, (CURRENT_DATE - 8) + TIME '11:50'),
(6,  2,  2, 2,  NULL, (CURRENT_DATE - 8) + TIME '11:55'),
(7,  2,  3, 2,  NULL, (CURRENT_DATE - 8) + TIME '12:20'),
(8,  2,  4, 2,  NULL, (CURRENT_DATE - 8) + TIME '12:32'),
-- Pedido 3 (rechazado)
(9,  3,  1, 11, NULL, (CURRENT_DATE - 6) + TIME '18:40'),
(10, 3,  6, 2,  'Pedido fuera del horario de atención del local.', (CURRENT_DATE - 6) + TIME '18:42'),
-- Pedido 4
(11, 4,  1, 12, NULL, (CURRENT_DATE - 5) + TIME '10:20'),
(12, 4,  2, 2,  NULL, (CURRENT_DATE - 5) + TIME '10:25'),
(13, 4,  3, 2,  NULL, (CURRENT_DATE - 5) + TIME '10:50'),
(14, 4,  4, 2,  NULL, (CURRENT_DATE - 5) + TIME '11:03'),
-- Pedido 5 (Sabor Criollo)
(15, 5,  1, 3,  NULL, (CURRENT_DATE - 5) + TIME '12:10'),
(16, 5,  2, 5,  NULL, (CURRENT_DATE - 5) + TIME '12:20'),
(17, 5,  3, 5,  NULL, (CURRENT_DATE - 5) + TIME '12:50'),
(18, 5,  4, 5,  NULL, (CURRENT_DATE - 5) + TIME '13:05'),
-- Pedido 6
(19, 6,  1, 10, NULL, (CURRENT_DATE - 4) + TIME '08:30'),
(20, 6,  2, 2,  NULL, (CURRENT_DATE - 4) + TIME '08:35'),
(21, 6,  3, 2,  NULL, (CURRENT_DATE - 4) + TIME '08:50'),
(22, 6,  4, 2,  NULL, (CURRENT_DATE - 4) + TIME '09:02'),
-- Pedido 7 (cancelado por el comensal)
(23, 7,  1, 3,  NULL, (CURRENT_DATE - 4) + TIME '12:00'),
(24, 7,  5, 3,  'Cambio de planes, ya no podré recoger el pedido.', (CURRENT_DATE - 4) + TIME '12:20'),
-- Pedido 8
(25, 8,  1, 3,  NULL, (CURRENT_DATE - 3) + TIME '12:30'),
(26, 8,  2, 2,  NULL, (CURRENT_DATE - 3) + TIME '12:40'),
(27, 8,  3, 2,  NULL, (CURRENT_DATE - 3) + TIME '13:05'),
(28, 8,  4, 2,  NULL, (CURRENT_DATE - 3) + TIME '13:18'),
-- Pedido 9 (cancelado por el comensal)
(29, 9,  1, 9,  NULL, (CURRENT_DATE - 3) + TIME '15:00'),
(30, 9,  5, 9,  'Me equivoqué de pedido.', (CURRENT_DATE - 3) + TIME '15:10'),
-- Pedido 10 (Sabor Criollo)
(31, 10, 1, 8,  NULL, (CURRENT_DATE - 3) + TIME '13:00'),
(32, 10, 2, 5,  NULL, (CURRENT_DATE - 3) + TIME '13:10'),
(33, 10, 3, 5,  NULL, (CURRENT_DATE - 3) + TIME '13:35'),
(34, 10, 4, 5,  NULL, (CURRENT_DATE - 3) + TIME '13:50'),
-- Pedido 11
(35, 11, 1, 8,  NULL, (CURRENT_DATE - 2) + TIME '09:40'),
(36, 11, 2, 2,  NULL, (CURRENT_DATE - 2) + TIME '09:45'),
(37, 11, 3, 2,  NULL, (CURRENT_DATE - 2) + TIME '10:05'),
(38, 11, 4, 2,  NULL, (CURRENT_DATE - 2) + TIME '10:16'),
-- Pedido 12
(39, 12, 1, 9,  NULL, (CURRENT_DATE - 2) + TIME '13:50'),
(40, 12, 2, 2,  NULL, (CURRENT_DATE - 2) + TIME '13:55'),
(41, 12, 3, 2,  NULL, (CURRENT_DATE - 2) + TIME '14:20'),
(42, 12, 4, 2,  NULL, (CURRENT_DATE - 2) + TIME '14:33'),
-- Pedido 13 (rechazado por agotado)
(43, 13, 1, 10, NULL, (CURRENT_DATE - 1) + TIME '12:20'),
(44, 13, 6, 2,  'Productos agotados: sándwich de pollo deshilachado y jugo surtido.', (CURRENT_DATE - 1) + TIME '12:25'),
-- Pedido 14
(45, 14, 1, 8,  NULL, (CURRENT_DATE - 1) + TIME '16:10'),
(46, 14, 2, 2,  NULL, (CURRENT_DATE - 1) + TIME '16:15'),
(47, 14, 3, 2,  NULL, (CURRENT_DATE - 1) + TIME '16:35'),
(48, 14, 4, 2,  NULL, (CURRENT_DATE - 1) + TIME '16:47'),
-- HOY: pedido 15 (recibido)
(49, 15, 1, 3,  NULL, NOW() - INTERVAL '10 minutes'),
-- pedido 16 (en preparación)
(50, 16, 1, 8,  NULL, NOW() - INTERVAL '25 minutes'),
(51, 16, 2, 2,  NULL, NOW() - INTERVAL '20 minutes'),
-- pedido 17 (listo)
(52, 17, 1, 9,  NULL, NOW() - INTERVAL '50 minutes'),
(53, 17, 2, 2,  NULL, NOW() - INTERVAL '45 minutes'),
(54, 17, 3, 2,  NULL, NOW() - INTERVAL '10 minutes'),
-- pedido 18 (recibido)
(55, 18, 1, 10, NULL, NOW() - INTERVAL '5 minutes'),
-- pedido 19 (en preparación)
(56, 19, 1, 12, NULL, NOW() - INTERVAL '35 minutes'),
(57, 19, 2, 2,  NULL, NOW() - INTERVAL '30 minutes'),
-- pedido 20 (listo)
(58, 20, 1, 3,  NULL, NOW() - INTERVAL '40 minutes'),
(59, 20, 2, 2,  NULL, NOW() - INTERVAL '35 minutes'),
(60, 20, 3, 2,  NULL, NOW() - INTERVAL '8 minutes');

SELECT setval(pg_get_serial_sequence('order_status_history', 'id'), (SELECT MAX(id) FROM order_status_history));


-- 8. VALORACIONES (solo de pedidos entregados)
-- El pedido 14 (Valeria) queda sin valorar, para probar el flujo de "valorar pedido".

INSERT INTO venue_reviews (id, order_id, diner_id, venue_id, score, comment, created, updated) VALUES
(1, 1,  1, 1, 5, 'Excelente atención y el pedido estuvo listo justo a tiempo.',        (CURRENT_DATE - 8) + TIME '20:00', (CURRENT_DATE - 8) + TIME '20:00'),
(2, 2,  7, 1, 3, 'La comida estuvo rica, pero tuve que esperar unos minutos más.',     (CURRENT_DATE - 8) + TIME '14:00', (CURRENT_DATE - 8) + TIME '14:00'),
(3, 4,  6, 1, 4, 'Todo llegó caliente y con buen sabor.',                              (CURRENT_DATE - 5) + TIME '12:00', (CURRENT_DATE - 5) + TIME '12:00'),
(4, 5,  1, 2, 4, 'Buen menú criollo y a buen precio.',                                 (CURRENT_DATE - 5) + TIME '15:00', (CURRENT_DATE - 5) + TIME '15:00'),
(5, 6,  4, 1, 2, 'El café estaba tibio y me faltó la servilleta del pan.',             (CURRENT_DATE - 4) + TIME '10:00', (CURRENT_DATE - 4) + TIME '10:00'),
(6, 8,  1, 1, 5, 'El menú ejecutivo es lo mejor para el almuerzo.',                    (CURRENT_DATE - 3) + TIME '19:00', (CURRENT_DATE - 3) + TIME '19:00'),
(7, 10, 2, 2, 1, 'Demoraron mucho y el lomo llegó frío.',                              (CURRENT_DATE - 3) + TIME '15:00', (CURRENT_DATE - 3) + TIME '15:00'),
(8, 11, 2, 1, 4, 'Buen desayuno, rápido y bien atendido.',                             (CURRENT_DATE - 2) + TIME '11:00', (CURRENT_DATE - 2) + TIME '11:00'),
(9, 12, 3, 1, 5, 'Muy buena opción ligera y la atención fue muy amable.',              (CURRENT_DATE - 2) + TIME '16:00', (CURRENT_DATE - 2) + TIME '16:00');

INSERT INTO product_reviews (id, venue_review_id, order_item_id, product_id, diner_id, score, comment, created, updated) VALUES
(1,  1, 1,  11, 1, 5, 'El pan francés con tocino queda perfecto.',      (CURRENT_DATE - 8) + TIME '20:00', (CURRENT_DATE - 8) + TIME '20:00'),
(2,  1, 2,  2,  1, 4, 'Buen cappuccino, la leche bien espumada.',       (CURRENT_DATE - 8) + TIME '20:00', (CURRENT_DATE - 8) + TIME '20:00'),
(3,  2, 3,  24, 7, 3, 'Buena hamburguesa, pero algo seca.',             (CURRENT_DATE - 8) + TIME '14:00', (CURRENT_DATE - 8) + TIME '14:00'),
(4,  3, 5,  15, 6, 5, 'La mejor empanada de carne del campus.',         (CURRENT_DATE - 5) + TIME '12:00', (CURRENT_DATE - 5) + TIME '12:00'),
(5,  4, 7,  29, 1, 4, 'Cremoso y bien servido.',                        (CURRENT_DATE - 5) + TIME '15:00', (CURRENT_DATE - 5) + TIME '15:00'),
(6,  5, 9,  1,  4, 2, 'Llegó tibio.',                                   (CURRENT_DATE - 4) + TIME '10:00', (CURRENT_DATE - 4) + TIME '10:00'),
(7,  6, 12, 22, 1, 5, 'Buena porción, con sopa y bebida incluidas.',    (CURRENT_DATE - 3) + TIME '19:00', (CURRENT_DATE - 3) + TIME '19:00'),
(8,  7, 15, 28, 2, 1, 'Llegó frío y con poco lomo.',                    (CURRENT_DATE - 3) + TIME '15:00', (CURRENT_DATE - 3) + TIME '15:00'),
(9,  8, 17, 14, 2, 4, 'Clásico y bien preparado.',                      (CURRENT_DATE - 2) + TIME '11:00', (CURRENT_DATE - 2) + TIME '11:00'),
(10, 8, 19, 18, 2, 5, 'Súper húmedo, repetiría.',                       (CURRENT_DATE - 2) + TIME '11:00', (CURRENT_DATE - 2) + TIME '11:00'),
(11, 9, 20, 23, 3, 4, 'Ligero y rico, una buena opción saludable.',     (CURRENT_DATE - 2) + TIME '16:00', (CURRENT_DATE - 2) + TIME '16:00');

SELECT setval(pg_get_serial_sequence('venue_reviews', 'id'), (SELECT MAX(id) FROM venue_reviews));
SELECT setval(pg_get_serial_sequence('product_reviews', 'id'), (SELECT MAX(id) FROM product_reviews));


-- 9. LOGS Y BLOQUEOS

INSERT INTO logs (id, user_id, description, created) VALUES
(1,  3,  'Registro de nuevo comensal',                                   (CURRENT_DATE - 10) + TIME '09:00'),
(2,  11, 'Registro de nuevo comensal (pendiente de verificación)',       (CURRENT_DATE - 9)  + TIME '17:30'),
(3,  1,  'Inicio de sesión como administrador',                          (CURRENT_DATE - 8)  + TIME '08:00'),
(4,  2,  'Inicio de sesión como local',                                  (CURRENT_DATE - 8)  + TIME '07:35'),
(5,  1,  'Usuario luis.ramirez@aloe.ulima.edu.pe desbloqueado',          (CURRENT_DATE - 15) + TIME '11:00'),
(6,  5,  'Actualización del horario de atención de Sabor Criollo',       (CURRENT_DATE - 7)  + TIME '10:00'),
(7,  2,  'Pedido PED-4710 rechazado por falta de stock',                 (CURRENT_DATE - 1)  + TIME '12:25'),
(8,  4,  'Usuario pedro.vargas@aloe.ulima.edu.pe bloqueado',             (CURRENT_DATE - 2)  + TIME '10:00'),
(9,  2,  'Producto marcado como agotado: Jugo surtido',                  CURRENT_DATE + TIME '08:00'),
(10, 2,  'Producto marcado como agotado: Sándwich de pollo deshilachado',CURRENT_DATE + TIME '08:01'),
(11, 2,  'Producto marcado como agotado: Gelatina de fresa',             CURRENT_DATE + TIME '08:02'),
(12, 3,  'Pedido PED-4712 creado',                                       NOW() - INTERVAL '10 minutes');

INSERT INTO user_blocks (id, user_id, admin_id, reason, is_active, created, lifted_at) VALUES
(1, 13, 4, 'Reportes de comportamiento inadecuado con el personal del local.', TRUE,  (CURRENT_DATE - 2)  + TIME '10:00', NULL),
(2, 11, 1, 'Comentarios ofensivos en una valoración.',                         FALSE, (CURRENT_DATE - 20) + TIME '09:00', (CURRENT_DATE - 15) + TIME '11:00');

SELECT setval(pg_get_serial_sequence('logs', 'id'), (SELECT MAX(id) FROM logs));
SELECT setval(pg_get_serial_sequence('user_blocks', 'id'), (SELECT MAX(id) FROM user_blocks));


-- migrate:down

TRUNCATE TABLE
  user_blocks,
  logs,
  product_reviews,
  venue_reviews,
  order_status_history,
  order_item_options,
  order_items,
  orders,
  product_options,
  product_option_groups,
  products,
  categories,
  venue_schedules,
  venue_photos,
  venues,
  diners,
  users,
  order_statuses,
  product_availabilities,
  venue_statuses,
  campus_sites,
  profiles
RESTART IDENTITY CASCADE;