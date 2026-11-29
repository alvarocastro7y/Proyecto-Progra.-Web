// src/pages/comensal/DetallePedido.jsx
import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { soles } from '../../data/catalogo';
import { ESTADOS_PEDIDO, MINUTOS_CANCELACION, puedeCancelar } from '../../data/pedidosComensal';
import { cancelarPedidoSql, usePedidoSql } from '../../data/pedidosSql';
import { ConfirmacionCatalogo } from '../../widgets/Catalogo';
import { AccionRepetir } from './MisPedidos';

const PASOS = ['recibido', 'preparacion', 'listo', 'entregado'];
const fechaTexto = fecha => new Date(fecha).toLocaleDateString('es-PE', { timeZone: 'America/Lima', weekday: 'long', day: 'numeric', month: 'long' });

export default function DetallePedido() {
  const { codigo } = useParams();
  const { state } = useLocation();
  const { data: pedido, cargando, error, recargar } = usePedidoSql(codigo);
  const [confirmar, setConfirmar] = useState(false);
  const [cancelando, setCancelando] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [ahora, setAhora] = useState(() => new Date());

  useEffect(() => {
    const reloj = setInterval(() => setAhora(new Date()), 15000);
    return () => clearInterval(reloj);
  }, []);

  if (cargando) return <section className="hu3-contenedor hu4-pagina" role="status">Cargando pedido…</section>;
  if (error) return <section className="hu3-contenedor hu4-pagina hu4-error" role="alert">{error}</section>;
  if (!pedido) return <section className="hu3-contenedor hu4-pagina">
    <h1>Pedido no encontrado</h1><p>Revisa el código o vuelve a tu lista de pedidos.</p>
    <Link className="hu3-btn" to="/comensal/pedidos">Mis pedidos</Link>
  </section>;

  const cancelar = async () => {
    if (cancelando) return;
    setConfirmar(false);
    setCancelando(true);
    try {
      await cancelarPedidoSql(pedido.codigo);
      setMensaje('El pedido fue cancelado.');
      recargar();
    } catch (fallo) {
      setMensaje(fallo.message || 'No se pudo cancelar el pedido.');
    } finally { setCancelando(false); }
  };
  const pasoActual = PASOS.indexOf(pedido.estado);
  const cancelable = puedeCancelar(pedido, ahora);

  return <section className="hu3-contenedor hu4-pagina">
    <div className="hu3-miga"><Link to="/comensal/pedidos">Mis pedidos</Link> › {pedido.codigo}</div>
    {state?.recienCreado && <div className="hu4-exito" role="status"><strong>¡Pedido confirmado!</strong><span>Presenta este código al recogerlo. Pagas en el local.</span></div>}
    <div className="hu4-detalle-cabecera"><div><span className={`hu4-estado ${pedido.estado}`}>{ESTADOS_PEDIDO[pedido.estado] || pedido.estado}</span><h1>{pedido.codigo}</h1><p>{pedido.localNombre} · {pedido.localUbicacion}</p></div><div className="hu4-hora"><small>Recojo</small><strong>{pedido.horaRecojo}</strong><span>{fechaTexto(pedido.fechaRecojo)}</span></div></div>
    {pedido.estado === 'rechazado' && <div className="hu4-aviso" role="alert"><strong>El local rechazó el pedido.</strong><p>{pedido.motivoRechazo || 'Consulta al local para conocer el motivo.'}</p>{pedido.detalleRechazo && <p>{pedido.detalleRechazo}</p>}<p>No se realizó ningún cobro.</p></div>}
    {pedido.estado === 'cancelado' && <div className="hu4-aviso" role="status">Este pedido fue cancelado. No se realizó ningún cobro.</div>}
    {pedido.estado === 'no_recogido' && <div className="hu4-aviso" role="status">Este pedido quedó como no recogido. Consulta al local si tienes alguna duda.</div>}
    {PASOS.includes(pedido.estado) && <div className="hu4-tarjeta"><h2>Avance del pedido</h2><ol className="hu4-pasos">
      {PASOS.map((paso, indice) => <li className={indice <= pasoActual ? 'hecho' : ''} key={paso}><span>{indice + 1}</span>{ESTADOS_PEDIDO[paso]}</li>)}
    </ol>{pedido.estado === 'listo' && <p className="hu4-aviso">Tu pedido está listo. Muestra el código {pedido.codigo} en el mostrador.</p>}</div>}
    <div className="hu4-tarjeta"><h2>Productos</h2>
      {pedido.items.map((item, indice) => <div className="hu4-item" key={`${item.idProducto}-${indice}`}><div><strong>{item.cantidad} × {item.nombre}</strong>
        {item.opciones.map(opcion => <small key={`${opcion.grupo}-${opcion.nombre}`}>{opcion.grupo}: {opcion.nombre}</small>)}
        {item.nota && <small>Nota: {item.nota}</small>}</div><strong>{soles(item.importe)}</strong></div>)}
      <div className="hu4-total"><span>Total a pagar al recoger</span><strong>{soles(pedido.total)}</strong></div>
    </div>
    <div className="hu4-acciones"><Link className="hu3-btn secundario" to="/comensal/pedidos">Volver a mis pedidos</Link><AccionRepetir pedido={pedido} />
      {pedido.estado === 'entregado' && <Link className="hu3-btn secundario" to={`/comensal/pedidos/${pedido.codigo}/calificar`}>{pedido.calificado ? 'Ver valoración' : 'Calificar pedido'}</Link>}
      {cancelable && <button type="button" className="hu4-enlace peligro" disabled={cancelando} onClick={() => setConfirmar(true)}>Cancelar pedido</button>}
    </div>
    {pedido.estado === 'recibido' && !cancelable && <p className="hu4-ayuda">La ventana de cancelación de {MINUTOS_CANCELACION} minutos ya terminó.</p>}
    {mensaje && <p className="hu4-aviso" role="status">{mensaje}</p>}
    {confirmar && <ConfirmacionCatalogo titulo={`¿Cancelar ${pedido.codigo}?`} confirmar="Sí, cancelar" onCancelar={() => setConfirmar(false)} onConfirmar={cancelar}>
      <p>Esta acción solo está disponible durante los primeros {MINUTOS_CANCELACION} minutos y antes de que el local empiece a preparar el pedido.</p>
    </ConfirmacionCatalogo>}
  </section>;
}
