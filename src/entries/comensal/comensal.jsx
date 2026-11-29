// src\entries\comensal\comensal.jsx
import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { CarritoProvider } from '../../context/CarritoContext';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import './comensal.css';
import './pedidos.css';
// El layout EJS ya carga web.css, que incluye los estilos comunes y del catálogo.
import ListadoLocales from '../../pages/comensal/ListaLocales';
import CartaLocal from '../../pages/comensal/CartaLocal';
import DetalleProducto from '../../pages/comensal/DetalleProducto';
import Carrito, { AlertasCarrito } from '../../pages/comensal/Carrito';
import ConfirmarPedido from '../../pages/comensal/ConfirmarPedido';
import MisPedidos from '../../pages/comensal/MisPedidos';
import HistorialPedidos from '../../pages/comensal/HistorialPedidos';
import DetallePedido from '../../pages/comensal/DetallePedido';
import CalificarPedido from '../../pages/comensal/CalificarPedido';
import MisCalificaciones from '../../pages/comensal/MisCalificaciones';
import { MarcoCatalogo, CabeceraCarrito } from '../../widgets/Catalogo';
import SeccionPendiente from '../../pages/comensal/SeccionPendiente'
import { SECCIONES_COMENSAL, rutaComensal } from '../../routes/comensalRoutes'

const PREFIJO = '/comensal/';
const rel = (ruta) => ruta.slice(PREFIJO.length);

// Pantallas ya construidas: { idDeLaSeccion: <Componente /> }.
// Las que no estén aquí muestran SeccionPendiente.
// Ejemplo: locales: <ListadoLocales />,
const PANTALLAS = {
  locales: <ListadoLocales />, carta: <CartaLocal />, producto: <DetalleProducto />, carrito: <Carrito />,
  confirmar: <ConfirmarPedido />, pedidos: <MisPedidos />,
  historial: <HistorialPedidos />, detallePedido: <DetallePedido />,
  calificar: <CalificarPedido />, calificaciones: <MisCalificaciones />,
};

function NotFound() {
  return (
    <div className="container py-5 text-center">
      <h1 className="h3">Página no encontrada</h1>
      <p>
        El enlace no existe o la página fue retirada.
      </p>
      <a href={rutaComensal('locales')} className="btn btn-success">
        Volver a los locales
      </a>
    </div>
  )
}

// Comprueba el estado mientras el comensal mantiene abierta esta página.
function AvisoEstadoCuenta() {
  const [estado, setEstado] = useState(null);

  useEffect(() => {
    let vigente = true;
    const revisar = async () => {
      try {
        const respuesta = await fetch('/api/v1/sessions', { credentials: 'same-origin', cache: 'no-store' });
        const datos = await respuesta.json();
        if (vigente && datos.error === 'ACCOUNT_BLOCKED') setEstado('bloqueada');
        else if (vigente && !respuesta.ok && ['SESSION_EXPIRED', 'SESSION_NOT_FOUND'].includes(datos.error)) setEstado('vencida');
      } catch {
        // Una desconexión temporal no implica que la cuenta esté bloqueada.
      }
    };
    revisar();
    const intervalo = window.setInterval(revisar, 5000);
    const alVolver = () => { if (document.visibilityState === 'visible') revisar(); };
    document.addEventListener('visibilitychange', alVolver);
    return () => { vigente = false; window.clearInterval(intervalo); document.removeEventListener('visibilitychange', alVolver); };
  }, []);

  if (!estado) return null;
  return <div className="cb-account-overlay"><section className="cb-account-alert" role="alert" aria-live="assertive">
    <span className="cb-account-alert-icon" aria-hidden="true">!</span>
    <h2>{estado === 'bloqueada' ? 'Tu cuenta ha sido bloqueada' : 'Tu sesión ha terminado'}</h2>
    <p>{estado === 'bloqueada' ? 'Ya no puedes continuar usando tu cuenta. Solicita al administrador que la reactive.' : 'Inicia sesión de nuevo para continuar.'}</p>
    <a href="/sign-out">Ir al inicio de sesión</a>
  </section></div>;
}

export function App() {
  return (
    <><AvisoEstadoCuenta /><Routes>
      <Route path="/comensal" element={<MarcoCatalogo><CabeceraCarrito /><AlertasCarrito /></MarcoCatalogo>}>
        <Route index element={<Navigate to={rutaComensal('locales')} replace />} />
        {SECCIONES_COMENSAL.map(item => (
          <Route
            key={item.id}
            path={rel(item.ruta)}
            element={PANTALLAS[item.id] || <SeccionPendiente titulo={item.titulo} />}
          />
        ))}
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes></>
  )
}

const container = typeof document !== 'undefined' ? document.getElementById('root') : null;
if (container) {
  ReactDOM.createRoot(container).render(<React.StrictMode><CarritoProvider usuarioId={container.dataset.usuarioId || 'demo'}><BrowserRouter><App /></BrowserRouter></CarritoProvider></React.StrictMode>);
}
