
// src/data/catalogo.js
import { useProductos } from './productosCarta';
import { useGrupos } from './opcionesCarta';
import { useCategorias } from './categoriasCarta';
import { usePerfilesLocales } from './perfilLocal';
import { useHorario } from './horarioLocal';
import { useEstadosLocales } from './estadoLocal';

export const LOCALES_SEMILLA = [
  { id: 1, nombre: 'Coffee Break', ubicacion: 'Edificio Q, primer piso', apertura: '07:30', cierre: '19:00', preparacion: 12, estado: 'abierto', imagen: '/assets/img/local-1.jfif' },
  { id: 2, nombre: 'Sabor Criollo', ubicacion: 'Pabellón A, segundo piso', apertura: '11:00', cierre: '16:00', preparacion: 10, estado: 'abierto', imagen: '/assets/img/local-2.jfif' },
  { id: 3, nombre: 'Café de Biblioteca', ubicacion: 'Biblioteca, piso 1', apertura: '08:00', cierre: '20:00', preparacion: 6, estado: 'abierto', imagen: '/assets/img/local-3.jfif' },
  { id: 4, nombre: 'Juguería La Fuente', ubicacion: 'Patio central', apertura: '09:00', cierre: '18:00', preparacion: 8, estado: 'cerrado', imagen: '/assets/img/local-4.jfif' },
];

// Las pantallas actuales de HU-2 administran Cafetería Central (id 1).
// Los otros locales tienen semillas independientes para probar un carrito de un solo local.

export const soles = valor => `S/ ${Number(valor).toFixed(2)}`;

export const minutosProducto = producto =>
  Number(producto.descripcion?.match(/(?:^| · )(\d+) min(?: · |$)/)?.[1] || 5);

export const descripcionProducto = producto =>
  (producto.descripcion || '')
    .split(' · ')
    .filter(parte => !/^\d+ min$|^\d+ grupos? de opciones$/.test(parte))
    .join(' · ');

export function useCatalogo(idLocal = 1) {
  const productos = useProductos();
  const categorias = useCategorias(idLocal);
  const grupos = useGrupos();
  const perfiles = usePerfilesLocales();
  const horario = useHorario();
  const estados = useEstadosLocales();

  const diaSemana = [
    'Domingo',
    'Lunes',
    'Martes',
    'Miércoles',
    'Jueves',
    'Viernes',
    'Sábado'
  ][new Date().getDay()];

  const hoy = horario.find(dia => dia.dia === diaSemana);

  const locales = LOCALES_SEMILLA.map(local => {
    const perfil = perfiles[local.id];

    return {
      ...local,

      nombre: perfil?.nombre ?? local.nombre,
      ubicacion: perfil?.ubicacion ?? local.ubicacion,
      descripcion: perfil?.descripcion ?? '',
      preparacion:
        parseInt(perfil?.preparacion, 10) || local.preparacion,

      imagen: perfil?.galeria?.[0] || local.imagen,
      estado: estados[local.id] ?? local.estado,

      apertura:
        local.id === 1
          ? hoy?.apertura || local.apertura
          : local.apertura,

      cierre:
        local.id === 1
          ? hoy?.cierre || local.cierre
          : local.cierre,

      sinHorarioHoy:
        local.id === 1 && hoy ? !hoy.abierto : false
    };
  });

  return {
    locales,
    productos,
    categorias,
    grupos
  };
}
