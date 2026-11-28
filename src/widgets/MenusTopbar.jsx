// src/widgets/MenusTopbar.jsx
import { usePerfilesLocales, cargarPerfilesApi } from '../data/perfilLocal';
import { sincronizarEstadoVenue } from '../data/estadoLocal';
import { mensajeApi } from '../data/venueApi';
import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ESTADOS_LOCAL, useEstadosLocales, useEstadoLocal, cambiarEstadoLocal, useLocalActivo, cambiarLocalActivo
       } from '../data/estadoLocal';

// Misma ruta de cierre de sesión que usa el panel del comensal (enlace GET).
const URL_LOGOUT = '/sign-out';
const RUTA_PERFIL = '/local/perfil';

// Datos de ejemplo: luego vendrán de la base de datos.
const LOCALES = [
  { id: 1, nombre: 'Cafetería Central' },
  { id: 2, nombre: 'Sanguchería pabellón E' },
  { id: 3, nombre: 'Café de Biblioteca' },
  { id: 4, nombre: 'Juguería La Fuente' }
];
const CLAVE_LOCAL = 'campuspide.localActivo';

// Cierra el menú con clic fuera o con Escape.
function useMenu() {
  const [abierto, setAbierto] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!abierto) return undefined;
    const fuera = (e) => ref.current && !ref.current.contains(e.target) && setAbierto(false);
    const esc = (e) => e.key === 'Escape' && setAbierto(false);
    document.addEventListener('mousedown', fuera);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', fuera); document.removeEventListener('keydown', esc); };
  }, [abierto]);
  return { abierto, setAbierto, ref };
}

export function SelectorLocal() {
  const { abierto, setAbierto, ref } = useMenu();
  const [carga, setCarga] = useState('Cargando locales…');
  useEffect(() => {
    cargarPerfilesApi().then(venues => {
      venues.forEach(sincronizarEstadoVenue);
      setCarga('');
    }).catch(error => setCarga(`No se pudieron cargar los locales: ${mensajeApi(error)}`));
  }, []);

  const localId = useLocalActivo();
  const estados = useEstadosLocales();
  const perfiles = usePerfilesLocales();

  const locales = LOCALES.map(local => ({
    ...local,
    nombre: perfiles[local.id]?.nombre ?? local.nombre
  }));

  const actual =
    locales.find(local => local.id === localId) || locales[0];

  const elegir = id => {
    cambiarLocalActivo(id);
    setAbierto(false);
  };

  if (carga) return <div className="tb-wrap" role="status">{carga}</div>;

  return (
    <div className="tb-wrap" ref={ref}>
      <button
        type="button"
        className="selector"
        aria-haspopup="menu"
        aria-expanded={abierto}
        onClick={() => setAbierto(!abierto)}>
        <span className="square"></span>
        {actual.nombre}
        <span className="caret"></span>
      </button>

      {abierto && (
        <div className="tb-menu tb-menu-izq" role="menu">
          {locales.map(local => {
            const estado = estados[local.id];

            const informacion =
              ESTADOS_LOCAL.find(opcion => opcion.id === estado);

            return (
              <button
                key={local.id}
                type="button"
                role="menuitemradio"
                aria-checked={local.id === localId}
                className={`tb-item ${
                  local.id === localId ? 'sel' : ''
                }`}
                onClick={() => elegir(local.id)}>
                <span className={`tb-punto ${estado}`} />

                <span>
                  <strong>{local.nombre}</strong>
                  <small>{informacion?.texto || 'Cerrado'}</small>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function EstadoLocal() {
  const { abierto, setAbierto, ref } = useMenu();
  const localId = useLocalActivo();
  const estado = useEstadoLocal(localId);
  const actual = ESTADOS_LOCAL.find((e) => e.id === estado) || ESTADOS_LOCAL[0];

  const elegir = idEstado => {
  cambiarEstadoLocal(idEstado, localId);
  setAbierto(false);
};

  return (
    <div className="tb-wrap" ref={ref}>
      <button type="button" className={`status-btn ${estado}`} aria-haspopup="menu" aria-expanded={abierto}
        onClick={() => setAbierto(!abierto)}>
        {actual.texto}<span className="caret" />
      </button>
      {abierto && (
        <div className="tb-menu" role="menu">
          {ESTADOS_LOCAL.map((e) => (
            <button key={e.id} type="button" role="menuitemradio" aria-checked={e.id === estado}
              className={`tb-item ${e.id === estado ? 'sel' : ''}`} onClick={() => elegir(e.id)}>
              <span className={`tb-punto ${e.id}`} />
              <span><strong>{e.texto}</strong><small>{e.desc}</small></span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function MenuUsuario() {
  const navigate = useNavigate();
  const { abierto, setAbierto, ref } = useMenu();

  // El servidor cierra la sesión y redirige al login por su cuenta.
  const cerrarSesion = () => { window.location.href = URL_LOGOUT; };

  return (
    <div className="tb-wrap" ref={ref}>
      <button type="button" className="user-pill" aria-haspopup="menu" aria-expanded={abierto}
        onClick={() => setAbierto(!abierto)}>
        <span className="avatar">CC</span>Encargado<span className="caret" />
      </button>
      {abierto && (
        <div className="tb-menu" role="menu">
          <button type="button" role="menuitem" className="tb-item" onClick={() => { setAbierto(false); navigate(RUTA_PERFIL); }}>
            <span><strong>Perfil del local</strong></span>
          </button>
          <button type="button" role="menuitem" className="tb-item peligro" onClick={cerrarSesion}>
            <span><strong>Cerrar sesión</strong></span>
          </button>
        </div>
      )}
    </div>
  );
}


