import { useEffect, useState } from 'react';
import { useLocalActivo } from '../../data/estadoLocal';
import { obtenerResenasApi, mensajeApi } from '../../data/venueApi';

export default function ResenasLocal() {
  const idLocal = useLocalActivo();
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let activo = true;
    setDatos(null);
    setError('');
    obtenerResenasApi(idLocal).then(resultado => { if (activo) setDatos(resultado); })
      .catch(e => { if (activo) setError(mensajeApi(e)); });
    return () => { activo = false; };
  }, [idLocal]);

  return <section>
    <div className="page-head"><div><div className="crumb">Local › Reseñas</div><h1 className="page-title">Reseñas del local</h1></div></div>
    {error && <div className="ag-aviso" role="alert">No se pudieron cargar las reseñas: {error}</div>}
    {!datos && !error && <p role="status">Cargando reseñas…</p>}
    {datos && <>
      <div className="card card-body" style={{ marginBottom: 16 }}>
        <strong>{datos.total} {datos.total === 1 ? 'reseña' : 'reseñas'}</strong>
        <p>Calificación promedio: {datos.promedio === null ? 'Sin calificaciones' : `${datos.promedio} de 5`}</p>
      </div>
      {datos.resenas.length === 0 ? <div className="card card-body">Este local aún no tiene reseñas.</div> :
        datos.resenas.map(resena => <article className="card card-body" key={resena.id} style={{ marginBottom: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16 }}>
            <strong>{resena.diner || 'Comensal'}</strong>
            <span aria-label={`${resena.score} de 5 estrellas`}>{'★'.repeat(resena.score)}{'☆'.repeat(5 - resena.score)}</span>
          </div>
          <p>{resena.comment || 'Sin comentario escrito.'}</p>
          <small>{new Date(resena.created).toLocaleDateString('es-PE')}</small>
        </article>)}
    </>}
  </section>;
}
