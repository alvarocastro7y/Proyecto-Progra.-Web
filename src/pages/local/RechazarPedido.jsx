// src/pages/local/RechazarPedido.jsx
import React, { useEffect, useState } from 'react';
import { MOTIVOS_RECHAZO } from '../data/pedidosStore';

const MAX = 160;

// Modal 5.3 · el motivo es obligatorio y el comensal lo verá en su detalle.
export default function ModalRechazo({ codigo, onCancelar, onConfirmar }) {
  const [motivo, setMotivo] = useState('');
  const [detalle, setDetalle] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onCancelar();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onCancelar]);

  const confirmar = () => {
    if (!motivo) return setError('Selecciona un motivo para continuar.');
    if (motivo === 'otro' && !detalle.trim()) return setError('Cuéntale al comensal cuál es el motivo.');
    const texto = MOTIVOS_RECHAZO.find((m) => m.id === motivo).texto;
    onConfirmar(texto, detalle.trim());
  };

  return (
    <div className="mr-overlay" onMouseDown={(e) => e.target === e.currentTarget && onCancelar()}>
      <div className="mr-modal" role="dialog" aria-modal="true" aria-labelledby="mr-titulo">
        <h2 id="mr-titulo" className="mr-titulo">Rechazar el pedido {codigo}</h2>
        <p className="mr-sub">El motivo será visible para el comensal en el detalle de su pedido.</p>

        <fieldset className="mr-fieldset">
          <legend className="np-label">MOTIVO · OBLIGATORIO</legend>
          {MOTIVOS_RECHAZO.map((m) => (
            <label key={m.id} className="mr-radio">
              <input type="radio" name="motivo" value={m.id} checked={motivo === m.id}
                onChange={() => { setMotivo(m.id); setError(''); }} />
              <span>{m.texto}</span>
            </label>
          ))}
        </fieldset>

        <label className="np-label" htmlFor="mr-detalle">DETALLE PARA EL COMENSAL</label>
        <textarea id="mr-detalle" className="np-input" rows={3} maxLength={MAX} value={detalle}
          onChange={(e) => { setDetalle(e.target.value); setError(''); }}
          placeholder="Ej.: Se terminó el menú ejecutivo antes de tu franja de recojo." />
        <p className="np-hint">Máximo {MAX} caracteres. Van {detalle.length}.</p>
        {error && <p className="np-error" role="alert">{error}</p>}

        <div className="mr-acciones">
          <button type="button" className="ped-btn" onClick={onCancelar}>Volver</button>
          <button type="button" className="ped-btn danger" onClick={confirmar}>Rechazar pedido</button>
        </div>
      </div>
    </div>
  );
}
