import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCarrito } from '../../context/CarritoContext';
import { soles } from '../../data/catalogo';
import { FotoProducto, EstadoVacioCatalogo, rutaCarta, rutaProducto, ConfirmacionCatalogo } from '../../widgets/Catalogo';
import { MAX_NOTA } from '../../helpers/carrito';

export function AlertasCarrito() {
  const { lineas, catalogo } = useCarrito();
  if (catalogo.cargando || catalogo.error) return null;
  const afectadas = lineas.filter(item => item.errores.length);
  if (!afectadas.length) return null;
  return <div className="hu3-contenedor hu3-alerta" role="alert"><strong>Tu carrito necesita una revisión.</strong> {afectadas.map(item => item.producto?.nombre || 'Producto retirado').join(', ')}: hay productos agotados, retirados u opciones que cambiaron. <Link to="/comensal/carrito">Revisar carrito</Link></div>;
}

export default function Carrito() {
  const carrito = useCarrito();
  const navigate = useNavigate();
  const [confirmacion, setConfirmacion] = useState(null);
  const [error, setError] = useState('');
  const local = carrito.lineas[0]?.local;
  if (carrito.catalogo.cargando) return <div className="hu3-contenedor" role="status">Actualizando carrito…</div>;
  if (carrito.catalogo.error) return <div className="hu3-contenedor hu3-error" role="alert">No se pudo verificar el carrito: {carrito.catalogo.error}</div>;
  if (!carrito.items.length) return <div className="hu3-contenedor"><h1>Tu carrito</h1><EstadoVacioCatalogo titulo="Tu carrito está vacío"><p>Explora los locales del campus y añade tu primer producto.</p><Link className="hu3-btn" to="/comensal/locales">Explorar locales</Link></EstadoVacioCatalogo></div>;
  const continuar = () => {
    if (!carrito.prepararConfirmacion()) return setError('No se puede continuar. Revisa la disponibilidad y las opciones de tus productos.');
    navigate('/comensal/confirmar');
  };
  return <section className="hu3-contenedor">
    <div className="hu3-miga"><Link to="/comensal/locales">Locales</Link> › Carrito</div>
    <div className="hu3-titulo"><div><h1>Tu carrito</h1><p>{local?.nombre || 'Local no disponible'} · {carrito.cantidad} unidades</p></div><button type="button" className="hu3-texto-btn" onClick={() => setConfirmacion({ titulo: '¿Vaciar el carrito?', texto: 'Se quitarán todos los productos y sus notas.', accion: carrito.vaciar })}>Vaciar carrito</button></div>
    <div className="hu3-carrito-layout"><div className="hu3-lista-carrito">
      {carrito.lineas.map(item => <article className="hu3-linea" key={item.key}>
        <div className="hu3-linea-superior"><FotoProducto producto={item.producto || { nombre: 'Producto retirado' }} /><div className="hu3-crecer">
          <h2>{item.producto && !item.producto.retirado ? <Link to={rutaProducto(item.producto, false)}>{item.producto.nombre}</Link> : 'Producto retirado'}</h2>
          {item.opciones.map(opcion => <p className="hu3-opcion-resumen" key={`${opcion.grupo}-${opcion.nombre}`}>{opcion.grupo}: {opcion.nombre}{opcion.precio ? ` (+ ${soles(opcion.precio)})` : ''}</p>)}
          <p>{soles(item.unitario)} por unidad</p>
        </div><strong>{soles(item.importe)}</strong></div>
        {item.errores.length > 0 && <ul className="hu3-alerta">{item.errores.map((texto, i) => <li key={i}>{texto}</li>)}</ul>}
        <div className="hu3-fila hu3-ajustes">
          <label className="hu3-campo">Cantidad<input className="hu3-cantidad" type="number" min="1" max="99" step="1" value={item.cantidad} onChange={e => carrito.cambiarCantidad(item.key, Number(e.target.value))} /></label>
          <label className="hu3-campo hu3-crecer">Nota para {item.producto?.nombre || 'este producto'}<textarea rows="2" maxLength={MAX_NOTA} value={item.nota} onChange={e => carrito.cambiarNota(item.key, e.target.value)} /><small>{item.nota.length}/{MAX_NOTA}</small></label>
          <button type="button" className="hu3-texto-btn" aria-label={`Quitar ${item.producto?.nombre || 'producto'}`} onClick={() => setConfirmacion({ titulo: '¿Quitar este producto?', texto: item.producto?.nombre || 'Producto retirado', accion: () => carrito.quitar(item.key) })}>Quitar</button>
        </div>
      </article>)}
    </div><aside className="hu3-resumen"><h2>Resumen</h2><p>{local?.nombre}</p><div className="hu3-fila"><span>Unidades</span><strong>{carrito.cantidad}</strong></div><div className="hu3-fila hu3-total"><span>Subtotal</span><strong>{soles(carrito.subtotal)}</strong></div><p>El pago se realiza en el punto de recojo.</p>
      {carrito.errores.length > 0 && <p className="hu3-error">Resuelve los avisos del carrito para continuar.</p>}
      {error && <p className="hu3-error" role="alert">{error}</p>}
      <button className="hu3-btn" type="button" disabled={carrito.errores.length > 0} onClick={continuar}>Continuar a confirmar</button>
      <Link className="hu3-btn secundario" to={local ? rutaCarta(local.id, false) : '/comensal/locales'}>Seguir eligiendo</Link>
    </aside></div>
    {confirmacion && <ConfirmacionCatalogo titulo={confirmacion.titulo} confirmar="Sí, quitar" onCancelar={() => setConfirmacion(null)} onConfirmar={() => { confirmacion.accion(); setConfirmacion(null); }}><p>{confirmacion.texto}</p></ConfirmacionCatalogo>}
  </section>;
}
