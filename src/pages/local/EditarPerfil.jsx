// src/pages/local/EditarPerfil.jsx
// Mockup 2.1 · Perfil del local — edición
import { useLocalActivo } from '../../data/estadoLocal';
import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { rutaLocal } from '../../routes/localRoutes';
import { verPerfilLocal, cargarPerfilApi, MAX_GALERIA } from '../../data/perfilLocal';
import { actualizarLocalApi, quitarFotoApi, subirFotoApi, subirLogoApi, mensajeApi } from '../../data/venueApi';

const MAX_DESC = 240;
const LADO_LOGO_MIN = 400;   // el logotipo debe ser cuadrado, mínimo 400 × 400 px
const ANCHO_FOTO_MIN = 800;  // las fotos de la galería, mínimo 800 px de ancho
const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ETIQUETAS = {
  nombre: 'nombre comercial', ubicacion: 'ubicación', descripcion: 'descripción',
  correo: 'correo', telefono: 'teléfono',
};

// Lee una imagen del disco y devuelve { url, ancho, alto }; rechaza si no es imagen.
function cargarImagen(archivo) {
  return new Promise((resolve, reject) => {
    if (!archivo.type.startsWith('image/')) return reject(new Error('El archivo debe ser una imagen.'));
    const url = URL.createObjectURL(archivo);
    const img = new Image();
    img.onload = () => resolve({ url, ancho: img.naturalWidth, alto: img.naturalHeight });
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('No se pudo leer la imagen.')); };
    img.src = url;
  });
}

// "945112330" → "945 112 330"
const formatearTelefono = (t) => t.replace(/\D/g, '').replace(/(\d{3})(?=\d)/g, '$1 ');

const MINIATURA = { width: 90, height: 65, borderRadius: 8, objectFit: 'cover' };

