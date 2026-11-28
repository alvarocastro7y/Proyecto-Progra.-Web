// src/layouts/LocalLayout.jsx
import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import NavbarLocal from '../partials/NavbarLocal';
import SidebarLocal from '../partials/SidebarLocal';
import FooterLocal from '../partials/FooterLocal';
import Avisos from '../widgets/Avisos';
import { cargarLocalActivo, useSesionLocal } from '../data/estadoLocal';

export default function LocalLayout() {
  const sesion = useSesionLocal();

  // El local del encargado se pide a la API una sola vez al abrir el panel.
  useEffect(() => { cargarLocalActivo(); }, []);

  if (!sesion.listo) {
    return (
      <div className="page-head" role="status">
        {sesion.error ? (
          <div>
            <p>No se pudo cargar tu local: {sesion.error}</p>
            <button type="button" className="btn-edit" onClick={cargarLocalActivo}>Reintentar</button>
          </div>
        ) : 'Cargando tu local…'}
      </div>
    );
  }

  return (
    <div className="app">
      <NavbarLocal />
      <div className="body">
        <SidebarLocal />
        <main className="main">
          <Outlet />
        </main>
      </div>
      <FooterLocal />
      <Avisos />
    </div>
  );
}
