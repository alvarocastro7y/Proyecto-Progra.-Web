// src/pages/comensal/HistorialPedidos.jsx
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { soles } from '../../data/catalogo';
import { usePedidosSql } from '../../data/pedidosSql';
import { TarjetaPedido } from './MisPedidos';

const CERRADOS = ['entregado', 'cancelado', 'rechazado', 'no_recogido'];
const fechaFiltro = fecha => fecha;

export default function HistorialPedidos() {
  const { data, cargando, error } = usePedidosSql();
  const pedidos = data.filter(pedido => CERRADOS.includes(pedido.estado));
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const visibles = pedidos.filter(pedido => {
    const fecha = fechaFiltro(pedido.fechaRecojoLocal);
    return (!desde || fecha >= desde) && (!hasta || fecha <= hasta);
  });
  const gastado = visibles.filter(pedido => pedido.estado === 'entregado')
    .reduce((total, pedido) => total + pedido.total, 0);

  if (cargando && !data.length) return <section className="hu3-contenedor hu4-pagina" role="status">Cargando historial…</section>;
  if (error && !data.length) return <section className="hu3-contenedor hu4-pagina"><p className="hu4-error" role="alert">{error}</p><Link to="/comensal/pedidos">Volver a mis pedidos</Link></section>;

  return <section className="hu3-contenedor hu4-pagina">
    <div className="hu3-miga"><Link to="/comensal/pedidos">Mis pedidos</Link> › Historial</div>
    <div className="hu3-titulo"><div><h1>Historial de pedidos</h1><p>Revisa tus pedidos anteriores y lo que gastaste en el periodo.</p></div></div>
    <div className="hu4-filtros">
      <label>Desde<input type="date" value={desde} onChange={e => setDesde(e.target.value)} /></label>
      <label>Hasta<input type="date" min={desde} value={hasta} onChange={e => setHasta(e.target.value)} /></label>
    </div>
    <div className="hu4-tarjeta hu4-resumen-periodo"><div><span>Pedidos del periodo</span><strong>{visibles.length}</strong></div><div><span>Total gastado</span><strong>{soles(gastado)}</strong></div></div>
    {cargando && <p role="status">Cargando historial…</p>}
    {error && <p className="hu4-error" role="alert">{error}</p>}
    <p className="hu4-ayuda">El total gastado cuenta únicamente los pedidos entregados. Los cancelados y rechazados no se cobran.</p>
    {!visibles.length ? <div className="hu4-vacio"><h2>No hay pedidos en este periodo</h2><p>Cuando completes pedidos, aparecerán aquí.</p><Link className="hu3-btn" to="/comensal/locales">Ver locales</Link></div>
      : <div className="hu4-lista">{visibles.map(pedido => <TarjetaPedido pedido={pedido} key={pedido.codigo} />)}</div>}
  </section>;
}
