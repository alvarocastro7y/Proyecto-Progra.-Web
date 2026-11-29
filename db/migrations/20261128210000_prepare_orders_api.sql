-- migrate:up
-- Evita dos pedidos con el mismo código, incluidos los pedidos sembrados.
CREATE UNIQUE INDEX orders_code_unique ON orders (code);

-- Una secuencia separada conserva los códigos PED- ya usados en el seed.
CREATE SEQUENCE order_code_seq;
SELECT setval('order_code_seq', GREATEST(
  5000,
  COALESCE((SELECT MAX(substring(code FROM '^PED-([0-9]+)$')::bigint) FROM orders), 0)
), true);

-- El panel del local ya contempla este estado; faltaba en SQL.
INSERT INTO order_statuses (name)
SELECT 'No recogido'
WHERE NOT EXISTS (SELECT 1 FROM order_statuses WHERE lower(name) = 'no recogido');

-- migrate:down
-- Mantener el estado si ya hay pedidos o historial que lo referencian.
DELETE FROM order_statuses s
WHERE lower(s.name) = 'no recogido'
  AND NOT EXISTS (SELECT 1 FROM orders o WHERE o.order_status_id = s.id)
  AND NOT EXISTS (SELECT 1 FROM order_status_history h WHERE h.order_status_id = s.id);
DROP SEQUENCE IF EXISTS order_code_seq;
DROP INDEX IF EXISTS orders_code_unique;
