import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { usePedidoSql } from '../../data/pedidosSql';
import { guardarResena, resenaDelPedido } from '../../data/resenasComensal';

const scoreOptions = <><option value="0">Sin calificar</option>{[1, 2, 3, 4, 5].map(value =>
  <option key={value} value={value}>{value} {value === 1 ? 'estrella' : 'estrellas'}</option>)}</>;

export default function CalificarPedido() {
  const { codigo } = useParams();
  const { data: pedido, cargando, error } = usePedidoSql(codigo);
  const [existente, setExistente] = useState(null);
  const [consultando, setConsultando] = useState(true);
  const [puntaje, setPuntaje] = useState(0);
  const [comentario, setComentario] = useState('');
  const [productos, setProductos] = useState({});
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    let activo = true;
    setConsultando(true);
    resenaDelPedido(codigo).then(data => { if (activo) setExistente(data); })
      .catch(fallo => { if (activo) setMensaje(fallo.message); })
      .finally(() => { if (activo) setConsultando(false); });
    return () => { activo = false; };
  }, [codigo]);

  const cambiarProducto = (id, changes) => setProductos(actual => ({
    ...actual, [id]: { ...(actual[id] || { score: 0, comment: '' }), ...changes },
  }));

  const guardar = async event => {
    event.preventDefault();
    if (!puntaje || guardando) return;
    setGuardando(true); setMensaje('');
    try {
      const ratings = pedido.items.map(item => ({
        order_item_id: item.idItem,
        score: Number(productos[item.idItem]?.score || 0),
        comment: productos[item.idItem]?.comment || '',
      })).filter(item => item.score > 0);
      setExistente(await guardarResena(codigo, puntaje, comentario, ratings));
      setMensaje('Tu valoración fue guardada. El local ya puede verla.');
    } catch (fallo) { setMensaje(fallo.message); }
    finally { setGuardando(false); }
  };

  if (cargando || consultando) return <section className="hu3-contenedor hu4-pagina" role="status">Cargando valoración…</section>;
  if (error) return <section className="hu3-contenedor hu4-pagina hu4-error" role="alert">{error}</section>;
  if (!pedido) return <section className="hu3-contenedor hu4-pagina"><h1>Pedido no encontrado</h1><Link to="/comensal/pedidos">Mis pedidos</Link></section>;

  return <section className="hu3-contenedor hu4-pagina">
    <div className="hu3-miga"><Link to={`/comensal/pedidos/${codigo}`}>Pedido {codigo}</Link> › Calificar</div>
    <div className="hu3-titulo"><div><h1>Calificar pedido</h1><p>{pedido.localNombre} · {codigo}</p></div></div>
    {mensaje && <p className={existente ? 'hu4-exito' : 'hu4-error'} role="status">{mensaje}</p>}
    {existente ? <div className="hu4-tarjeta">
      <h2>Tu valoración</h2>
      <p><strong>Local:</strong> {'★'.repeat(existente.score)}{'☆'.repeat(5 - existente.score)}</p>
      {existente.comment && <p>{existente.comment}</p>}
      {existente.products.map(item => <p key={item.order_item_id}><strong>{item.product_name}:</strong> {'★'.repeat(item.score)}{'☆'.repeat(5 - item.score)} {item.comment}</p>)}
      <Link className="hu3-btn secundario" to="/comensal/calificaciones">Mis calificaciones</Link>
    </div> : pedido.estado !== 'entregado' ? <div className="hu4-aviso">Podrás calificar cuando el local marque este pedido como entregado.</div>
      : <form onSubmit={guardar}>
        <div className="hu4-tarjeta hu4-rating-form">
          <h2>¿Cómo estuvo el local?</h2>
          <label htmlFor="venue-score">Calificación del local</label>
          <select id="venue-score" value={puntaje} onChange={event => setPuntaje(Number(event.target.value))} required>
            {scoreOptions}
          </select>
          <label htmlFor="venue-comment">Comentario (opcional)</label>
          <textarea id="venue-comment" value={comentario} onChange={event => setComentario(event.target.value)} maxLength={500} rows={3} placeholder="Cuéntanos cómo fue la atención" />
        </div>
        <div className="hu4-tarjeta hu4-rating-form"><h2>Productos (opcional)</h2>
          <p>Califica solo los productos sobre los que quieras opinar.</p>
          {pedido.items.map(item => <div className="hu4-rating-product" key={item.idItem}>
            <strong>{item.cantidad} × {item.nombre}</strong>
            <label htmlFor={`score-${item.idItem}`}>Calificación</label>
            <select id={`score-${item.idItem}`} value={productos[item.idItem]?.score || 0}
              onChange={event => cambiarProducto(item.idItem, { score: Number(event.target.value) })}>{scoreOptions}</select>
            <label htmlFor={`comment-${item.idItem}`}>Comentario</label>
            <textarea id={`comment-${item.idItem}`} value={productos[item.idItem]?.comment || ''}
              onChange={event => cambiarProducto(item.idItem, { comment: event.target.value })}
              maxLength={500} rows={2} disabled={!productos[item.idItem]?.score} />
          </div>)}
        </div>
        <div className="hu4-acciones"><button type="submit" className="hu3-btn" disabled={!puntaje || guardando}>{guardando ? 'Guardando…' : 'Publicar valoración'}</button>
          <Link className="hu3-btn secundario" to={`/comensal/pedidos/${codigo}`}>Volver al pedido</Link></div>
      </form>}
  </section>;
}
