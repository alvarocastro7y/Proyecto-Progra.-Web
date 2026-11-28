// src/widgets/MenusTopbar.jsx
import { usePerfilesLocales } from '../data/perfilLocal';
import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ESTADOS_LOCAL, useEstadoLocal, cambiarEstadoLocal, useLocalActivo
       } from '../data/estadoLocal';

// Misma ruta de cierre de sesión que usa el panel del comensal (enlace GET).
const URL_LOGOUT = '/sign-out';
const RUTA_PERFIL = '/local/perfil';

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

// El encargado solo administra su propio local (el que viene de su sesión),
// así que ya no hay lista para cambiar de local: solo se muestra el nombre.
export function SelectorLocal() {
  const localId = useLocalActivo();
  const perfiles = usePerfilesLocales();
  const nombre = perfiles[localId]?.nombre || 'Mi local';

  return (
    <div className="tb-wrap">
      <span className="selector" aria-label="Local actual">
        <span className="square"></span>
        {nombre}
      </span>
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


