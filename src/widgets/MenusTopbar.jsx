// src/widgets/MenusTopbar.jsx
import { usePerfilesLocales } from '../data/perfilLocal';
import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ESTADOS_LOCAL, useEstadoLocal, useEstadosLocales, cambiarEstadoLocal, useLocalActivo,
  useSesionLocal, cambiarLocalActivo
       } from '../data/estadoLocal';

// Misma ruta de cierre de sesión que usa el panel del comensal (enlace GET).
const URL_LOGOUT = '/sign-out';
const RUTA_PERFIL = '/local/perfil';
const RUTA_EDITAR_PERFIL = '/local/perfil/editar';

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

// El encargado elige entre los locales que le asignó el servidor.
export function SelectorLocal() {
  const { abierto, setAbierto, ref } = useMenu();
  const navigate = useNavigate();
  const localId = useLocalActivo();
  const sesion = useSesionLocal();
  const estados = useEstadosLocales();
  const perfiles = usePerfilesLocales();
  const nombre = perfiles[localId]?.nombre || 'Mi local';
  const logo = perfiles[localId]?.logo;

  const elegir = id => {
    cambiarLocalActivo(id);
    setAbierto(false);
    navigate(RUTA_PERFIL);
  };

  return (
    <div className="tb-wrap" ref={ref}>
      <button type="button" className="selector" aria-label="Elegir local"
        aria-haspopup="menu" aria-expanded={abierto}
        onClick={() => setAbierto(!abierto)}>
        {logo ? <img className="square" src={logo} alt="" /> : <span className="square" />}
        {nombre}
        <span className="caret"></span>
      </button>
      {abierto && <div className="tb-menu tb-menu-izq" role="menu">
        {sesion.locales.map(local => {
          const id = Number(local.id);
          const estado = estados[id] || 'cerrado';
          const estadoTexto = ESTADOS_LOCAL.find(item => item.id === estado)?.texto || 'Cerrado';
          return <button key={id} type="button" role="menuitemradio"
            aria-checked={id === localId} className={`tb-item ${id === localId ? 'sel' : ''}`}
            onClick={() => elegir(id)}>
            {perfiles[id]?.logo
              ? <img className="tb-miniatura" src={perfiles[id].logo} alt="" />
              : <span className={`tb-punto ${estado}`} />}
            <span><strong>{perfiles[id]?.nombre || local.business_name}</strong><small>{estadoTexto}</small></span>
          </button>;
        })}
      </div>}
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
        <div className="tb-menu tb-menu-usuario" role="menu">
          <button type="button" role="menuitem" className="tb-item" onClick={() => { setAbierto(false); navigate(RUTA_EDITAR_PERFIL); }}>
            <span><strong>Editar perfil del local</strong></span>
          </button>
          <button type="button" role="menuitem" className="tb-item peligro" onClick={cerrarSesion}>
            <span><strong>Cerrar sesión</strong></span>
          </button>
        </div>
      )}
    </div>
  );
}


