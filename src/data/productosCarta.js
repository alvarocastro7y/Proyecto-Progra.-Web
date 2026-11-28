import { leerDemo, guardarDemo, escucharDemo } from './persistenciaDemo';
// src/data/productosCarta.js
// Productos compartidos entre MiCarta y NuevoProducto (de ejemplo; luego vendrán del backend)
// Cada producto puede estar: disponible, agotado del día (disponible: false) o retirado de la carta (retirado: true).
import { useSyncExternalStore } from 'react';

let productos = [
  { id: 1, categoria: 'desayunos', nombre: 'Sándwich de pollo deshilachado', descripcion: 'Pan francés, pollo deshilachado y salsa criolla · 8 min · 3 grupos de opciones', precio: 9.5, disponible: true },
  { id: 2, categoria: 'desayunos', nombre: 'Pan con palta', descripcion: 'Pan ciabatta, palta fuerte y tomate · 6 min · 1 grupo de opciones', precio: 8.5, disponible: true },
  { id: 3, categoria: 'desayunos', nombre: 'Ensalada de frutas', descripcion: 'Papaya, piña, plátano y miel · 5 min', precio: 7.0, disponible: false },
  { id: 4, categoria: 'desayunos', nombre: 'Tostadas con mermelada', descripcion: 'Pan de molde, mermelada de fresa y mantequilla · 4 min', precio: 5.5, disponible: true },
  { id: 5, categoria: 'desayunos', nombre: 'Café pasado', descripcion: 'Café de Chanchamayo, taza de 8 oz · 3 min · 2 grupos de opciones', precio: 3.5, disponible: true },

  { id: 6, categoria: 'sandwiches', nombre: 'Sándwich de pavo', descripcion: 'Pan de molde, pavo, queso y lechuga · 6 min', precio: 8.0, disponible: true },
  { id: 7, categoria: 'sandwiches', nombre: 'Sándwich mixto', descripcion: 'Jamón y queso a la plancha · 5 min', precio: 6.5, disponible: true },
  { id: 8, categoria: 'sandwiches', nombre: 'Triple clásico', descripcion: 'Palta, tomate y huevo · 7 min', precio: 7.5, disponible: false },
  { id: 9, categoria: 'sandwiches', nombre: 'Hamburguesa de la casa', descripcion: 'Carne de res, queso y papas al hilo · 10 min', precio: 12.0, disponible: true },

  { id: 10, categoria: 'menu', nombre: 'Menú ejecutivo', descripcion: 'Entrada, segundo y refresco · 12 min', precio: 12.0, disponible: true },
  { id: 11, categoria: 'menu', nombre: 'Menú light', descripcion: 'Ensalada, plato de fondo ligero y refresco · 12 min', precio: 11.0, disponible: true },

  { id: 12, categoria: 'jugos', nombre: 'Jugo de naranja', descripcion: 'Naranja recién exprimida, vaso de 12 oz · 4 min', precio: 5.0, disponible: true },
  { id: 13, categoria: 'jugos', nombre: 'Limonada frozen', descripcion: 'Limón, hielo y azúcar · 3 min', precio: 5.5, disponible: true },
  { id: 14, categoria: 'jugos', nombre: 'Chicha morada', descripcion: 'Jarra personal · 2 min', precio: 4.0, disponible: false },
  { id: 15, categoria: 'jugos', nombre: 'Emoliente', descripcion: 'Caliente, vaso de 12 oz · 3 min', precio: 3.0, disponible: true },

  { id: 16, categoria: 'snacks', nombre: 'Empanada de carne', descripcion: 'Horneada, porción individual · 4 min', precio: 4.5, disponible: true },
  { id: 17, categoria: 'snacks', nombre: 'Keke de zanahoria', descripcion: 'Porción individual · 2 min', precio: 3.5, disponible: true },

  { id: 18, categoria: 'postres', nombre: 'Gelatina de fresa', descripcion: 'Vaso de 6 oz · 1 min', precio: 3.0, disponible: true },

];

const OTROS_PRODUCTOS = [
  { id: 201, idLocal: 2, categoria: 'sandwiches', nombre: 'Sándwich de pollo', descripcion: 'Pollo, lechuga y mayonesa · 8 min', precio: 9, disponible: true },
  { id: 202, idLocal: 2, categoria: 'sandwiches', nombre: 'Sándwich vegetariano', descripcion: 'Palta, queso y tomate · 6 min', precio: 8, disponible: true },
  { id: 203, idLocal: 2, categoria: 'jugos', nombre: 'Limonada', descripcion: 'Vaso personal · 3 min', precio: 4, disponible: false },
  { id: 301, idLocal: 3, categoria: 'cafe', nombre: 'Cappuccino', descripcion: 'Espresso con leche espumada · 5 min', precio: 7, disponible: true },
  { id: 302, idLocal: 3, categoria: 'postres', nombre: 'Brownie', descripcion: 'Chocolate y nueces · 2 min', precio: 5, disponible: true },
  { id: 401, idLocal: 4, categoria: 'jugos', nombre: 'Jugo surtido', descripcion: 'Frutas de estación · 4 min', precio: 6, disponible: true },
];

