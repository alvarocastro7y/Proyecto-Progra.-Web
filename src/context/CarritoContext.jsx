import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useCatalogo } from '../data/catalogo';
import { leerDemo, guardarDemo, escucharDemo } from '../data/persistenciaDemo';
import { claveConfiguracion, evaluarCarrito, limpiarCarrito, MAX_CANTIDAD, MAX_NOTA } from '../helpers/carrito';

const CarritoContext = createContext(null);

export function CarritoProvider({ usuarioId, children }) {
  const clave = `campuspide.hu3.carrito.${usuarioId}`;
  const [items, setItems] = useState(() => limpiarCarrito(leerDemo(clave, [])));
  const actual = useRef(items);
  actual.current = items;
  const catalogo = useCatalogo();
  const lineas = evaluarCarrito(items, catalogo);
  const errores = lineas.flatMap(item => item.errores);
  const subtotal = Math.round(lineas.reduce((suma, item) => suma + item.importe, 0) * 100) / 100;
  const [mensaje, setMensaje] = useState('');

  const guardar = valor => {
    actual.current = valor;
    guardarDemo(clave, valor);
    setItems(valor);
  };
  useEffect(() => escucharDemo(clave, valor => {
    const lista = limpiarCarrito(valor);
    actual.current = lista;
    setItems(lista);
  }), [clave]);

  function agregar(propuesta, reemplazar = false) {
    const prueba = evaluarCarrito([propuesta], catalogo)[0];
    if (prueba.errores.length) return { ok: false, mensaje: prueba.errores[0] };
    const anteriores = actual.current;
    if (anteriores.length && anteriores[0].idLocal !== propuesta.idLocal && !reemplazar) return { ok: false, cambioLocal: true };
    const lista = reemplazar ? [] : anteriores;
    const equivalente = lista.find(item => claveConfiguracion(item) === claveConfiguracion(propuesta));
    if (equivalente && equivalente.cantidad + propuesta.cantidad > MAX_CANTIDAD) return { ok: false, mensaje: 'La cantidad máxima por ítem es 99.' };
    if (!equivalente && lista.length >= 100) return { ok: false, mensaje: 'El carrito admite hasta 100 ítems.' };
    guardar(equivalente
      ? lista.map(item => item.key === equivalente.key ? { ...item, cantidad: item.cantidad + propuesta.cantidad } : item)
      : [...lista, { ...propuesta, nota: propuesta.nota.trim(), key: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}` }]);
    setMensaje('Producto añadido al carrito.');
    return { ok: true };
  }

  const cantidad = items.reduce((total, item) => total + item.cantidad, 0);
  const valor = {
    items, lineas, subtotal, cantidad, errores, catalogo, agregar, mensaje, setMensaje,
    cambiarCantidad(key, cantidadNueva) {
      if (!Number.isInteger(cantidadNueva) || cantidadNueva < 1 || cantidadNueva > MAX_CANTIDAD) return;
      guardar(actual.current.map(item => item.key === key ? { ...item, cantidad: cantidadNueva } : item));
    },
    cambiarNota(key, nota) { guardar(actual.current.map(item => item.key === key ? { ...item, nota: nota.slice(0, MAX_NOTA) } : item)); },
    quitar(key) { guardar(actual.current.filter(item => item.key !== key)); },
    vaciar() { guardar([]); },
    prepararConfirmacion() {
      const revisadas = evaluarCarrito(actual.current, catalogo);
      if (!revisadas.length || revisadas.some(item => item.errores.length)) return false;
      // Contrato de entrega a HU-4. HU-4 debe volver a validar antes de crear el pedido.
      return guardarDemo(`campuspide.hu3.checkout.${usuarioId}`, {
        version: 1, usuarioId: Number(usuarioId), idLocal: revisadas[0].idLocal,
        subtotal: Math.round(revisadas.reduce((s, item) => s + item.importe, 0) * 100) / 100,
        items: revisadas.map(({ key, idProducto, idLocal, cantidad, nota, selecciones, opciones, unitario, importe, producto }) => ({ key, idProducto, idLocal, cantidad, nota, selecciones, opciones, precioUnitario: unitario, importe, nombre: producto.nombre })),
      });
    },
  };
  return <CarritoContext.Provider value={valor}>{children}</CarritoContext.Provider>;
}

export function useCarrito() {
  const contexto = useContext(CarritoContext);
  if (!contexto) throw new Error('CarritoProvider debe envolver el panel del comensal.');
  return contexto;
}
