// server.js
import express from 'express';
import 'dotenv/config';
import bootstrap from './configs/bootstrap.js';

const app = express();

// Inicializa toda la app
bootstrap(app);

// Levanta el servidor
const PORT = process.env.PORT || 3000;
// En Express 5 el error llega como parámetro del callback (no se lanza):
// sin este if, se imprimía "Servidor corriendo" aunque el servidor no arrancara.
app.listen(PORT, (error) => {
  if (error) {
    console.error(`No se pudo iniciar el servidor en el puerto ${PORT}: ${error.message}`);
    if (error.code === 'EADDRINUSE') {
      console.error(`El puerto ${PORT} ya está en uso: cierra la otra terminal donde corre el proyecto o cambia PORT en el archivo .env`);
    }
    process.exit(1);
  }
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});