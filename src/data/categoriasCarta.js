import { leerDemo, guardarDemo, escucharDemo } from './persistenciaDemo';
// src/data/categoriasCarta.js
// Categorías de la carta (de ejemplo; luego vendrán del backend).
import { useSyncExternalStore } from 'react';
import { verProductos } from './productosCarta';

let categorias = [
  { id: 'desayunos',  nombre: 'Desayunos' },
  { id: 'sandwiches', nombre: 'Sándwiches' },
  { id: 'menu',       nombre: 'Menú del día' },
  { id: 'jugos',      nombre: 'Jugos y bebidas' },
  { id: 'snacks',     nombre: 'Snacks' },
  { id: 'postres',    nombre: 'Postres' },
  { id: 'cafe',       nombre: 'Café' },
];

//Prepara las categorías iniciales de cada local:
  //Central: las siete categorías actuales.
  //Sanguchería: sándwiches y bebidas.
  //Biblioteca: café y postres.
  //Juguería: jugos y bebidas.

const copiarCategorias = ids =>
  categorias
    .filter(categoria => ids.includes(categoria.id))
    .map(categoria => ({ ...categoria }));

const CATEGORIAS_INICIALES = {
  1: categorias.map(categoria => ({ ...categoria })),
  2: copiarCategorias(['sandwiches', 'jugos']),
  3: copiarCategorias(['cafe', 'postres']),
  4: copiarCategorias(['jugos']),
};

const CLAVE_HU3 = 'campuspide.hu3.categorias';
const validarHU3 = v => Boolean(Array.isArray(v) && v.length > 0 && v.every(c => c && typeof c.id === 'string' && typeof c.nombre === 'string'));
const inicialHU3 = categorias;
categorias = leerDemo(CLAVE_HU3, categorias, validarHU3);


//Prepara una lista independiente por local.
//Conserva las categorías que ya tenías en Central.
//Incluye las categorías usadas por productos existentes de los otros locales, para que no queden fuera de la carta.
//Carga las categorías guardadas de cada local, si existen.
const categoriasInicialesPorLocal = Object.fromEntries(
  Object.entries(CATEGORIAS_INICIALES).map(([idLocal, iniciales]) => {
    const usadas = new Set(
      verProductos()
        .filter(producto => (producto.idLocal ?? 1) === Number(idLocal))
        .map(producto => producto.categoria)
    );

    const adicionales = categorias.filter(
      categoria =>
        usadas.has(categoria.id) &&
        !iniciales.some(inicial => inicial.id === categoria.id)
    );

    return [
      idLocal,
      idLocal === '1'
        ? categorias
        : [...iniciales, ...adicionales],
    ];
  })
);

let categoriasPorLocal = Object.fromEntries(
  Object.entries(categoriasInicialesPorLocal).map(([idLocal, iniciales]) => [
    idLocal,
    leerDemo(`${CLAVE_HU3}.${idLocal}`, iniciales, validarHU3),
  ])
);

//Consultar, crear, renombrar y eliminar categorías ahora permiten indicar a qué local pertenecen
const listeners = new Set();

const subscribe = listener => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const getSnapshot = (idLocal = 1) =>
  categoriasPorLocal[idLocal] ?? categoriasPorLocal[1];

function guardarCategorias(idLocal, nuevasCategorias) {
  categoriasPorLocal = {
    ...categoriasPorLocal,
    [idLocal]: nuevasCategorias,
  };

  guardarDemo(`${CLAVE_HU3}.${idLocal}`, nuevasCategorias);
  listeners.forEach(listener => listener());
}

export function useCategorias(idLocal = 1) {
  return useSyncExternalStore(
    subscribe,
    () => getSnapshot(idLocal),
    () => getSnapshot(idLocal)
  );
}

export function useCategoriasPorLocal() {
  return useSyncExternalStore(
    subscribe,
    () => categoriasPorLocal,
    () => categoriasPorLocal
  );
}

const aId = nombre =>
  nombre.trim().toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export function validarNombreCategoria(
  nombre,
  idActual = null,
  idLocal = 1
) {
  const n = nombre.trim();
  const lista = getSnapshot(idLocal);

  if (!n) return 'Ingresa el nombre de la categoría.';

  if (n.length < 3 || n.length > 30) {
    return 'Debe tener entre 3 y 30 caracteres.';
  }

  if (lista.some(c =>
    c.id !== idActual &&
    c.nombre.toLowerCase() === n.toLowerCase()
  )) {
    return 'Ya existe una categoría con ese nombre.';
  }

  return '';
}

export function agregarCategoria(nombre, idLocal = 1) {
  const lista = getSnapshot(idLocal);
  let id = aId(nombre) || 'categoria';

  if (lista.some(c => c.id === id)) {
    id = `${id}-${Date.now()}`;
  }

  guardarCategorias(idLocal, [
    ...lista,
    { id, nombre: nombre.trim() },
  ]);

  return id;
}

export function renombrarCategoria(id, nombre, idLocal = 1) {
  guardarCategorias(
    idLocal,
    getSnapshot(idLocal).map(c =>
      c.id === id ? { ...c, nombre: nombre.trim() } : c
    )
  );
}

export function eliminarCategoria(id, idLocal = 1) {
  const lista = getSnapshot(idLocal);

  const cantidad = verProductos().filter(producto =>
    (producto.idLocal ?? 1) === Number(idLocal) &&
    producto.categoria === id
  ).length;

  if (cantidad > 0) {
    return `La categoría tiene ${cantidad} ${
      cantidad === 1 ? 'producto' : 'productos'
    }. Muévelos o quítalos primero.`;
  }

  if (lista.length <= 1) {
    return 'Debe quedar al menos una categoría.';
  }

  guardarCategorias(idLocal, lista.filter(c => c.id !== id));
  return '';
}

// Actualiza otras pestañas cuando cambian las categorías de un local.
Object.keys(CATEGORIAS_INICIALES).forEach(idLocal => {
  escucharDemo(`${CLAVE_HU3}.${idLocal}`, valor => {
    if (valor !== null && !validarHU3(valor)) return;

    categoriasPorLocal = {
      ...categoriasPorLocal,
      [idLocal]: valor ?? categoriasInicialesPorLocal[idLocal],
    };

    listeners.forEach(listener => listener());
  });
});
