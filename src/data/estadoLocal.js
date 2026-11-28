import { useSyncExternalStore } from 'react';
import { cambiarEstadoApi, mensajeApi } from './venueApi';
import {
  leerDemo,
  guardarDemo,
  escucharDemo
} from './persistenciaDemo';

// Estados que puede tener cualquier local.
export const ESTADOS_LOCAL = [
  {
    id: 'abierto',
    texto: 'Abierto',
    titulo: 'Abierto',
    desc: 'Recibes pedidos con normalidad',
    detalle: 'Recibiendo pedidos con normalidad.'
  },
  {
    id: 'suspendido',
    texto: 'Suspendido',
    titulo: 'Recepción suspendida',
    desc: 'Pausa la recepción de pedidos nuevos',
    detalle:
      'Sigues visible en el directorio, pero no aceptas nuevos pedidos.'
  },
  {
    id: 'cerrado',
    texto: 'Cerrado',
    titulo: 'Cerrado',
    desc: 'No recibes pedidos',
    detalle:
      'Apareces como cerrado hasta tu próximo horario de atención.'
  }
];

// Estado inicial de cada local de demostración.
const ESTADOS_INICIALES = {
  1: 'abierto',
  2: 'abierto',
  3: 'abierto',
  4: 'cerrado'
};

const CLAVE = 'campuspide.hu3.estadosLocales';
const CLAVE_ANTERIOR = 'campuspide.estadoLocal';

const estadoValido = estado =>
  ESTADOS_LOCAL.some(opcion => opcion.id === estado);

// Comprueba que los datos guardados tengan locales y estados válidos.
function validarEstados(valor) {
  return (
    valor !== null &&
    typeof valor === 'object' &&
    !Array.isArray(valor) &&
    Object.entries(valor).every(
      ([idLocal, estado]) =>
        Object.hasOwn(ESTADOS_INICIALES, idLocal) &&
        estadoValido(estado)
    )
  );
}

// Recupera los estados del navegador.
// Si todavía existe el formato anterior, lo aplica solo a Central.
function cargarEstados() {
  const guardados = leerDemo(CLAVE, null, validarEstados);

  if (guardados !== null) {
    return {
      ...ESTADOS_INICIALES,
      ...guardados
    };
  }

  const iniciales = { ...ESTADOS_INICIALES };

  try {
    const anterior = localStorage.getItem(CLAVE_ANTERIOR);

    if (estadoValido(anterior)) {
      iniciales[1] = anterior;
    }
  } catch {
    // Sin acceso al almacenamiento, usa los valores iniciales.
  }

  return iniciales;
}

let estados = cargarEstados();

const listeners = new Set();

function subscribe(listener) {
  listeners.add(listener);

  return () => listeners.delete(listener);
}

function getSnapshot() {
  return estados;
}

function avisarCambios() {
  listeners.forEach(listener => listener());
}

// Permite consultar todos los estados desde el selector y el catálogo.
export function useEstadosLocales() {
  return useSyncExternalStore(
    subscribe,
    getSnapshot,
    getSnapshot
  );
}

// Consulta el estado de un local concreto.
// Por ahora, las pantallas que no pasan un id siguen usando Central.
export function useEstadoLocal(idLocal = 1) {
  const actuales = useEstadosLocales();

  return actuales[idLocal] ?? 'cerrado';
}

// Cambia únicamente el estado del local indicado.
export async function cambiarEstadoLocal(nuevoEstado, idLocal = 1) {
  if (!Object.hasOwn(ESTADOS_INICIALES, idLocal)) return;
  if (!estadoValido(nuevoEstado)) return;
  if (estados[idLocal] === nuevoEstado) return;

  try {
    await cambiarEstadoApi(idLocal, nuevoEstado);
  } catch (error) {
    window.alert(`No se pudo cambiar el estado: ${mensajeApi(error)}`);
    return;
  }

  estados = {
    ...estados,
    [idLocal]: nuevoEstado
  };

  guardarDemo(CLAVE, estados);
  avisarCambios();
}

export function sincronizarEstadoVenue(venue) {
  const id = Number(venue.id);
  const estado = String(venue.status?.name || '').toLowerCase();
  estados = { ...estados, [id]: estadoValido(estado) ? estado : 'cerrado' };
  avisarCambios();
}

// Recibe cambios hechos desde otras pestañas del mismo origen.
escucharDemo(CLAVE, valor => {
  if (valor !== null && !validarEstados(valor)) return;

  estados = {
    ...ESTADOS_INICIALES,
    ...(valor ?? {})
  };

  avisarCambios();
});


// Local seleccionado en el panel del encargado.
const CLAVE_LOCAL_ACTIVO = 'campuspide.localActivo';

function cargarLocalActivo() {
  try {
    const id = Number(localStorage.getItem(CLAVE_LOCAL_ACTIVO));

    return Object.hasOwn(ESTADOS_INICIALES, id) ? id : 1;
  } catch {
    return 1;
  }
}


let localActivo = cargarLocalActivo();

function getLocalActivo() {
  return localActivo;
}

// Permite que distintos componentes consulten la misma selección.
export function useLocalActivo() {
  return useSyncExternalStore(
    subscribe,
    getLocalActivo,
    getLocalActivo
  );
}

// Cambia la selección y avisa a los componentes que la utilizan.
export function cambiarLocalActivo(id) {
  const idNumerico = Number(id);

  if (!Object.hasOwn(ESTADOS_INICIALES, idNumerico)) return;
  if (localActivo === idNumerico) return;

  localActivo = idNumerico;

  guardarDemo(CLAVE_LOCAL_ACTIVO, localActivo);
  avisarCambios();
}

// Sincroniza la selección entre pestañas.
escucharDemo(CLAVE_LOCAL_ACTIVO, valor => {
  const id = valor === null ? 1 : Number(valor);

  if (!Object.hasOwn(ESTADOS_INICIALES, id)) return;

  localActivo = id;
  avisarCambios();
});
