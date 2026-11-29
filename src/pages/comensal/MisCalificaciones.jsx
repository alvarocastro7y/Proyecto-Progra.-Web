import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listarResenas } from '../../data/resenasComensal';

export default function MisCalificaciones() {
  const [resenas, setResenas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let activo = true;
    listarResenas().then(data => { if (activo) setResenas(data); })
      .catch(fallo => { if (activo) setError(fallo.message); })
      .finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, []);

  return <section className="hu3-contenedor hu4-pagina">
    <div className="hu3-miga">Comensal › Mis calificaciones</div>
    <div className="hu3-titulo"><div><h1>Mis calificaciones</h1><p>Las valoraciones que publicaste después de recoger tus pedidos.</p></div></div>
    {cargando && <p role="status">Cargando calificaciones…</p>}
    {error && <p className="hu4-error" role="alert">{error}</p>}
    {!cargando && !error && !resenas.length && <div className="hu4-vacio"><h2>Aún no has calificado pedidos</h2>
      <p>Cuando recibas un pedido, podrás valorar el local y sus productos.</p>
      <Link className="hu3-btn" to="/comensal/pedidos/historial">Ver historial</Link></div>}
    <div className="hu4-lista">{resenas.map(resena => <article className="hu4-tarjeta hu4-pedido" key={resena.id}>
      <div className="hu4-pedido-cabecera"><div><h2>{resena.venue_name}</h2><p>Pedido {resena.order_code}</p></div>
        <strong aria-label={`${resena.score} de 5 estrellas`}>{'★'.repeat(resena.score)}{'☆'.repeat(5 - resena.score)}</strong></div>
      {resena.comment && <p>{resena.comment}</p>}
      {resena.products.map(product => <p key={product.order_item_id}><strong>{product.product_name}:</strong> {'★'.repeat(product.score)}{'☆'.repeat(5 - product.score)} {product.comment}</p>)}
      <Link className="hu3-btn secundario" to={`/comensal/pedidos/${resena.order_code}`}>Ver pedido</Link>
    </article>)}</div>
  </section>;
}
