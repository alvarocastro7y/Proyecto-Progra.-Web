// src/pages/local/NuevoProducto.jsx
import { useLocalActivo } from '../../data/estadoLocal';
import React, { useState, useRef } from 'react';
import { useNavigate, useLocation, useParams } from 'react-router-dom';
import { useCartaApi, crearProductoApi, actualizarProductoApi } from '../../data/cartaApi';

const PRECIO_MIN = 3.5;
const PRECIO_MAX = 18;
const MAX_DESC = 160;
const LADO_MIN = 800; // la foto debe ser cuadrada, mínimo 800 × 800 px
const ETIQUETAS = {
  nombre: 'nombre', precio: 'precio',
  tiempo: 'tiempo de preparación', foto: 'fotografía',
};

function separarDescripcion(descripcion = '') {
  const partes = descripcion.split(' · ');
  const iMin = partes.findIndex((t) => /^\d+ min$/.test(t));
  const tiempo = iMin >= 0 ? parseInt(partes[iMin], 10) : 5;
  const texto = (iMin >= 0 ? partes.slice(0, iMin) : partes).join(' · ');
  const resto = iMin >= 0 ? partes.slice(iMin + 1) : [];
  return { texto, tiempo, resto };
}

function FormularioProducto({ idLocal, productos, categorias }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();

  const existente = id ? productos.find((p) => p.id === Number(id)) : null;

  const editando = Boolean(existente);

  const base = existente
    ? { texto: existente.texto, tiempo: existente.tiempo }
    : null;
  
  const categoriaSolicitada =
    existente?.categoria ?? location.state?.categoriaInicial;

  const categoriaInicial = categorias.some(
    categoria => categoria.id === categoriaSolicitada
  )
    ? categoriaSolicitada
    : categorias[0].id;

  const onCancelar = () => navigate('/local/carta', { state: { categoria: categoriaInicial } });

  
  const inputFoto = useRef(null);

  const [form, setForm] = useState({
    nombre: existente?.nombre ?? '',
    descripcion: base?.texto ?? '',
    categoria: categoriaInicial ?? categorias[0].id,
    precio: existente ? String(existente.precio) : '',
    tiempo: base ? String(base.tiempo) : '5',
    disponible: existente && !existente.disponible ? 'no' : 'si',
  });
  const [foto, setFoto] = useState(existente?.foto ?? null);
  const [errorFoto, setErrorFoto] = useState('');
  const [intentoGuardar, setIntentoGuardar] = useState(false);
  const [tocados, setTocados] = useState({});
  const [guardando, setGuardando] = useState(false);
  const [errorServidor, setErrorServidor] = useState('');

  const cambiar = (campo, valor) => setForm((prev) => ({ ...prev, [campo]: valor }));
  const tocar = (campo) => setTocados((prev) => ({ ...prev, [campo]: true }));

  /* ---------- validaciones ---------- */
  const precioNum = parseFloat(form.precio.replace(',', '.'));
  const tiempoNum = parseInt(form.tiempo, 10);

  const errores = {
    nombre: form.nombre.trim() === '' ? 'Ingresa el nombre del producto.' : '',
    precio:
      isNaN(precioNum) || precioNum < PRECIO_MIN || precioNum > PRECIO_MAX
        ?`El precio debe estar entre S/ ${PRECIO_MIN.toFixed(2)} y S/ ${PRECIO_MAX.toFixed(2)}.`
        : '',
    tiempo:
      isNaN(tiempoNum) || tiempoNum < 1 || tiempoNum > 60
        ? 'Indica un tiempo entre 1 y 60 minutos.'
        : '',
    // al editar no se exige: los productos de ejemplo todavía no tienen foto
    foto: foto || editando ? '' : 'La fotografía es obligatoria.',
  };
  const faltantes = Object.keys(errores)
  .filter((campo) => errores[campo])
  .map((campo) => ETIQUETAS[campo]);
  const hayErrores = faltantes.length > 0;
  const mostrar = (campo) => (intentoGuardar || tocados[campo] ? errores[campo] : '');
  const empezo = intentoGuardar || Object.keys(tocados).length > 0;
  const mostrarAviso = empezo && hayErrores;
  const bloqueado = intentoGuardar && hayErrores;

  /* ---------- fotografía ---------- */
  const elegirFoto = (e) => {
    tocar('foto');
    const archivo = e.target.files[0];
    if (!archivo) return;

    if (!archivo.type.startsWith('image/')) {
      setErrorFoto('El archivo debe ser una imagen.');
      return;
    }

    const url = URL.createObjectURL(archivo);
    const img = new Image();
    img.onload = () => {
      const cuadrada = img.naturalWidth === img.naturalHeight;
      if (!cuadrada || img.naturalWidth < LADO_MIN) {
        setErrorFoto(`La imagen debe ser cuadrada y de al menos ${LADO_MIN} × ${LADO_MIN} px.`);
        URL.revokeObjectURL(url);
        return;
      }
      const lienzo = document.createElement('canvas');
      lienzo.width = LADO_MIN;
      lienzo.height = LADO_MIN;
      lienzo.getContext('2d').drawImage(img, 0, 0, LADO_MIN, LADO_MIN);
      setErrorFoto('');
      setFoto(lienzo.toDataURL('image/jpeg', 0.8));
      URL.revokeObjectURL(url);
    };
    img.onerror = () => { setErrorFoto('No se pudo leer la imagen.'); URL.revokeObjectURL(url); };
    img.src = url;
  };

  /* ---------- guardar ---------- */
  const guardar = async () => {
    setIntentoGuardar(true);
    if (hayErrores) return;

    const datos = new FormData();
    datos.append('venue_id', idLocal);
    datos.append('name', form.nombre.trim());
    datos.append('description', form.descripcion.trim());
    datos.append('category_id', form.categoria);
    datos.append('price', precioNum);
    datos.append('prep_time_minutes', tiempoNum);
    datos.append('disponible', form.disponible === 'si');
    if (foto && foto.startsWith('data:')) {   // solo si eligió una foto nueva
      const blob = await (await fetch(foto)).blob();
      datos.append('foto', blob, 'foto.jpg');
    }

    try {
      setGuardando(true);
      if (editando) await actualizarProductoApi(existente.id, datos);
      else await crearProductoApi(datos);
      navigate('/local/carta', { state: { categoria: Number(form.categoria) } });
    } catch (error) {
      setErrorServidor(error.response?.data?.message || 'No se pudo guardar el producto.');
      setGuardando(false);
    }
  };

  // /local/carta/999/editar con un id que no existe
  if (id && !existente) {
    return (
      <div className="card card-body">
        <h1 className="page-title">Producto no encontrado</h1>
        <p>Ese producto ya no está en tu carta.</p>
        <button type="button" className="hor-btn primary" onClick={() => navigate('/local/carta')}>Volver a Mi carta</button>
      </div>
    );
  }

  /* ---------- vista previa ---------- */
  const nombrePrev = form.nombre.trim() || 'Nombre del producto';
  const descPrev = form.descripcion.trim() || 'La descripción aparecerá aquí.';
  const precioPrev = isNaN(precioNum) ? '0.00' : precioNum.toFixed(2);

  return (
    <>
       <div className="page-head">
        <div>
          <div className="crumb">
            Carta ›{' '}
            <button type="button" className="crumb-link" onClick={onCancelar}>Mi carta</button>
            {' '}› {editando ? 'Editar producto' : 'Nuevo producto'}
          </div>
          <h1 className="page-title">{editando ? 'Editar producto' : 'Nuevo producto'}</h1>
        </div>
      </div>

      <div className="card card-body np-card">
        <div className="np-layout">
                    {/* ---------- FORMULARIO ---------- */}
          <div className="np-form">
            {errorServidor && (
              <div className="np-banner" role="alert">
                {errorServidor}
              </div>
            )}
            {mostrarAviso && (
              <div className="np-banner" role="alert">
                Revisa {faltantes.length} {faltantes.length === 1 ? 'campo' : 'campos'} antes de guardar.
                <span className="np-banner-detalle">Falta: {faltantes.join(', ')}.</span>
              </div>
            )}

            <label className="np-label">NOMBRE DEL PRODUCTO</label>
            <input
              onBlur={() => tocar('nombre')}
              type="text"
              className={`np-input ${mostrar('nombre') ? 'error' : ''}`}
              value={form.nombre}
              onChange={(e) => cambiar('nombre', e.target.value)}
              placeholder="Ej. Jugo surtido"
            />
            {mostrar('nombre') && <p className="np-error">{errores.nombre}</p>}

            <label className="np-label">DESCRIPCIÓN</label>
            <textarea
              className="np-input"
              rows={4}
              maxLength={MAX_DESC}
              value={form.descripcion}
              onChange={(e) => cambiar('descripcion', e.target.value)}
              placeholder="Ej. Papaya, plátano y naranja licuados al momento. Vaso de 16 oz."
            />
            <p className="np-hint">
              Menciona los ingredientes y el tamaño. Máximo {MAX_DESC} caracteres.
              Van {form.descripcion.length}.
            </p>

            <div className="np-row">
              <div>
                <label className="np-label">CATEGORÍA</label>
                <select
                  className="np-input"
                  value={form.categoria}
                  onChange={(e) => cambiar('categoria', e.target.value)}
                >
                  {categorias.map((c) => (
                    <option key={c.id} value={c.id}>{c.nombre}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="np-label">PRECIO (S/)</label>
                <input
                  onBlur={() => tocar('precio')}
                  type="text"
                  inputMode="decimal"
                  className={`np-input ${mostrar('precio') ? 'error' : ''}`}
                  value={form.precio}
                  onChange={(e) => cambiar('precio', e.target.value.replace(/[^\d.,]/g, ''))}
                  placeholder="6.50"
                />
                {mostrar('precio') ? (
                  <p className="np-error">{errores.precio}</p>
                ) : (
                  <p className="np-hint">
                    Entre S/ {PRECIO_MIN.toFixed(2)} y S/ {PRECIO_MAX.toFixed(2)}.
                  </p>
                )}
              </div>
            </div>

            <div className="np-row">
              <div>
                <label className="np-label">TIEMPO DE PREPARACIÓN (MIN)</label>
                <input
                  onBlur={() => tocar('tiempo')}
                  type="number"
                  min="1"
                  max="60"
                  className={`np-input ${mostrar('tiempo') ? 'error' : ''}`}
                  value={form.tiempo}
                  onChange={(e) => cambiar('tiempo', e.target.value)}
                />
                {mostrar('tiempo') && <p className="np-error">{errores.tiempo}</p>}
              </div>

              <div>
                <label className="np-label">DISPONIBILIDAD</label>
                <select
                  className="np-input"
                  value={form.disponible}
                  onChange={(e) => cambiar('disponible', e.target.value)}
                >
                  <option value="si">Disponible</option>
                  <option value="no">Agotado</option>
                </select>
              </div>
            </div>

            <label className="np-label">FOTOGRAFÍA DEL PRODUCTO</label>
            <div className={`np-foto-row ${mostrar('foto') || errorFoto ? 'error' : ''}`}>
              {foto ? (
                <img src={foto} alt="Vista previa" className="np-foto-mini" />
              ) : (
                <div className="stripe np-foto-mini">foto 1:1</div>
              )}

              <div>
                <button type="button" className="np-btn-foto" onClick={() => inputFoto.current.click()}>
                  {foto ? 'Cambiar fotografía' : 'Subir fotografía'}
                </button>
                <input
                  ref={inputFoto}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={elegirFoto}
                />
                {errorFoto ? (
                  <p className="np-error">{errorFoto}</p>
                ) : mostrar('foto') ? (
                  <p className="np-error">{errores.foto}</p>
                ) : (
                  <p className="np-hint">
                    Cuadrada, mínimo {LADO_MIN} × {LADO_MIN} px. La imagen manda en la tarjeta.
                  </p>
                )}
              </div>
            </div>

            <div className="np-acciones">
              <button type="button" className="hor-btn ghost" onClick={onCancelar}>Cancelar</button>
              <button type="button" className="hor-btn primary" onClick={guardar} disabled={bloqueado || guardando}>{editando ? 'Guardar cambios' : 'Guardar producto'}</button>
            </div>
          </div>

          {/* ---------- VISTA PREVIA ---------- */}
          <aside>
            <label className="np-label">VISTA PREVIA DEL COMENSAL</label>
            <div className="np-prev">
              {foto ? (
                <img src={foto} alt="" className="np-prev-foto" />
              ) : (
                <div className="stripe np-prev-foto">foto 1:1</div>
              )}
              <div className="np-prev-body">
                <div className="np-prev-nombre">{nombrePrev}</div>
                <div className="np-prev-desc">{descPrev}</div>
                <div className="np-prev-pie">
                  <span className="np-prev-precio">S/ {precioPrev}</span>
                  <button type="button" className="np-prev-agregar" tabIndex={-1}>Agregar</button>
                </div>
              </div>
            </div>
            <p className="np-hint">Así se verá la tarjeta en la carta del local.</p>
          </aside>
        </div>
      </div>
    </>
  );
}

export default function NuevoProducto() {
  const idLocal = useLocalActivo();
  const { id } = useParams();
  const { productos, categorias, cargando } = useCartaApi(idLocal);

  if (cargando) return <p>Cargando...</p>;
  if (categorias.length === 0) return <p>Primero crea una categoría en Mi carta.</p>;

  return (
    <FormularioProducto
      key={`${idLocal}-${id || 'nuevo'}`}
      idLocal={idLocal}
      productos={productos}
      categorias={categorias}
    />
  );
}
