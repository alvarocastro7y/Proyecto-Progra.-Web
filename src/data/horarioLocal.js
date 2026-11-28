import { leerDemo, guardarDemo, escucharDemo } from './persistenciaDemo';
// src/data/horarioLocal.js
// Horario de atención guardado, compartido entre pantallas (de ejemplo; luego vendrá del backend).
import { useSyncExternalStore } from 'react';

let horario = [
  { dia: 'Lunes',     abierto: true,  apertura: '07:00', cierre: '19:00' },
  { dia: 'Martes',    abierto: true,  apertura: '07:00', cierre: '19:00' },
  { dia: 'Miércoles', abierto: true,  apertura: '07:00', cierre: '19:00' },
  { dia: 'Jueves',    abierto: true,  apertura: '07:00', cierre: '19:00' },
  { dia: 'Viernes',   abierto: true,  apertura: '07:00', cierre: '19:00' },
  { dia: 'Sábado',    abierto: true,  apertura: '08:00', cierre: '13:00' },
  { dia: 'Domingo',   abierto: false, apertura: '08:00', cierre: '13:00' },
];

const CLAVE_HU3 = 'campuspide.hu3.horario';
const validarHU3 = v => Boolean(Array.isArray(v) && v.length === 7 && v.every(d => d && typeof d.dia === 'string' && typeof d.apertura === 'string' && typeof d.cierre === 'string'));
const inicialHU3 = horario;
horario = leerDemo(CLAVE_HU3, horario, validarHU3);


const listeners = new Set();
const emit = () => { guardarDemo(CLAVE_HU3, horario); listeners.forEach(l => l()); };
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };
const getSnapshot = () => horario;

export const useHorario = () => useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

export function guardarHorario(dias) {
  horario = dias.map((d) => ({ ...d }));
  emit();
}
// Sincroniza los cambios de HU-2 en otras pestañas del mismo navegador.
escucharDemo(CLAVE_HU3, valor => {
  if (valor !== null && !validarHU3(valor)) return;
  horario = valor === null ? inicialHU3 : valor;
  listeners.forEach(l => l());
});
