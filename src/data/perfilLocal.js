import { leerDemo, guardarDemo, escucharDemo } from './persistenciaDemo';
// src/data/perfilLocal.js
// Datos del perfil del local, compartidos entre PerfilLocal y EditarPerfil (de ejemplo; luego vendrán del backend).
// Las fotos de ejemplo están en public/assets/img; las que sube el encargado son temporales.
import { useSyncExternalStore } from 'react';
import { obtenerLocalApi, obtenerLocalesApi } from './venueApi';

export const MAX_GALERIA = 4;

const FOTOS_EJEMPLO = {
  1: ['/assets/img/local-1.jfif', '/assets/img/mostrador.jpg', '/assets/img/pedido_mostrador.jpg'],
  2: ['/assets/img/local-2.jfif', '/assets/img/productos/sandwich-pollo.jpg', '/assets/img/productos/sandwich-mixto.jpg'],
  3: ['/assets/img/local-3.jfif', '/assets/img/productos/cappuccino.jpg', '/assets/img/productos/brownie.jpg'],
  4: ['/assets/img/local-4.jfif', '/assets/img/productos/jugo-naranja.jpg', '/assets/img/productos/jugo-surtido.jpg']
};

const PERFIL_CENTRAL = {
  nombre: 'Cafetería Central',
  ubicacion: 'Pabellón A, primer piso',
  sede: 'Sede Monterrico',
  ruc: '20512345678',
  descripcion:
    'Desayunos, menú del día y café pasado. Atendemos pedidos anticipados desde las 07:00 con recojo en el mostrador principal del pabellón A.',
  correo: 'cafeteriacentral@ulima.edu.pe',
  telefono: '945 112 330',
  preparacion: '12 minutos',
  calificacion: '4.6 · 128 calificaciones',
  logo: null,       // URL de la imagen o null
  galeria: FOTOS_EJEMPLO[1],
};


//SEPARACIÓN DE PERFILES
function crearPerfil(idLocal, nombre, ubicacion, preparacion) {
  return {
    ...PERFIL_CENTRAL,
    nombre,
    ubicacion,
    preparacion,
    descripcion: 'Información del local pendiente de completar.',
    ruc: '',
    correo: '',
    telefono: '',
    calificacion: 'Sin calificaciones',
    logo: null,
    galeria: FOTOS_EJEMPLO[idLocal]
  };
}

const PERFILES_INICIALES = {
  1: PERFIL_CENTRAL,

  2: crearPerfil(
    2,
    'Sanguchería pabellón E',
    'Pabellón E',
    '10 minutos'
  ),

  3: crearPerfil(
    3,
    'Café de Biblioteca',
    'Biblioteca, piso 1',
    '6 minutos'
  ),

  4: crearPerfil(
    4,
    'Juguería La Fuente',
    'Patio central',
    '8 minutos'
  )
};
//SEPARACIÓN DE PERFILES


let perfil = { ...PERFIL_CENTRAL };

const CLAVE_HU3 = 'campuspide.hu3.perfil';
const validarHU3 = v => Boolean(v && typeof v.nombre === 'string' && Array.isArray(v.galeria));

// Al recargar, las URL blob: de fotos subidas ya no existen.
// Un perfil antiguo sin fotos recibe ejemplos; si el encargado vació su galería, se respeta.
function conFotosIniciales(datos, idLocal) {
  const galeria = datos.galeria.filter(url => typeof url === 'string' && !url.startsWith('blob:'));
  const habiaFotosTemporales = galeria.length !== datos.galeria.length;
  return {
    ...datos,
    logo: typeof datos.logo === 'string' && datos.logo.startsWith('blob:') ? null : datos.logo,
    galeria: galeria.length || (datos.galeriaEditada && !habiaFotosTemporales)
      ? galeria
      : FOTOS_EJEMPLO[idLocal]
  };
}