const FOTOS_INICIALES = {
  1: 'sandwich-pollo-deshilachado.jpg', 2: 'pan-con-palta.jpg',
  3: 'ensalada-frutas.jpg', 4: 'tostadas-mermelada.jpg',
  5: 'cafe-pasado.jpg', 6: 'sandwich-pavo.jpg',
  7: 'sandwich-mixto.jpg', 8: 'triple-clasico.jpg',
  9: 'hamburguesa.jpg', 10: 'menu-ejecutivo.jpg',
  11: 'menu-light.jpg', 12: 'jugo-naranja.jpg',
  13: 'limonada-frozen.jpg', 14: 'chicha-morada.jpg',
  15: 'emoliente.jpg', 16: 'empanada-carne.jpg',
  17: 'keke-zanahoria.jpg', 18: 'gelatina-fresa.jpg',
  201: 'sandwich-pollo.jpg', 202: 'sandwich-vegetariano.jpg',
  203: 'limonada.jpg', 301: 'cappuccino.jpg',
  302: 'brownie.jpg', 401: 'jugo-surtido.jpg'
};
const conFotoInicial = producto => ({
  ...producto,
  idLocal: producto.idLocal ?? 1,
  foto: typeof producto.foto === 'string' && producto.foto && !producto.foto.startsWith('blob:')
    ? producto.foto
    : FOTOS_INICIALES[producto.id]
      ? `/assets/img/productos/${FOTOS_INICIALES[producto.id]}`
      : null
});

const CLAVE_HU3 = 'campuspide.hu3.productosPorLocal';

const validarHU3 = v => Boolean(Array.isArray(v) && v.every(p => p && Number.isInteger(p.id) && typeof p.nombre === 'string' && typeof p.descripcion === 'string' && Number.isFinite(p.precio) && p.precio >= 0));

// Recupera los productos que ya tenías guardados.
const anteriores = leerDemo(
  'campuspide.hu3.productos',
  productos,
  validarHU3
).map(conFotoInicial);

// Añade los productos de los otros locales sin repetir identificadores.
const inicialHU3 = [
  ...anteriores,
  ...OTROS_PRODUCTOS.filter(
    nuevo => !anteriores.some(producto => producto.id === nuevo.id)
  )
];

// Recupera la lista unificada, si ya fue guardada.
productos = leerDemo(
  CLAVE_HU3,
  inicialHU3,
  validarHU3
).map(conFotoInicial);

const listeners = new Set();
const emit = () => { guardarDemo(CLAVE_HU3, productos); listeners.forEach(l => l()); };
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };
const getSnapshot = () => productos;

//SE CAMBIÓ DE CONST A FUNCTION

//Permite consultar los productos de un local concreto. Los productos antiguos que no tengan idLocal se consideran de Central
export function useProductos(idLocal = null) {
  const lista = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getSnapshot
  );

  if (idLocal === null) return lista;

  return lista.filter(
    producto => (producto.idLocal ?? 1) === Number(idLocal)
  );
}

// Agotados del día del local seleccionado

export const useAgotados = (idLocal = 1) =>
  useProductos(idLocal).filter(
    producto => !producto.disponible && !producto.retirado
  ).length;


export const verProductos = () => [...productos];

export function agregarProducto(producto) {
  productos = [...productos, { ...producto, idLocal: producto.idLocal ?? 1, id: Date.now() }];
  emit();
}
export const buscarProducto = (id) => productos.find((p) => p.id === Number(id));

export function actualizarProducto(id, cambios) {
  productos = productos.map((p) => (p.id === Number(id) ? { ...p, ...cambios } : p));
  emit();
}
// Mantiene al día «N grupos de opciones» en la descripción del producto.
export function fijarGruposOpciones(id, cantidad) {
  productos = productos.map((p) => {
    if (p.id !== Number(id)) return p;
    const partes = p.descripcion.split(' · ').filter((t) => !/^\d+ grupos? de opciones$/.test(t));
    if (cantidad > 0) partes.push(`${cantidad} ${cantidad === 1 ? 'grupo' : 'grupos'} de opciones`);
    return { ...p, descripcion: partes.join(' · ') };
  });
  emit();
}
export function quitarProducto(id) {
  productos = productos.filter((p) => p.id !== id);
  emit();
}
export function cambiarDisponibilidad(id, disponible) {
  productos = productos.map((p) => (p.id === id ? { ...p, disponible } : p));
  emit();
}

//El contador y el restablecimiento ahora pueden recibir un local concreto.
export function restablecerDisponibilidad(idLocal = 1) {
  productos = productos.map(producto => {
    const pertenece = producto.idLocal === Number(idLocal);

    if (!pertenece || producto.retirado) {
      return producto;
    }

    return {
      ...producto,
      disponible: true
    };
  });
  emit();
}

// Retirado de la carta: el producto se conserva (con su foto y opciones) pero
// deja de mostrarse al comensal. Se puede reponer cuando se quiera.
export function retirarProducto(id) {
  productos = productos.map((p) => (p.id === id ? { ...p, retirado: true } : p));
  emit();
}
export function reponerProducto(id) {
  productos = productos.map((p) => (p.id === id ? { ...p, retirado: false } : p));
  emit();
}
// Para la carta que ve el comensal (HU-3): solo los que no están retirados
export const visiblesParaComensal = (lista) => lista.filter((p) => !p.retirado);
// Sincroniza los cambios de HU-2 en otras pestañas del mismo navegador.
escucharDemo(CLAVE_HU3, valor => {
  if (valor !== null && !validarHU3(valor)) return;
  productos = (valor === null ? inicialHU3 : valor).map(conFotoInicial);
  listeners.forEach(l => l());
});
