// src/widgets/ModalConfirmar.jsx
// Diálogo de confirmación para acciones destructivas o irreversibles.
// Reutiliza los estilos del modal de rechazo (mr-).
import React, { useEffect } from 'react';

export default function ModalConfirmar({
  titulo, texto, boton = 'Confirmar', peligro = false, onCancelar, onConfirmar,
}) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onCancelar();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onCancelar]);

  return (
    <div className="mr-overlay" onMouseDown={(e) => e.target === e.currentTarget && onCancelar()}>
      <div className="mr-modal" role="alertdialog" aria-modal="true" aria-labelledby="mc-titulo" aria-describedby="mc-texto">
        <h2 id="mc-titulo" className="mr-titulo">{titulo}</h2>
        <p id="mc-texto" className="mr-sub">{texto}</p>
        <div className="mr-acciones">
          <button type="button" className="ped-btn" onClick={onCancelar}>Volver</button>
          <button type="button" className={`ped-btn ${peligro ? 'danger' : 'dark'}`} onClick={onConfirmar} autoFocus>
            {boton}
          </button>
        </div>
      </div>
    </div>
  );
}