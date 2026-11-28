import { Link, useSearchParams } from 'react-router-dom';
import { useCatalogo } from '../../data/catalogo';
import { franjasRecojo } from '../../data/pedidosComensal';
import { EstadoVacioCatalogo, rutaCarta } from '../../widgets/Catalogo';

export const normalizar = texto => String(texto).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

export default function ListadoLocales({ publico = false }) {
  const { locales, productos, cargando, error } = useCatalogo();
  const [params, setParams] = useSearchParams();
  const busqueda = params.get('q') || '';
  const todos = params.get('todos') === '1';
  const cambiar = (clave, valor) => setParams(prev => {
    const siguiente = new URLSearchParams(prev);
    if (valor) siguiente.set(clave, valor); else siguiente.delete(clave);
    return siguiente;
  }, { replace: true });
  const visibles = locales.filter(local => {
    const abierto = franjasRecojo(local).length > 0;
    const coincide = normalizar(`${local.nombre} ${local.ubicacion}`).includes(normalizar(busqueda)) || productos.some(producto => producto.idLocal === local.id && !producto.retirado && normalizar(producto.nombre).includes(normalizar(busqueda)));
    return (todos || abierto) && coincide;
  });
  return <section className="hu3-contenedor">
    <div className="hu3-miga">{publico ? 'Inicio' : 'Comensal'} › Locales</div>
    <div className="hu3-titulo"><div><h1>Locales del campus</h1><p>Elige dónde pedir y revisa la carta del día.</p></div>{!publico && <Link className="hu3-btn secundario" to="/comensal/carrito">Ver carrito</Link>}</div>
    <div className="hu3-filtros">
      <label className="hu3-crecer">Buscar local o producto<input type="search" placeholder="Ej. Cafetería Central o café" value={busqueda} onChange={e => cambiar('q', e.target.value)} /></label>
      <label className="hu3-check"><input type="checkbox" checked={todos} onChange={e => cambiar('todos', e.target.checked ? '1' : '')} />Mostrar cerrados y suspendidos</label>
    </div>
    {cargando && <p className="hu3-resultados" role="status">Cargando locales…</p>}
    {error && <p className="hu3-error" role="alert">No se pudo cargar el catálogo: {error}</p>}
    {!cargando && !error && <p className="hu3-resultados" role="status">{visibles.length} {visibles.length === 1 ? 'local encontrado' : 'locales encontrados'}</p>}
    {!cargando && !error && (!visibles.length ? <EstadoVacioCatalogo titulo={busqueda ? 'No encontramos locales' : 'No hay locales disponibles ahora'}><p>{busqueda ? 'Prueba otro nombre o incluye los locales cerrados.' : 'Puede que hayan terminado su horario de atención. Revisa sus horarios para volver cuando abran.'}</p><button type="button" className="hu3-btn secundario" onClick={() => setParams({ todos: '1' })}>Ver todos los locales</button></EstadoVacioCatalogo> : <div className="hu3-grid-locales">
      {visibles.map(local => {
        const abierto = franjasRecojo(local).length > 0;
        return <article className="hu3-local" key={local.id}>
          <img src={local.imagen} alt={local.nombre} />
          <div className="hu3-local-info">
            <span className={`hu3-badge ${abierto ? '' : 'cerrado'}`}>{abierto ? 'Recibe pedidos' : local.estado === 'suspendido' ? 'Pedidos suspendidos' : local.estado === 'cerrado' ? 'Cerrado' : 'Sin horas de recojo'}</span>
            <h2><Link to={rutaCarta(local.id, publico)}>{local.nombre}</Link></h2>
            <p>{local.ubicacion}</p>
            <p>{local.sinHorarioHoy ? 'Sin atención hoy' : `${local.apertura} a ${local.cierre}`} · {local.preparacion} min de preparación</p>
            <Link className="hu3-btn secundario" to={rutaCarta(local.id, publico)}>Ver carta</Link>
          </div>
        </article>;
      })}
    </div>)}
  </section>;
}
