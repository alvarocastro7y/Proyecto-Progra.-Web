import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useCatalogo, soles, descripcionProducto, minutosProducto } from '../../data/catalogo';
import { franjasRecojo } from '../../data/pedidosComensal';
import { useCarrito } from '../../context/CarritoContext';
import { validarSeleccion, MAX_CANTIDAD, MAX_NOTA } from '../../helpers/carrito';
import { FotoProducto, EstadoVacioCatalogo, rutaCarta, ConfirmacionCatalogo } from '../../widgets/Catalogo';

function FormularioCompra({ producto, local, grupos }) {
  const carrito = useCarrito();
  const [selecciones, setSelecciones] = useState({});
  const [cantidad, setCantidad] = useState(1);
  const [nota, setNota] = useState('');
  const [error, setError] = useState('');
  const [cambioLocal, setCambioLocal] = useState(null);
  const calculo = validarSeleccion(producto, grupos, selecciones);
  const disponible = producto.disponible && !producto.retirado && franjasRecojo(local).length > 0;
  const elegir = (grupo, nombre, marcado) => setSelecciones(prev => ({ ...prev, [grupo.id]: grupo.seleccion === 'unica' ? [nombre] : marcado ? [...(prev[grupo.id] || []), nombre] : (prev[grupo.id] || []).filter(item => item !== nombre) }));
  const aplicar = (propuesta, reemplazar = false) => {
    const resultado = carrito.agregar(propuesta, reemplazar);
    if (resultado.cambioLocal) setCambioLocal(propuesta);
    else if (!resultado.ok) setError(resultado.mensaje);
    else { setError(''); carrito.setMensaje('Producto añadido al carrito. Puedes seguir eligiendo.'); }
  };
  const agregar = e => {
    e.preventDefault();
    if (calculo.errores.length) return setError(calculo.errores[0]);
    if (!Number.isInteger(Number(cantidad)) || Number(cantidad) < 1 || Number(cantidad) > MAX_CANTIDAD) return setError('La cantidad debe ser un entero entre 1 y 99.');
    aplicar({ idLocal: local.id, idProducto: producto.id, selecciones, cantidad: Number(cantidad), nota });
  };
  return <form onSubmit={agregar}>
    {grupos.map(grupo => <fieldset className="hu3-opciones" key={grupo.id}><legend>{grupo.nombre} <small>{grupo.obligatorio ? 'Obligatorio' : 'Opcional'} · {grupo.seleccion === 'unica' ? 'Elige una' : 'Puedes elegir varias'}</small></legend>
      {grupo.alternativas.map(alternativa => <label className="hu3-opcion" key={alternativa.nombre}><span><input type={grupo.seleccion === 'unica' ? 'radio' : 'checkbox'} name={`grupo-${grupo.id}`} checked={(selecciones[grupo.id] || []).includes(alternativa.nombre)} onChange={e => elegir(grupo, alternativa.nombre, e.target.checked)} />{alternativa.nombre}</span><span>{alternativa.precio ? `+ ${soles(alternativa.precio)}` : 'Sin costo'}</span></label>)}
      {!grupo.obligatorio && grupo.seleccion === 'unica' && <button className="hu3-texto-btn" type="button" onClick={() => setSelecciones(prev => ({ ...prev, [grupo.id]: [] }))}>Quitar selección</button>}
    </fieldset>)}
    <label className="hu3-campo">Nota para este producto<textarea rows="2" maxLength={MAX_NOTA} value={nota} onChange={e => setNota(e.target.value)} placeholder="Ej. Sin cebolla, por favor" /><small>{nota.length}/{MAX_NOTA}</small></label>
    <div className="hu3-fila"><label className="hu3-campo">Cantidad<input className="hu3-cantidad" type="number" min="1" max={MAX_CANTIDAD} step="1" value={cantidad} onChange={e => setCantidad(e.target.value)} required /></label><strong>Total: {soles(calculo.unitario * (Number(cantidad) || 0))}</strong></div>
    {error && <p className="hu3-error" role="alert">{error}</p>}
    {!disponible && <p className="hu3-alerta" role="status">{!producto.disponible ? 'Este producto está agotado.' : 'El local no recibe pedidos en este momento.'}</p>}
    <div className="hu3-acciones"><button className="hu3-btn" disabled={!disponible} type="submit">Añadir al carrito</button><Link className="hu3-btn secundario" to="/comensal/carrito">Ver carrito</Link></div>
    {carrito.mensaje && <p className="hu3-exito" role="status">{carrito.mensaje}</p>}
    {cambioLocal && <ConfirmacionCatalogo titulo="¿Cambiar de local?" confirmar="Vaciar y añadir" onCancelar={() => setCambioLocal(null)} onConfirmar={() => { aplicar(cambioLocal, true); setCambioLocal(null); }}><p>Tu carrito contiene productos de otro local. Para pedir en {local.nombre}, se eliminará el carrito anterior.</p></ConfirmacionCatalogo>}
  </form>;
}

export default function DetalleProducto({ publico = false }) {
  const { idLocal, idProducto } = useParams();
  const catalogo = useCatalogo();
  if (catalogo.cargando) return <div className="hu3-contenedor" role="status">Cargando producto…</div>;
  if (catalogo.error) return <div className="hu3-contenedor hu3-error" role="alert">No se pudo cargar el producto: {catalogo.error}</div>;
  const local = catalogo.locales.find(item => String(item.id) === idLocal);
  const producto = catalogo.productos.find(item => String(item.id) === idProducto && String(item.idLocal) === idLocal && !item.retirado);
  if (!local || !producto) return <div className="hu3-contenedor"><EstadoVacioCatalogo titulo="Producto no encontrado"><p>El producto ya no está publicado o no pertenece a este local.</p><Link to={local ? rutaCarta(local.id, publico) : publico ? '/locales' : '/comensal/locales'}>Volver al catálogo</Link></EstadoVacioCatalogo></div>;
  const grupos = catalogo.grupos[producto.id] || [];
  return <section className="hu3-contenedor">
    <div className="hu3-miga"><Link to={publico ? '/locales' : '/comensal/locales'}>Locales</Link> › <Link to={rutaCarta(local.id, publico)}>{local.nombre}</Link> › {producto.nombre}</div>
    <div className="hu3-detalle"><div><FotoProducto producto={producto} grande /></div><div>
      <span className={`hu3-badge ${producto.disponible ? '' : 'cerrado'}`}>{producto.disponible ? 'Disponible' : 'Agotado del día'}</span>
      <h1>{producto.nombre}</h1><p className="hu3-descripcion">{descripcionProducto(producto)}</p><p>{minutosProducto(producto)} min de preparación</p><p className="hu3-precio">{soles(producto.precio)}</p>
      {publico ? <div>{grupos.map(grupo => <section className="hu3-opciones" key={grupo.id}><h2>{grupo.nombre}</h2><ul>{grupo.alternativas.map(alternativa => <li key={alternativa.nombre}>{alternativa.nombre} · {alternativa.precio ? `+ ${soles(alternativa.precio)}` : 'Sin costo'}</li>)}</ul></section>)}<p>Inicia sesión como comensal para añadir productos al carrito.</p><a className="hu3-btn" href="/login">Iniciar sesión</a></div> : <FormularioCompra key={`${local.id}-${producto.id}`} producto={producto} local={local} grupos={grupos} />}
    </div></div>
  </section>;
}
