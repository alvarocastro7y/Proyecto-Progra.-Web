// src/widgets/Avisos.jsx
// Avisos breves (toast) para confirmar el resultado de una acción.
// Uso desde cualquier archivo:  mostrarAviso('Pedido PED-4842 en preparación.');
//                               mostrarAviso('No se pudo guardar.', 'error');
import React, { useSyncExternalStore } from 'react';

const DURACION_MS = 4000;

let avisos = [];
let siguiente = 1;
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };
const getSnapshot = () => avisos;

export function cerrarAviso(id) {
  avisos = avisos.filter((a) => a.id !== id);
  emit();
}

// tipo: 'ok' (verde) | 'error' (rojo)
export function mostrarAviso(texto, tipo = 'ok') {
  const id = siguiente++;
  avisos = [...avisos, { id, texto, tipo }];
  emit();
  setTimeout(() => cerrarAviso(id), DURACION_MS);
}

// Se monta una sola vez, en LocalLayout.
export default function Avisos() {
  const lista = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  return (
    <div className="av-pila" role="status" aria-live="polite">
      {lista.map((a) => (
        <div key={a.id} className={`av-aviso ${a.tipo}`}>
          <span className="av-icono" aria-hidden="true">{a.tipo === 'error' ? '✕' : '✓'}</span>
          <p>{a.texto}</p>
          <button type="button" className="av-cerrar" aria-label="Cerrar aviso" onClick={() => cerrarAviso(a.id)}>×</button>
        </div>
      ))}
    </div>
  );
}