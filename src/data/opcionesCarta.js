import { leerDemo, guardarDemo, escucharDemo } from './persistenciaDemo';
import { useSyncExternalStore } from 'react';

// grupos por id de producto
const GRUPOS_INICIALES = {
  1: [
    {
      id: 1, nombre: 'Tipo de pan', seleccion: 'unica', obligatorio: true,
      alternativas: [
        { nombre: 'Pan francés', precio: 0 },
        { nombre: 'Pan ciabatta', precio: 1 },
        { nombre: 'Pan integral', precio: 1.5 },
      ],
    },
    {
      id: 2, nombre: 'Agregados', seleccion: 'multiple', obligatorio: false,
      alternativas: [
        { nombre: 'Agregar queso', precio: 2 },
        { nombre: 'Palta extra', precio: 2.5 },
        { nombre: 'Doble porción de pollo', precio: 4 },
      ],
    },
    {
      id: 3, nombre: 'Para llevar', seleccion: 'unica', obligatorio: false,
      alternativas: [
        { nombre: 'En el local', precio: 0 },
        { nombre: 'Empaque para llevar', precio: 0.5 },
      ],
    },
  ],
  2: [
    {
      id: 4, nombre: 'Tipo de pan', seleccion: 'unica', obligatorio: true,
      alternativas: [
        { nombre: 'Ciabatta', precio: 0 },
        { nombre: 'Integral', precio: 1 },
      ],
    },
  ],
  5: [
    {
      id: 5, nombre: 'Tamaño', seleccion: 'unica', obligatorio: true,
      alternativas: [
        { nombre: 'Taza de 8 oz', precio: 0 },
        { nombre: 'Taza de 12 oz', precio: 1.5 },
      ],
    },
    {
      id: 6, nombre: 'Endulzante', seleccion: 'unica', obligatorio: false,
      alternativas: [
        { nombre: 'Azúcar blanca', precio: 0 },
        { nombre: 'Stevia', precio: 0.5 },
      ],
    },
  ],
};

/* ---- Store compartido: los grupos sobreviven al cambiar de pestaña ---- */
let grupos = GRUPOS_INICIALES;
const CLAVE_HU3 = 'campuspide.hu3.opciones';
const validarHU3 = v => Boolean(v && typeof v === 'object' && !Array.isArray(v) && Object.values(v).every(lista => Array.isArray(lista) && lista.every(g => g && Array.isArray(g.alternativas))));
const inicialHU3 = grupos;
grupos = leerDemo(CLAVE_HU3, grupos, validarHU3);


const listeners = new Set();
const emit = () => { guardarDemo(CLAVE_HU3, grupos); listeners.forEach(l => l()); };
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };

export const useGrupos = () => useSyncExternalStore(subscribe, () => grupos, () => grupos);

export function guardarGrupos(productoId, lista) {
  grupos = { ...grupos, [productoId]: lista };
  emit();
}
// Sincroniza los cambios de HU-2 en otras pestañas del mismo navegador.
escucharDemo(CLAVE_HU3, valor => {
  if (valor !== null && !validarHU3(valor)) return;
  grupos = valor === null ? inicialHU3 : valor;
  listeners.forEach(l => l());
});
