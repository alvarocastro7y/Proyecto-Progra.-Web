import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { soles, descripcionProducto, minutosProducto } from '../data/catalogo';
import { useCarrito } from '../context/CarritoContext';

// Componentes pequeños compartidos por las pantallas del catálogo.
export const rutaCarta = (id, publico) => `${publico ? '' : '/comensal'}/locales/${id}`;
export const rutaProducto = (producto, publico) => `${rutaCarta(producto.idLocal, publico)}/productos/${producto.id}`;

export function EstadoVacioCatalogo({ titulo, children }) {
  return <section className="hu3-vacio"><h2>{titulo}</h2><div>{children}</div></section>;
}

export function FotoProducto({ producto, grande = false }) {
  const [errorFoto, setErrorFoto] = useState(false);
  useEffect(() => setErrorFoto(false), [producto.foto]);
  return producto.foto && !errorFoto
    ? <img className={`hu3-foto ${grande ? 'grande' : ''}`} src={producto.foto} alt={producto.nombre} onError={() => setErrorFoto(true)} />
    : <div className={`hu3-sin-foto ${grande ? 'grande' : ''}`} aria-label={`Sin fotografía: ${producto.nombre}`}><span aria-hidden="true">☕</span><small>{producto.nombre}</small></div>;
}

export function TarjetaProducto({ producto, publico }) {
  return <article className="hu3-producto">
    <FotoProducto producto={producto} />
    <div className="hu3-producto-info">
      <div className="hu3-fila"><span className={`hu3-badge ${producto.disponible ? '' : 'cerrado'}`}>{producto.disponible ? 'Disponible' : 'Agotado del día'}</span><small>{minutosProducto(producto)} min</small></div>
      <h3><Link to={rutaProducto(producto, publico)}>{producto.nombre}</Link></h3>
      <p>{descripcionProducto(producto)}</p>
      <div className="hu3-fila"><strong>{soles(producto.precio)}</strong><Link className="hu3-btn secundario" to={rutaProducto(producto, publico)}>Ver detalle</Link></div>
    </div>
  </article>;
}

// Confirmación reutilizada al quitar productos o cambiar de local.
export function ConfirmacionCatalogo({ titulo, children, confirmar = 'Confirmar', onConfirmar, onCancelar }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialogo = ref.current;
    dialogo.showModal();
    return () => dialogo.close();
  }, []);
  return <dialog className="hu3-dialogo" ref={ref} aria-labelledby="hu3-dialogo-titulo" onCancel={e => { e.preventDefault(); onCancelar(); }} onClick={e => { if (e.target === e.currentTarget) onCancelar(); }}>
    <div className="hu3-dialogo-cuerpo"><h2 id="hu3-dialogo-titulo">{titulo}</h2>{children}<div className="hu3-acciones"><button type="button" className="hu3-btn secundario" onClick={onCancelar} autoFocus>Cancelar</button><button type="button" className="hu3-btn" onClick={onConfirmar}>{confirmar}</button></div></div>
  </dialog>;
}

// Contenedor de las rutas e integración con la cabecera EJS.
export function MarcoCatalogo({ children }) {
  const [sinEspacio, setSinEspacio] = useState(false);
  useEffect(() => {
    const avisar = () => setSinEspacio(true);
    window.addEventListener('campuspide:sin-espacio', avisar);
    return () => window.removeEventListener('campuspide:sin-espacio', avisar);
  }, []);
  return <div className="hu3">
    {children}
    {sinEspacio && <div className="hu3-alerta" role="alert">El navegador no pudo guardar los cambios. Libera espacio para conservarlos al recargar.</div>}
    <Outlet />
  </div>;
}

export function CabeceraCarrito() {
  const { cantidad, catalogo, items } = useCarrito();
  const { pathname } = useLocation();
  const id = Number(pathname.match(/\/locales\/(\d+)/)?.[1] ?? items[0]?.idLocal);
  const local = catalogo.locales.find(item => item.id === id);
  const destinoContador = typeof document !== 'undefined' ? document.getElementById('hu3-carrito-contador') : null;
  const destinoLocal = typeof document !== 'undefined' ? document.getElementById('hu3-local-activo') : null;
  return <>
    {destinoContador && createPortal(cantidad ? <span className="cbn-cart-count" aria-label={`${cantidad} unidades en el carrito`}>{cantidad}</span> : null, destinoContador)}
    {destinoLocal && createPortal(local?.nombre || 'Elegir local', destinoLocal)}
  </>;
}