function FormularioPerfil({ idLocal }) {
  const navigate = useNavigate();
  const inicial = useRef(verPerfilLocal(idLocal)).current;

  const [form, setForm] = useState({
    nombre: inicial.nombre,
    ubicacion: inicial.ubicacion,
    descripcion: inicial.descripcion,
    correo: inicial.correo,
    telefono: inicial.telefono,
  });
  const [logo, setLogo] = useState(inicial.logo);
  const [galeria, setGaleria] = useState(inicial.galeria);
  const [errorLogo, setErrorLogo] = useState('');
  const [errorGaleria, setErrorGaleria] = useState('');
  const [intento, setIntento] = useState(false);
  const [tocados, setTocados] = useState({});
  const [guardando, setGuardando] = useState(false);
  const [errorServidor, setErrorServidor] = useState('');
  const archivoLogo = useRef(null);
  const archivosGaleria = useRef(new Map());

  const inputLogo = useRef(null);
  const inputGaleria = useRef(null);

  const cambiar = (campo, valor) => setForm((prev) => ({ ...prev, [campo]: valor }));
  const tocar = (campo) => setTocados((prev) => ({ ...prev, [campo]: true }));

  /* ---------- validaciones ---------- */
  const telefonoDigitos = form.telefono.replace(/\D/g, '');
  const errores = {
    nombre: form.nombre.trim().length < 3 ? 'Ingresa el nombre comercial (mínimo 3 caracteres).' : '',
    ubicacion: form.ubicacion.trim() === '' ? 'Indica dónde queda tu local en el campus.' : '',
    descripcion:
      form.descripcion.trim() === '' ? 'Escribe una descripción breve del local.'
      : form.descripcion.length > MAX_DESC ? `Máximo ${MAX_DESC} caracteres.` : '',
    correo: !REGEX_CORREO.test(form.correo.trim()) ? 'Ingresa un correo válido.' : '',
    telefono: !/^9\d{8}$/.test(telefonoDigitos) ? 'El teléfono debe tener 9 dígitos y empezar con 9.' : '',
  };
  const faltantes = Object.keys(errores).filter((c) => errores[c]).map((c) => ETIQUETAS[c]);
  const hayErrores = faltantes.length > 0;
  const mostrar = (campo) => (intento || tocados[campo] ? errores[campo] : '');
  const mostrarAviso = (intento || Object.keys(tocados).length > 0) && hayErrores;

  /* ---------- ¿qué cambió? (para el aviso amarillo) ---------- */
  const cambios = [];
  if (form.nombre !== inicial.nombre || form.ubicacion !== inicial.ubicacion
    || form.correo !== inicial.correo || form.telefono !== inicial.telefono) cambios.push('los datos');
  if (form.descripcion !== inicial.descripcion) cambios.push('la descripción');
  if (JSON.stringify(galeria) !== JSON.stringify(inicial.galeria)) cambios.push('la galería');
  if (logo !== inicial.logo) cambios.push('el logotipo');
  const textoCambios = cambios.length > 1
    ? `${cambios.slice(0, -1).join(', ')} y ${cambios[cambios.length - 1]}`
    : cambios[0];

  /* ---------- fotos ---------- */
  const elegirLogo = async (e) => {
    const archivo = e.target.files[0];
    e.target.value = ''; // permite volver a elegir el mismo archivo
    if (!archivo) return;
    try {
      const img = await cargarImagen(archivo);
      if (img.ancho !== img.alto || img.ancho < LADO_LOGO_MIN) {
        URL.revokeObjectURL(img.url);
        setErrorLogo(`El logotipo debe ser cuadrado y de al menos ${LADO_LOGO_MIN} × ${LADO_LOGO_MIN} px.`);
        return;
      }
      setErrorLogo('');
      setLogo(img.url);
      archivoLogo.current = archivo;
    } catch (err) { setErrorLogo(err.message); }
  };

  const agregarFotos = async (e) => {
    const archivos = Array.from(e.target.files);
    e.target.value = '';
    if (archivos.length === 0) return;
    let lista = galeria;
    let aviso = '';
    for (const archivo of archivos) {
      if (lista.length >= MAX_GALERIA) { aviso = `Máximo ${MAX_GALERIA} fotografías.`; break; }
      try {
        const img = await cargarImagen(archivo);
        if (img.ancho < ANCHO_FOTO_MIN) {
          URL.revokeObjectURL(img.url);
          aviso = `Cada foto debe tener al menos ${ANCHO_FOTO_MIN} px de ancho.`;
          continue;
        }
        lista = [...lista, img.url];
        archivosGaleria.current.set(img.url, archivo);
      } catch (err) { aviso = err.message; }
    }
    setGaleria(lista);
    setErrorGaleria(aviso);
  };

  const quitarFoto = (i) => {
    setGaleria((prev) => prev.filter((_, idx) => idx !== i));
    setErrorGaleria('');
  };

  /* ---------- acciones ---------- */
  const cancelar = () => {
    if (cambios.length > 0 && !window.confirm('Tienes cambios sin guardar. ¿Salir de todos modos?')) return;
    navigate(rutaLocal('perfil'));
  };

  const guardar = async () => {
    setIntento(true);
    if (hayErrores) return;
    setGuardando(true);
    setErrorServidor('');
    try {
      await actualizarLocalApi(idLocal, {
        business_name: form.nombre.trim(), campus_location: form.ubicacion.trim(),
        description: form.descripcion.trim(), email: form.correo.trim(),
        phone: telefonoDigitos,
      });
      for (const foto of inicial.fotos || []) {
        if (!galeria.includes(foto.url)) await quitarFotoApi(idLocal, foto.id);
      }
      for (const url of galeria) {
        const archivo = archivosGaleria.current.get(url);
        if (archivo) await subirFotoApi(idLocal, archivo);
      }
      if (archivoLogo.current) await subirLogoApi(idLocal, archivoLogo.current);
      navigate(rutaLocal('perfil'), { state: { guardado: true } });
    } catch (error) {
      // El guardado son varias llamadas seguidas: si una falla, las anteriores ya se aplicaron.
      setErrorServidor(`${mensajeApi(error)} Es posible que parte de los cambios sí se haya guardado; revisa el perfil antes de reintentar.`);
      cargarPerfilApi(idLocal).catch(() => {});
    } finally {
      setGuardando(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <div className="crumb">
            Local ›{' '}
            <button type="button" className="crumb-link" onClick={cancelar}>Perfil del local</button>
            {' '}› Editar
          </div>
          <h1 className="page-title">Editar perfil del local</h1>
        </div>
      </div>

      <div className="card card-body np-card">
        <div className="np-layout">
          {/* ---------- FORMULARIO ---------- */}
          <div className="np-form">
            {errorServidor && <div className="np-banner" role="alert">{errorServidor}</div>}
            {mostrarAviso && (
              <div className="np-banner" role="alert">
                Revisa {faltantes.length} {faltantes.length === 1 ? 'campo' : 'campos'} antes de guardar.
                <span className="np-banner-detalle">Falta: {faltantes.join(', ')}.</span>
              </div>
            )}

            <div className="np-row">
              <div>
                <label className="np-label" htmlFor="ep-nombre">NOMBRE COMERCIAL</label>
                <input
                  id="ep-nombre" type="text"
                  className={`np-input ${mostrar('nombre') ? 'error' : ''}`}
                  value={form.nombre}
                  onChange={(e) => cambiar('nombre', e.target.value)}
                  onBlur={() => tocar('nombre')}
                />
                {mostrar('nombre') && <p className="np-error">{errores.nombre}</p>}
              </div>
              <div>
                <label className="np-label" htmlFor="ep-ubicacion">UBICACIÓN EN EL CAMPUS</label>
                <input
                  id="ep-ubicacion" type="text"
                  className={`np-input ${mostrar('ubicacion') ? 'error' : ''}`}
                  value={form.ubicacion}
                  onChange={(e) => cambiar('ubicacion', e.target.value)}
                  onBlur={() => tocar('ubicacion')}
                />
                {mostrar('ubicacion') && <p className="np-error">{errores.ubicacion}</p>}
              </div>
            </div>

            <label className="np-label" htmlFor="ep-desc">DESCRIPCIÓN</label>
            <textarea
              id="ep-desc" rows={4}
              className={`np-input ${mostrar('descripcion') ? 'error' : ''}`}
              maxLength={MAX_DESC}
              value={form.descripcion}
              onChange={(e) => cambiar('descripcion', e.target.value)}
              onBlur={() => tocar('descripcion')}
            />
            {mostrar('descripcion')
              ? <p className="np-error">{errores.descripcion}</p>
              : <p className="np-hint">Máximo {MAX_DESC} caracteres. Van {form.descripcion.length}.</p>}

            <div className="np-row">
              <div>
                <label className="np-label" htmlFor="ep-correo">CORREO DE CONTACTO</label>
                <input
                  id="ep-correo" type="email"
                  className={`np-input ${mostrar('correo') ? 'error' : ''}`}
                  value={form.correo}
                  onChange={(e) => cambiar('correo', e.target.value)}
                  onBlur={() => tocar('correo')}
                />
                {mostrar('correo') && <p className="np-error">{errores.correo}</p>}
              </div>
              <div>
                <label className="np-label" htmlFor="ep-telefono">TELÉFONO</label>
                <input
                  id="ep-telefono" type="text" inputMode="tel"
                  className={`np-input ${mostrar('telefono') ? 'error' : ''}`}
                  value={form.telefono}
                  onChange={(e) => cambiar('telefono', e.target.value.replace(/[^\d\s]/g, ''))}
                  onBlur={() => tocar('telefono')}
                />
                {mostrar('telefono') && <p className="np-error">{errores.telefono}</p>}
              </div>
            </div>

            {/* ---------- GALERÍA ---------- */}
            <label className="np-label">FOTOGRAFÍAS DEL LOCAL</label>
            <div style={{ display: 'flex', gap: 12, marginTop: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              {galeria.map((url, i) => (
                <div key={url} style={{ position: 'relative', ...MINIATURA }}>
                  <img src={url} alt={`Foto ${i + 1} del local`} style={MINIATURA} />
                  <button
                    type="button" aria-label={`Quitar foto ${i + 1}`}
                    onClick={() => quitarFoto(i)}
                    style={{
                      position: 'absolute', top: -6, right: -6, width: 20, height: 20, borderRadius: '50%',
                      border: 'none', background: '#d32f2f', color: '#fff', fontSize: 12, cursor: 'pointer',
                    }}
                  >✕</button>
                </div>
              ))}
              {galeria.length < MAX_GALERIA && (
                <button
                  type="button" aria-label="Agregar fotografía"
                  onClick={() => inputGaleria.current.click()}
                  style={{
                    ...MINIATURA, border: '2px dashed #e0e0e0', background: '#fff',
                    color: '#d32f2f', fontSize: 20, fontWeight: 'bold', cursor: 'pointer',
                  }}
                >+</button>
              )}
              <input ref={inputGaleria} type="file" accept="image/*" multiple hidden onChange={agregarFotos} />
            </div>
            {errorGaleria
              ? <p className="np-error">{errorGaleria}</p>
              : <p className="np-hint">Hasta {MAX_GALERIA} fotos, de al menos {ANCHO_FOTO_MIN} px de ancho. Van {galeria.length}.</p>}

            <div className="np-acciones">
              <button type="button" className="hor-btn ghost" onClick={cancelar}>Cancelar</button>
              <button type="button" className="hor-btn primary" onClick={guardar} disabled={guardando || (intento && hayErrores)}>
                {guardando ? 'Guardando…' : 'Guardar cambios'}
              </button>
            </div>
          </div>

          {/* ---------- LOGOTIPO ---------- */}
          <aside>
            <label className="np-label">LOGOTIPO</label>
            {logo ? (
              <img src={logo} alt="Logotipo del local" className="np-prev-foto" style={{ borderRadius: 12 }} />
            ) : (
              <div className="stripe np-prev-foto" style={{ borderRadius: 12 }}>logotipo 1:1</div>
            )}
            <button
              type="button" className="np-btn-foto"
              style={{ width: '100%', marginTop: 12 }}
              onClick={() => inputLogo.current.click()}
            >
              {logo ? 'Cambiar logotipo' : 'Subir logotipo'}
            </button>
            <input ref={inputLogo} type="file" accept="image/*" hidden onChange={elegirLogo} />
            {errorLogo
              ? <p className="np-error">{errorLogo}</p>
              : <p className="np-hint">Cuadrado, mínimo {LADO_LOGO_MIN} × {LADO_LOGO_MIN} px.</p>}

            {cambios.length > 0 && (
              <div
                role="status"
                style={{
                  marginTop: 20, background: '#fff8e1', border: '1px solid #ffe082', borderRadius: 8,
                  padding: '12px 14px', fontSize: 12, color: '#8d6e63', lineHeight: 1.4,
                }}
              >
                Tienes cambios sin guardar en {textoCambios}.
              </div>
            )}
          </aside>
        </div>
      </div>
    </>
  );
}


//Obtiene la selección del encargado y se la pasa al formulario
export default function EditarPerfil() {
  const idLocal = useLocalActivo();
  const [carga, setCarga] = useState('Cargando perfil…');
  useEffect(() => {
    let activo = true;
    setCarga('Cargando perfil…');
    cargarPerfilApi(idLocal).then(() => { if (activo) setCarga(''); })
      .catch(error => { if (activo) setCarga(`No se pudo cargar el perfil: ${mensajeApi(error)}`); });
    return () => { activo = false; };
  }, [idLocal]);

  if (carga) return <div className="page-head" role="status">{carga}</div>;

  return (
    <FormularioPerfil
      key={idLocal}
      idLocal={idLocal}
    />
  );
}
