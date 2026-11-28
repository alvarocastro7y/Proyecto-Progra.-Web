// src/partials/SidebarLocal.jsx
import { useLocalActivo } from '../data/estadoLocal';
import { useLocation, useNavigate } from 'react-router-dom';
import { rutaLocal } from '../routes/localRoutes';
import { useEnCola } from '../data/pedidosTienda';
import { useCartaApi } from '../data/cartaApi';

export default function SidebarLocal() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const enCola = useEnCola();
  const idLocal = useLocalActivo();
  const { productos } = useCartaApi(idLocal);
  const agotados = productos.filter((p) => !p.disponible && !p.retirado).length;
  
  const link = (id, texto, extra = null) => {
    const ruta = rutaLocal(id);
    const activa = id === 'perfil'
      ? (pathname === '/local' || pathname.startsWith('/local/perfil'))
      : pathname.replace(/\/$/, '') === ruta;
    return (
      <button
        type="button"
        onClick={() => navigate(ruta)}
        className={`side-link ${activa ? 'active' : ''}`}
        aria-current={activa ? 'page' : undefined}
      >
        <span>{texto}</span>
        {extra}
      </button>
    );
  };

  return (
    <aside className="sidebar">
      <div className="side-group">
        <span className="side-title">ATENCIÓN</span>
        {link('bandeja', 'Bandeja del día', enCola > 0 && <span className="count pill">{enCola}</span>)}
        {link('entrega', 'Entrega contra código')}
        {link('resumen', 'Resumen del día')}
      </div>

      <div className="side-group">
        <span className="side-title">CARTA</span>
        {link('carta', 'Mi carta')}
        {link('opciones', 'Opciones y agregados')}
        {link('agotados', 'Agotados del día', agotados > 0 && <span className="count">{agotados}</span>)}
      </div>

      <div className="side-group">
        <span className="side-title">LOCAL</span>
        {link('perfil', 'Perfil del local')}
        {link('horario', 'Horario de atención')}
        {link('reseñas', 'Reseñas')}
      </div>
    </aside>
  );
}