//RECUPERACIÓN DE PERFILES GUARDADOS
const inicialHU3 = perfil;
// Recupera los datos de Central guardados con el formato anterior.
const centralGuardado = leerDemo(
  CLAVE_HU3,
  PERFIL_CENTRAL,
  validarHU3
);

// Recupera cada perfil usando su propio identificador.
let perfiles = Object.fromEntries(
  Object.entries(PERFILES_INICIALES).map(([id, inicial]) => {
    const guardado = leerDemo(
      `${CLAVE_HU3}.${id}`,
      id === '1' ? centralGuardado : inicial,
      validarHU3
    );
    return [id, conFotosIniciales(guardado, id)];
  })
);
// Mantiene funcionando el código actual mientras lo conectamos.
perfil = perfiles[1];
//RECUPERACIÓN DE PERFILES GUARDADOS


//CONSULTAR Y GUARDAR CAMBIOS
const listeners = new Set();

const subscribe = listener => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const getSnapshot = (idLocal = 1) =>
  perfiles[idLocal] ?? perfiles[1];

// Consulta el perfil del local indicado.
export function usePerfilLocal(idLocal = 1) {
  return useSyncExternalStore(
    subscribe,
    () => getSnapshot(idLocal),
    () => getSnapshot(idLocal)
  );
}

export function verPerfilLocal(idLocal = 1) {
  return getSnapshot(idLocal);
}

// Guarda los cambios únicamente en ese local.
export function guardarPerfilLocal(cambios, idLocal = 1) {
  if (!Object.hasOwn(PERFILES_INICIALES, idLocal)) return;

  perfiles = {
    ...perfiles,
    [idLocal]: {
      ...perfiles[idLocal],
      ...cambios,
      galeriaEditada: Object.hasOwn(cambios, 'galeria') ? true : perfiles[idLocal].galeriaEditada
    }
  };

  guardarDemo(`${CLAVE_HU3}.${idLocal}`, perfiles[idLocal]);
  listeners.forEach(listener => listener());
}

// Recibe los cambios realizados en otras pestañas.
Object.keys(PERFILES_INICIALES).forEach(id => {
  escucharDemo(`${CLAVE_HU3}.${id}`, valor => {
    if (valor !== null && !validarHU3(valor)) return;

    perfiles = {
      ...perfiles,
      [id]: conFotosIniciales(
        valor ?? (id === '1' ? centralGuardado : PERFILES_INICIALES[id]),
        id
      )
    };

    listeners.forEach(listener => listener());
  });
});
//CONSULTAR Y GUARDAR CAMBIOS


//Consultar los perfiles de los cuatro locales juntos.
export function usePerfilesLocales() {
  return useSyncExternalStore(
    subscribe,
    () => perfiles,
    () => perfiles
  );
}
//Consultar los perfiles de los cuatro locales juntos.

export function sincronizarPerfilVenue(venue) {
  const id = Number(venue.id);
  perfiles = {
    ...perfiles,
    [id]: {
      nombre: venue.business_name,
      ubicacion: venue.campus_location || '',
      sede: venue.campus_site?.name || 'Sede Monterrico',
      ruc: venue.ruc || '',
      descripcion: venue.description || '',
      correo: venue.email || '',
      telefono: venue.phone || '',
      preparacion: `${venue.pickup_slot_minutes || 0} minutos`,
      calificacion: 'Sin calificaciones',
      logo: venue.logo_url,
      galeria: (venue.photos || []).map(foto => foto.url),
      fotos: venue.photos || [],
    },
  };
  listeners.forEach(listener => listener());
  return perfiles[id];
}

export async function cargarPerfilApi(idLocal) {
  return sincronizarPerfilVenue(await obtenerLocalApi(idLocal));
}

export async function cargarPerfilesApi() {
  const venues = await obtenerLocalesApi();
  venues.forEach(sincronizarPerfilVenue);
  return venues;
}
