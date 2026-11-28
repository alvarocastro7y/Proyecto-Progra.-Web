import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useCatalogo } from '../../data/catalogo';
import { franjasRecojo } from '../../data/pedidosComensal';
import { EstadoVacioCatalogo, TarjetaProducto } from '../../widgets/Catalogo';
import { normalizar } from './ListaLocales';

export default function CartaLocal({ publico = false }) {
  const { idLocal } = useParams();
  const { locales, productos, categorias, cargando, error } = useCatalogo(idLocal);
  const [params, setParams] = useSearchParams();
  const local = locales.find(item => String(item.id) === idLocal);
  if (cargando) return <div className="hu3-contenedor" role="status">Cargando carta…</div>;
  if (error) return <div className="hu3-contenedor hu3-error" role="alert">No se pudo cargar la carta: {error}</div>;
  if (!local) return <div className="hu3-contenedor"><EstadoVacioCatalogo titulo="Local no encontrado"><Link to={publico ? '/locales' : '/comensal/locales'}>Volver a los locales</Link></EstadoVacioCatalogo></div>;
  const carta = productos.filter(producto => producto.idLocal === local.id && !producto.retirado);
  const categoriasCarta = categorias.filter(item => carta.some(producto => producto.categoria === item.id));
  const busqueda = params.get('q') || '';
  const categoriaParam = params.get('categoria') || '';
  // La URL guarda texto y la API devuelve ids numéricos. Ignora ids de otro local.
  const categoria = categoriasCarta.some(item => String(item.id) === categoriaParam) ? categoriaParam : '';
  const disponibilidad = params.get('disponibilidad') || 'todas';
  const min = params.get('min') || '';
  const max = params.get('max') || '';
  const rangoInvalido = (min !== '' && (!Number.isFinite(Number(min)) || Number(min) < 0)) || (max !== '' && (!Number.isFinite(Number(max)) || Number(max) < 0)) || (min !== '' && max !== '' && Number(min) > Number(max));
  const cambiar = (clave, valor) => setParams(prev => {
    const siguiente = new URLSearchParams(prev);
    if (valor) siguiente.set(clave, valor); else siguiente.delete(clave);
    return siguiente;
  }, { replace: true });
  const visibles = carta.filter(producto => !rangoInvalido && (!categoria || String(producto.categoria) === categoria) && normalizar(`${producto.nombre} ${producto.descripcion}`).includes(normalizar(busqueda)) && (min === '' || producto.precio >= Number(min)) && (max === '' || producto.precio <= Number(max)) && (disponibilidad === 'todas' || (disponibilidad === 'disponibles' ? producto.disponible : !producto.disponible)));
  return <section className="hu3-contenedor">
    <div className="hu3-miga"><Link to={publico ? '/locales' : '/comensal/locales'}>Locales</Link> › {local.nombre}</div>
    <div className="hu3-titulo"><div><h1>{local.nombre}</h1><p>{local.ubicacion} · {local.apertura} a {local.cierre} · {local.preparacion} min</p></div>{!publico && <Link className="hu3-btn secundario" to="/comensal/carrito">Ver carrito</Link>}</div>
    {!franjasRecojo(local).length && <div className="hu3-alerta" role="status">Puedes consultar la carta, pero ahora no hay horas de recojo disponibles. Atención: {local.sinHorarioHoy ? 'sin atención hoy' : `${local.apertura} a ${local.cierre}`}.</div>}
    <div className="hu3-categorias" role="group" aria-label="Categorías">
      <button className={!categoria ? 'seleccionada' : ''} type="button" onClick={() => cambiar('categoria', '')}>Todas</button>
      {categoriasCarta.map(item => <button key={item.id} className={categoria === String(item.id) ? 'seleccionada' : ''} type="button" onClick={() => cambiar('categoria', item.id)}>{item.nombre}</button>)}
    </div>
    <div className="hu3-filtros">
      <label className="hu3-crecer">Buscar producto<input type="search" value={busqueda} placeholder="Nombre o descripción" onChange={e => cambiar('q', e.target.value)} /></label>
      <label>Precio mínimo (S/)<input type="number" min="0" step="0.50" value={min} onChange={e => cambiar('min', e.target.value)} /></label>
      <label>Precio máximo (S/)<input type="number" min="0" step="0.50" value={max} onChange={e => cambiar('max', e.target.value)} /></label>
      <label>Disponibilidad<select value={disponibilidad} onChange={e => cambiar('disponibilidad', e.target.value)}><option value="todas">Todas</option><option value="disponibles">Disponibles</option><option value="agotados">Agotados</option></select></label>
      <button className="hu3-btn secundario" type="button" onClick={() => setParams({})}>Limpiar filtros</button>
    </div>
    {rangoInvalido && <p className="hu3-error" role="alert">Ingresa precios válidos: el mínimo no debe superar el máximo.</p>}
    <p className="hu3-resultados" role="status">{visibles.length} {visibles.length === 1 ? 'producto encontrado' : 'productos encontrados'}</p>
    {visibles.length ? <div className="hu3-grid-productos">{visibles.map(producto => <TarjetaProducto key={producto.id} producto={producto} publico={publico} />)}</div> : <EstadoVacioCatalogo titulo={carta.length ? 'No hay productos con esos filtros' : 'La carta todavía no tiene productos'}><p>{carta.length ? 'Prueba otra categoría o limpia los filtros.' : 'Vuelve a consultar más tarde.'}</p></EstadoVacioCatalogo>}
  </section>;
}
