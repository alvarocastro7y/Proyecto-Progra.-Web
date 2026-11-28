// src/entries/local/local.jsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, useNavigate } from 'react-router-dom';
import LocalLayout from '../../layouts/LocalLayout';
import PerfilLocal from '../../pages/local/PerfilLocal';
import EditarPerfil from '../../pages/local/EditarPerfil';
import SeccionPendiente from '../../pages/local/SeccionPendiente';
import HorarioAtencion from '../../pages/local/HorarioAtencion';
import MiCarta from '../../pages/local/MiCarta';
import NuevoProducto from '../../pages/local/NuevoProducto';
import Bandeja from '../../pages/local/Bandeja';
import DetallePedido from '../../pages/local/DetallePedido';
import EntregaCodigo from '../../pages/local/EntregaCodigo';
import ResumenDia from '../../pages/local/ResumenDia';
import OpcionesAgregados from '../../pages/local/OpcionesAgregados';
import AgotadosDelDia from '../../pages/local/AgotadosDelDia';
import ResenasLocal from '../../pages/local/ResenasLocal';
import { RUTAS } from '../../data/pedidosTienda';
import { SECCIONES_LOCAL } from '../../routes/localRoutes';
import './local.css';

const PREFIJO = '/local/';
const rel = (ruta) => ruta.slice(PREFIJO.length);

const RUTAS_PROPIAS = [
  'perfil', 'perfil/editar', 'horario', 'carta', 'carta/nuevo', 'opciones', 'agotados', 'resenas',
  rel(RUTAS.bandeja), rel(RUTAS.entrega), rel(RUTAS.resumen),
]; 

function NotFoundLocal() {
  const navigate = useNavigate();
  return (
    <section>
      <h1>Página no encontrada</h1>
      <button type="button" onClick={() => navigate('/local')}>
        Volver al perfil del local
      </button>
    </section>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/local" element={<LocalLayout />}>
          <Route index element={<PerfilLocal />} />
          <Route path="perfil" element={<PerfilLocal />} />
          <Route path="perfil/editar" element={<EditarPerfil />} />
          <Route path="horario" element={<HorarioAtencion />} />
          <Route path="carta" element={<MiCarta />} />
          <Route path="carta/nuevo" element={<NuevoProducto />} />
          <Route path="carta/:id/editar" element={<NuevoProducto />} />
          <Route path="opciones" element={<OpcionesAgregados />} />
          <Route path="agotados" element={<AgotadosDelDia />} />
          <Route path="resenas" element={<ResenasLocal />} />
          <Route path={rel(RUTAS.bandeja)} element={<Bandeja />} />
          <Route path={`${rel(RUTAS.bandeja)}/:codigo`} element={<DetallePedido />} />
          <Route path={rel(RUTAS.entrega)} element={<EntregaCodigo />} />
          <Route path={rel(RUTAS.resumen)} element={<ResumenDia />} />
          {SECCIONES_LOCAL.filter(item => !RUTAS_PROPIAS.includes(rel(item.ruta)) && item.id !== 'editar').map(item => (
            <Route
              key={item.id}
              path={item.ruta.slice('/local/'.length)}
              element={<SeccionPendiente titulo={item.titulo} />}
            />
          ))}
          <Route path="*" element={<NotFoundLocal />} />
        </Route>
        <Route path="*" element={<NotFoundLocal />} />
      </Routes>
    </BrowserRouter>
  );
}

const container = document.getElementById('root');
if (container) {
  ReactDOM.createRoot(container).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}
