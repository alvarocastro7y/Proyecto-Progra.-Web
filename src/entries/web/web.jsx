// src\entries\web\web.jsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';
import '@fortawesome/fontawesome-free/css/all.min.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import './catalogo.css';
import './web.css';
import ListadoLocales from '../../pages/comensal/ListaLocales';
import CartaLocal from '../../pages/comensal/CartaLocal';
import DetalleProducto from '../../pages/comensal/DetalleProducto';
import { MarcoCatalogo } from '../../widgets/Catalogo';
import SeccionPendiente from '../../pages/web/SeccionPendiente'
import { SECCIONES_WEB } from '../../routes/webRoutes'

// Pantallas ya construidas: { idDeLaSeccion: <Componente /> }.
// Las que no estén aquí muestran SeccionPendiente.
// Ejemplo: locales: <ListadoLocales soloLectura />,
const PANTALLAS = {
  locales: <ListadoLocales publico />, carta: <CartaLocal publico />, producto: <DetalleProducto publico />,
};

function NotFound() {
  return (
    <div className="container py-5 text-center">
      <h1 className="h3">Página no encontrada</h1>
      <p>
        El enlace no existe o la página fue retirada.
      </p>
      <a href="/" className="btn btn-success">
        Volver al inicio
      </a>
    </div>
  )
}

export function App() {
  return (
    <Routes>
      <Route element={<MarcoCatalogo />}>
      {SECCIONES_WEB.map(item => (
        <Route
          key={item.id}
          path={item.ruta}
          element={PANTALLAS[item.id] || <SeccionPendiente titulo={item.titulo} />}
        />
      ))}
      <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

const container = typeof document !== 'undefined' ? document.getElementById('root') : null;
if (container) {
  ReactDOM.createRoot(container).render(<React.StrictMode><BrowserRouter><App /></BrowserRouter></React.StrictMode>);
}
