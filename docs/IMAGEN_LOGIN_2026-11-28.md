# Tamaño de la imagen del inicio de sesión — 28 de noviembre de 2026

- `public/assets/css/coffeebreak.css`: la portada del panel izquierdo usa el ancho disponible y proporción 3:2 en lugar de una altura fija de 190 px. La regla general de imágenes del sitio conserva `object-fit: cover`, de modo que la foto cuadrada se recorta sin deformarse.
- `views/website/login.ejs`: se retiraron los atributos de tamaño fijo de la foto para que el CSS controle su presentación.
- No se cambió el archivo de imagen, el formulario ni otras páginas.
