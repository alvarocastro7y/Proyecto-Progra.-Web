
// src/data/catalogo.js
import { useEffect, useState } from 'react';
import axios from 'axios';
import { CLAVE_AVISO } from './avisoCambios';
import { diaActualLima, nombreDiaLima } from './diaLima';

// Cada cuánto se vuelve a consultar la API aunque nadie avise (ms).
const REFRESCO_MS = 30000;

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

// Varias pantallas consultan el mismo catálogo. Compartir la carga evita
// duplicar decenas de peticiones al entrar o volver a enfocar la pestaña.
let cargaEnCurso = null;

function consultarCatalogo() {
  if (cargaEnCurso) return cargaEnCurso;
  cargaEnCurso = (async () => {
    const respuesta = await axios.get('/api/v1/venues');
    const venues = respuesta.data.data;
    if (!Array.isArray(venues)) throw new Error('La lista de locales no es válida.');
    const hoy = diaActualLima();
    const locales = venues.map(venue => {
      const horario = venue.schedules?.find(item => Number(item.weekday) === hoy);
      const estado = String(venue.status?.name || '').toLowerCase();
      return {
        id: Number(venue.id), nombre: venue.business_name,
        ubicacion: venue.campus_location || '', descripcion: venue.description || '',
        imagen: venue.photos?.[0]?.url || venue.logo_url || '/assets/img/local-1.jfif',
        estado: estado === 'abierto' ? 'abierto' : estado === 'suspendido' ? 'suspendido' : 'cerrado',
        preparacion: Number(venue.pickup_slot_minutes) || 10,
        apertura: horario?.opens_at?.slice(0, 5) || '00:00',
        cierre: horario?.closes_at?.slice(0, 5) || '00:00',
        sinHorarioHoy: !horario || horario.is_closed,
        diaHorario: nombreDiaLima(hoy),
      };
    });
    const cartas = await Promise.all(locales.map(local =>
      axios.get('/api/v1/local/carta', { params: { venue_id: local.id } }).then(response => ({ idLocal: local.id, ...response.data.data }))
    ));
    const productos = cartas.flatMap(carta => carta.productos.map(producto => ({ ...producto, idLocal: carta.idLocal })));
    const opciones = [];
    const vigentes = productos.filter(producto => !producto.retirado);
    // El pool SQL es pequeño; no solicitar todos los grupos a la vez.
    for (let i = 0; i < vigentes.length; i += 4) {
      const lote = await Promise.all(vigentes.slice(i, i + 4).map(async producto => {
        const response = await axios.get(`/api/v1/local/productos/${producto.id}/grupos`);
        return [producto.id, response.data.data];
      }));
      opciones.push(...lote);
    }
    return { locales, productos, cartas, grupos: Object.fromEntries(opciones) };
  })();
  cargaEnCurso.finally(() => { cargaEnCurso = null; }).catch(() => {});
  return cargaEnCurso;
}

export function useCatalogo(idLocal = 1) {
  const [catalogo, setCatalogo] = useState({ locales: [], productos: [], categorias: [], grupos: {}, cargando: true, error: null });
  useEffect(() => {
    let activo = true;
    const cargar = async () => {
      try {
        const { locales, productos, cartas, grupos } = await consultarCatalogo();
        const categorias = cartas.find(carta => carta.idLocal === Number(idLocal))?.categorias || [];
        if (activo) setCatalogo({ locales, productos, categorias, grupos, cargando: false, error: null });
      } catch (error) {
        if (activo) setCatalogo(actual => ({ ...actual, cargando: false, error: error.response?.data?.message || error.message }));
      }
    };
    cargar();
    // El panel del local es otra pestaña: se refresca al volver a ella, cuando ella avisa
    // (evento storage) y cada cierto tiempo, para ver altas, ediciones, retiros y agotados.
    const alVolver = () => { if (document.visibilityState === 'visible') cargar(); };
    const alAvisar = evento => { if (evento.key === CLAVE_AVISO) cargar(); };
    const temporizador = setInterval(alVolver, REFRESCO_MS);
    window.addEventListener('focus', cargar);
    window.addEventListener('carta:cambio', cargar);
    window.addEventListener('storage', alAvisar);
    document.addEventListener('visibilitychange', alVolver);
    return () => {
      activo = false;
      clearInterval(temporizador);
      window.removeEventListener('focus', cargar);
      window.removeEventListener('carta:cambio', cargar);
      window.removeEventListener('storage', alAvisar);
      document.removeEventListener('visibilitychange', alVolver);
    };
  }, [idLocal]);
  return catalogo;
}
