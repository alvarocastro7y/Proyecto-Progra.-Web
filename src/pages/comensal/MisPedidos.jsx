// src/pages/comensal/MisPedidos.jsx
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCarrito } from '../../context/CarritoContext';
import { soles } from '../../data/catalogo';
import { ESTADOS_PEDIDO, repetirPedido } from '../../data/pedidosComensal';
import { usePedidosSql } from '../../data/pedidosSql';
import { ConfirmacionCatalogo } from '../../widgets/Catalogo';

const fechaCorta = fecha => new Date(fecha).toLocaleDateString('es-PE', { timeZone: 'America/Lima', day: '2-digit', month: 'short', year: 'numeric' });
const fechaFiltro = fecha => {
  return fecha;
};

export function AccionRepetir({ pedido }) {
  const carrito = useCarrito();
  const navigate = useNavigate();
  const [confirmar, setConfirmar] = useState(false);
  const [error, setError] = useState('');

  const repetir = () => {
    setConfirmar(false);
    const resultado = repetirPedido(pedido, carrito);
    if (resultado.ok) navigate('/comensal/carrito');
    else setError(resultado.mensaje);
  };

  return <>
    <button type="button" className="hu4-enlace" onClick={() => carrito.items.length ? setConfirmar(true) : repetir()}>Repetir pedido</button>
    {error && <p className="hu4-error" role="alert">{error}</p>}
    {confirmar && <ConfirmacionCatalogo titulo="¿Reemplazar el carrito?" confirmar="Sí, repetir" onCancelar={() => setConfirmar(false)} onConfirmar={repetir}>
      <p>Los productos que tienes en el carrito se reemplazarán por los de {pedido.codigo}.</p>
    </ConfirmacionCatalogo>}
  </>;
}

export function TarjetaPedido({ pedido }) {
  return <article className="hu4-tarjeta hu4-pedido">
    <div className="hu4-pedido-cabecera"><div><span className={`hu4-estado ${pedido.estado}`}>{ESTADOS_PEDIDO[pedido.estado] || pedido.estado}</span><h2>{pedido.codigo}</h2></div><strong>{soles(pedido.total)}</strong></div>
    <p>{pedido.localNombre} · {fechaCorta(pedido.fechaRecojo)} · recojo {pedido.horaRecojo}</p>
    <p>{pedido.items.length} {pedido.items.length === 1 ? 'producto' : 'productos'}</p>
    <div className="hu4-acciones"><Link className="hu3-btn secundario" to={`/comensal/pedidos/${pedido.codigo}`}>Ver detalle</Link><AccionRepetir pedido={pedido} />
      {pedido.estado === 'entregado' && <Link className="hu4-enlace" to={`/comensal/pedidos/${pedido.codigo}/calificar`}>{pedido.calificado ? 'Ver valoración' : 'Calificar pedido'}</Link>}
    </div>
  </article>;
}

export default function MisPedidos() {
  const { data: pedidos, cargando, error } = usePedidosSql();
  const [estado, setEstado] = useState('todos');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const visibles = pedidos.filter(pedido => {
    const fecha = fechaFiltro(pedido.fechaRecojoLocal);
    return (estado === 'todos' || pedido.estado === estado)
      && (!desde || fecha >= desde) && (!hasta || fecha <= hasta);
  });

  if (cargando && !pedidos.length) return <section className="hu3-contenedor hu4-pagina" role="status">Cargando pedidos…</section>;
  if (error && !pedidos.length) return <section className="hu3-contenedor hu4-pagina"><p className="hu4-error" role="alert">{error}</p><Link to="/comensal/locales">Volver a locales</Link></section>;

  return <section className="hu3-contenedor hu4-pagina">
    <div className="hu3-miga">Comensal › Pedidos</div>
    <div className="hu3-titulo"><div><h1>Mis pedidos</h1><p>Consulta su avance y ten a mano el código para recogerlos.</p></div><Link className="hu3-btn secundario" to="/comensal/pedidos/historial">Ver historial</Link></div>
    <div className="hu4-filtros">
      <label>Estado<select value={estado} onChange={e => setEstado(e.target.value)}><option value="todos">Todos</option>{Object.entries(ESTADOS_PEDIDO).map(([id, texto]) => <option value={id} key={id}>{texto}</option>)}</select></label>
      <label>Desde<input type="date" value={desde} onChange={e => setDesde(e.target.value)} /></label>
      <label>Hasta<input type="date" min={desde} value={hasta} onChange={e => setHasta(e.target.value)} /></label>
    </div>
    {cargando && <p role="status">Cargando pedidos…</p>}
    {error && <p className="hu4-error" role="alert">{error}</p>}
    <p className="hu4-ayuda" role="status">{visibles.length} {visibles.length === 1 ? 'pedido encontrado' : 'pedidos encontrados'}</p>
    {!pedidos.length ? <div className="hu4-vacio"><h2>Aún no tienes pedidos</h2><p>Cuando pidas en un local del campus, verás aquí su avance y su código de recojo.</p><Link className="hu3-btn" to="/comensal/locales">Ver locales abiertos</Link></div>
      : !visibles.length ? <div className="hu4-vacio"><h2>No hay pedidos con esos filtros</h2><p>Prueba otro estado o rango de fechas.</p></div>
        : <div className="hu4-lista">{visibles.map(pedido => <TarjetaPedido pedido={pedido} key={pedido.codigo} />)}</div>}
  </section>;
}
