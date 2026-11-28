-- migrate:up
-- Completa solo las fotos faltantes; conserva cualquier foto subida después por el encargado.
UPDATE products
SET picture_url = '/assets/img/productos/empanada-pollo.png'
WHERE id = 16 AND name = 'Empanada de pollo' AND picture_url IS NULL;

UPDATE products
SET picture_url = '/assets/img/productos/empanada-queso.png'
WHERE id = 17 AND name = 'Empanada de queso' AND picture_url IS NULL;

-- migrate:down
UPDATE products SET picture_url = NULL
WHERE id = 16 AND name = 'Empanada de pollo'
  AND picture_url = '/assets/img/productos/empanada-pollo.png';

UPDATE products SET picture_url = NULL
WHERE id = 17 AND name = 'Empanada de queso'
  AND picture_url = '/assets/img/productos/empanada-queso.png';
