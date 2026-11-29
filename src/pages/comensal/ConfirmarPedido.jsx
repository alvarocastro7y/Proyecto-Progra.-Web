// src/pages/comensal/ConfirmarPedido.jsx
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCarrito } from '../../context/CarritoContext';
import { soles } from '../../data/catalogo';
import { franjasRecojo } from '../../data/pedidosComensal';
import { confirmarPedidoApi } from '../../data/pedidosApi';
import { evaluarCarrito } from '../../helpers/carrito';

export default function ConfirmarPedido() {
  const carrito = useCarrito();
  const navigate = useNavigate();
  const [hora, setHora] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const local = carrito.lineas[0]?.local;
  const franjas = franjasRecojo(local);

  if (carrito.catalogo.cargando) return <section className="hu3-contenedor" role="status">Verificando pedido…</section>;
  if (carrito.catalogo.error) return <section className="hu3-contenedor hu3-error" role="alert">No se pudo verificar el pedido: {carrito.catalogo.error}</section>;

  if (!carrito.items.length) {
    return <section className="hu3-contenedor hu4-pagina">
      <h1>Confirmar pedido</h1>
      <div className="hu4-vacio"><p>Tu carrito está vacío.</p><Link className="hu3-btn" to="/comensal/locales">Ver locales</Link></div>
    </section>;
  }

  const confirmar = async () => {
    if (enviando) return;
    setError('');
    const lineas = evaluarCarrito(carrito.items, carrito.catalogo);
    if (lineas.some(item => item.errores.length)) {
      setError('Algunos productos o el local cambiaron. Revisa el carrito antes de continuar.');
      return;
    }
    if (!franjasRecojo(local).includes(hora)) {
      setError('Elige una hora de recojo disponible.');
      return;
    }
    setEnviando(true);
    try {
      const pedido = await confirmarPedidoApi(local, lineas, carrito.catalogo.grupos, hora);
      carrito.vaciar();
      navigate(`/comensal/pedidos/${pedido.code}`, { state: { recienCreado: true } });
    } catch (fallo) {
      setError(fallo.message || 'No se pudo confirmar el pedido. Inténtalo de nuevo.');
    } finally {
      setEnviando(false);
    }
  };

  return <section className="hu3-contenedor hu4-pagina">
    <div className="hu3-miga"><Link to="/comensal/carrito">Carrito</Link> › Confirmar pedido</div>
    <div className="hu3-titulo"><div><h1>Confirmar pedido</h1><p>Revisa tu pedido antes de enviarlo a {local?.nombre}.</p></div></div>
    <div className="hu4-columnas">
      <div className="hu4-tarjeta">
        <h2>Hora de recojo</h2>
        <p>{local?.nombre} · {local?.ubicacion}</p>
        <p>Atención de {local?.apertura} a {local?.cierre}. Preparación estimada: {local?.preparacion} min.</p>
        {franjas.length ? <>
          <label htmlFor="horaRecojo">Elige una franja disponible</label>
          <select id="horaRecojo" value={franjas.includes(hora) ? hora : ''} onChange={e => setHora(e.target.value)}>
            <option value="">Selecciona una hora</option>
            {franjas.map(franja => <option value={franja} key={franja}>{franja}</option>)}
          </select>
          <small>La última franja es 30 minutos antes del cierre.</small>
        </> : <div className="hu4-aviso" role="alert">
          {local?.estado === 'suspendido'
            ? 'El local suspendió la recepción de pedidos. Tu carrito se conservará.'
            : local?.estado === 'cerrado'
              ? 'El local está cerrado. Tu carrito se conservará.'
              : local?.sinHorarioHoy
                ? 'El local no atiende hoy. Tu carrito se conservará.'
                : local
                  ? `Ahora no quedan horas de recojo para hoy. El local atiende de ${local.apertura} a ${local.cierre}; vuelve durante ese horario. Tu carrito se conservará.`
                  : 'El local ya no está disponible. Tu carrito se conservará.'}
        </div>}
      </div>
      <aside className="hu4-tarjeta">
        <h2>Resumen</h2>
        {carrito.lineas.map(item => <div className="hu4-item" key={item.key}>
          <div><strong>{item.cantidad} × {item.producto?.nombre || 'Producto retirado'}</strong>
            {item.opciones.map(opcion => <small key={`${opcion.grupo}-${opcion.nombre}`}>{opcion.grupo}: {opcion.nombre}</small>)}
            {item.nota && <small>Nota: {item.nota}</small>}
          </div><strong>{soles(item.importe)}</strong>
        </div>)}
        <div className="hu4-total"><span>Total</span><strong>{soles(carrito.subtotal)}</strong></div>
        <p className="hu4-ayuda">Pagas en el punto de recojo. No hay cobro en línea.</p>
        {error && <p className="hu4-error" role="alert">{error}</p>}
        <button type="button" className="hu3-btn hu4-boton" onClick={confirmar} disabled={enviando || !franjas.length || carrito.errores.length > 0}>{enviando ? 'Enviando pedido…' : 'Confirmar pedido'}</button>
        <Link className="hu3-btn secundario hu4-boton" to="/comensal/carrito">Volver al carrito</Link>
      </aside>
    </div>
  </section>;
}
