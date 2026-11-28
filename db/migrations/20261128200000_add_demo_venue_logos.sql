-- migrate:up
-- Completa únicamente los logotipos vacíos de los cuatro locales restaurados.
UPDATE venues SET logo_url = '/assets/img/logos/cafeteria-central.svg'
WHERE id = 1 AND business_name = 'Cafetería Central' AND logo_url IS NULL;
UPDATE venues SET logo_url = '/assets/img/logos/sangucheria-pabellon-e.svg'
WHERE id = 2 AND business_name = 'Sanguchería pabellón E' AND logo_url IS NULL;
UPDATE venues SET logo_url = '/assets/img/logos/cafe-biblioteca.svg'
WHERE id = 3 AND business_name = 'Café de Biblioteca' AND logo_url IS NULL;
UPDATE venues SET logo_url = '/assets/img/logos/jugueria-la-fuente.svg'
WHERE id = 4 AND business_name = 'Juguería La Fuente' AND logo_url IS NULL;

-- migrate:down
UPDATE venues SET logo_url = NULL
WHERE id = 1 AND logo_url = '/assets/img/logos/cafeteria-central.svg';
UPDATE venues SET logo_url = NULL
WHERE id = 2 AND logo_url = '/assets/img/logos/sangucheria-pabellon-e.svg';
UPDATE venues SET logo_url = NULL
WHERE id = 3 AND logo_url = '/assets/img/logos/cafe-biblioteca.svg';
UPDATE venues SET logo_url = NULL
WHERE id = 4 AND logo_url = '/assets/img/logos/jugueria-la-fuente.svg';
