import { useSyncExternalStore } from 'react';
import { cambiarEstadoApi, obtenerMisLocalesApi, mensajeApi } from './venueApi';
import { sincronizarPerfilVenue } from './perfilLocal';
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

// Los estados llegan de la base (GET /api/v1/local/venues/me); ya no hay ids fijos.
const ESTADOS_INICIALES = {};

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
        Number.isInteger(Number(idLocal)) &&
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
  if (!Number.isInteger(Number(idLocal)) || Number(idLocal) <= 0) return;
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


// Los locales autorizados vienen del servidor. Solo se recuerda el id elegido;
// al iniciar sesión se valida de nuevo para no reutilizar un local ajeno.
const CLAVE_LOCAL_ACTIVO = 'campuspide.localActivo';
let sesionLocal = { id: null, locales: [], listo: false, error: '' };

const subscribeSesion = subscribe;
const getSesionLocal = () => sesionLocal;
const getLocalActivo = () => sesionLocal.id;

// Id del local del encargado (null mientras se carga).
export function useLocalActivo() {
  return useSyncExternalStore(subscribeSesion, getLocalActivo, getLocalActivo);
}

// Estado de la carga: { id, locales, listo, error }.
export function useSesionLocal() {
  return useSyncExternalStore(subscribeSesion, getSesionLocal, getSesionLocal);
}

// El selector solo acepta locales que la API vinculó a esta sesión.
export function cambiarLocalActivo(idLocal) {
  const id = Number(idLocal);
  if (!sesionLocal.locales.some(local => Number(local.id) === id) || id === sesionLocal.id) return;
  sesionLocal = { ...sesionLocal, id };
  guardarDemo(CLAVE_LOCAL_ACTIVO, id);
  avisarCambios();
}

// Carga todos los locales gestionables y recupera el último que fue elegido.
export async function cargarLocalActivo() {
  sesionLocal = { id: null, locales: [], listo: false, error: '' };
  avisarCambios();
  try {
    const locales = await obtenerMisLocalesApi();
    if (!Array.isArray(locales) || locales.length === 0) throw new Error('Tu cuenta no tiene locales asociados.');
    locales.forEach(venue => {
      sincronizarPerfilVenue(venue);
      sincronizarEstadoVenue(venue);
    });
    const recordado = leerDemo(CLAVE_LOCAL_ACTIVO, null, Number.isInteger);
    const elegido = locales.find(venue => Number(venue.id) === recordado) || locales[0];
    sesionLocal = { id: Number(elegido.id), locales, listo: true, error: '' };
  } catch (error) {
    sesionLocal = { id: null, locales: [], listo: false, error: mensajeApi(error) };
  }
  avisarCambios();
}
