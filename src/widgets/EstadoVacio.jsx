// src/widgets/EstadoVacio.jsx
import React from 'react';

export default function EstadoVacio({ titulo, texto, accion }) {
  return (
    <div className="ev-caja" role="status">
      <div className="ev-icono" aria-hidden="true">▤</div>
      <h3 className="ev-titulo">{titulo}</h3>
      <p className="ev-texto">{texto}</p>
      {accion}
    </div>
  );
} 