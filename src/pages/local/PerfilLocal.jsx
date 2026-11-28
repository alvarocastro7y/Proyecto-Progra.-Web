// src/pages/local/PerfilLocal.jsx
import { useNavigate, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { rutaLocal } from '../../routes/localRoutes';
import { ESTADOS_LOCAL, useEstadoLocal, useLocalActivo } from '../../data/estadoLocal';
import { usePerfilLocal, sincronizarPerfilVenue, MAX_GALERIA } from '../../data/perfilLocal';
import { sincronizarEstadoVenue } from '../../data/estadoLocal';
import { obtenerLocalApi, mensajeApi } from '../../data/venueApi';

export default function PerfilLocal() {
  const navigate = useNavigate();
  const { state } = useLocation(); // EditarPerfil envía { guardado: true }
const idLocal = useLocalActivo();
const perfil = usePerfilLocal(idLocal);
const estado = useEstadoLocal(idLocal);
const [carga, setCarga] = useState('Cargando perfil…');
useEffect(() => {
  let activo = true;
  setCarga('Cargando perfil…');
  obtenerLocalApi(idLocal).then(venue => {
    if (!activo) return;
    sincronizarPerfilVenue(venue);
    sincronizarEstadoVenue(venue);
    setCarga('');
  }).catch(error => { if (activo) setCarga(`No se pudo cargar el perfil: ${mensajeApi(error)}`); });
  return () => { activo = false; };
}, [idLocal]);
  const actual = ESTADOS_LOCAL.find((e) => e.id === estado);
  if (carga) return <div className="page-head" role="status">{carga}</div>;
  return (
<>
              <div className="page-head">
                <div>
                  <div className="crumb">Local › Perfil del local</div>
                  <h1 className="page-title">Perfil del local</h1>
                </div>
                
                <button type="button" className="btn-edit" onClick={() => navigate(rutaLocal('editar'))}>
                  Editar perfil
                </button>
              </div>

              {state?.guardado && (
                <div className="ag-aviso" role="status" style={{ marginTop: 0, marginBottom: 14 }}>
                  ✔ Guardamos los cambios del perfil.
                </div>
              )}

              <div className="profile">
                <div className="card">
                  {perfil.galeria[0]
                    ? <img className="cover" src={perfil.galeria[0]} alt={`Portada de ${perfil.nombre}`} />
                    : <div className="stripe cover">foto de portada del local</div>}

                  <div className="card-body">
                    <div className="biz">
                      {perfil.logo
                        ? <img className="logo" src={perfil.logo} alt={`Logotipo de ${perfil.nombre}`} />
                        : <div className="stripe logo" aria-label="Sin logotipo" />}
                      <div>
                        <div className="biz-name-row">
                          <h2 className="biz-name">{perfil.nombre}</h2>
                          <span className={`badge ${estado === 'abierto' ? 'open' : estado}`}>{actual.texto}</span>
                          <span className="badge pub">Publicado en el directorio</span>
                        </div>
                        <p className="biz-meta">
                          {perfil.ubicacion} · {perfil.sede} · RUC {perfil.ruc}
                        </p>
                        <p className="biz-desc">
                          {perfil.descripcion}
                        </p>
                      </div>
                    </div>

                    <div className="gallery">
                      {Array.from({ length: MAX_GALERIA }, (_, i) => (
                        perfil.galeria[i]
                          ? <img key={i} src={perfil.galeria[i]} alt={`Foto ${i + 1} de ${perfil.nombre}`} />
                          : <div key={i} className="stripe">{i === MAX_GALERIA - 1 && perfil.galeria.length === 0 ? 'galería del local' : ''}</div>
                      ))}
                    </div>

                    <div className="meta">
                      <div>
                        <span className="meta-label">CORREO</span>
                        <span className="meta-value">{perfil.correo}</span>
                      </div>
                      <div>
                        <span className="meta-label">TELÉFONO</span>
                        <span className="meta-value">{perfil.telefono}</span>
                      </div>
                      <div>
                        <span className="meta-label">PREPARACIÓN PROMEDIO</span>
                        <span className="meta-value">{perfil.preparacion}</span>
                      </div>
                      <div>
                        <span className="meta-label">CALIFICACIÓN</span>
                        <span className="meta-value">{perfil.calificacion}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </>
  );
}
