export const MAX_CANTIDAD = 99;
export const MAX_NOTA = 200;
const dinero = n => Math.round(n * 100) / 100;

export function validarSeleccion(producto, grupos, selecciones = {}) {
  const errores = [];
  const opciones = [];
  const conocidos = new Set(grupos.map(grupo => String(grupo.id)));
  if (Object.keys(selecciones).some(id => !conocidos.has(id))) errores.push('Las opciones del producto cambiaron. Vuelve a seleccionarlas.');
  for (const grupo of grupos) {
    const valores = selecciones[grupo.id] || [];
    if (!Array.isArray(valores) || new Set(valores).size !== valores.length) {
      errores.push(`Revisa «${grupo.nombre}».`); continue;
    }
    if (grupo.obligatorio && !valores.length) errores.push(`Selecciona una opción en «${grupo.nombre}».`);
    if (grupo.seleccion === 'unica' && valores.length > 1) errores.push(`Elige solo una opción en «${grupo.nombre}».`);
    for (const nombre of valores) {
      const alternativa = grupo.alternativas.find(item => item.nombre === nombre);
      if (!alternativa) errores.push(`Una opción de «${grupo.nombre}» ya no existe.`);
      else opciones.push({ grupo: grupo.nombre, nombre, precio: Number(alternativa.precio) });
    }
  }
  const unitario = dinero(Number(producto.precio) + opciones.reduce((suma, opcion) => suma + opcion.precio, 0));
  return { errores, opciones, unitario };
}

export function evaluarCarrito(items, catalogo) {
  const localId = items[0]?.idLocal;
  return items.map(item => {
    const producto = catalogo.productos.find(p => p.id === item.idProducto && p.idLocal === item.idLocal);
    const local = catalogo.locales.find(l => l.id === item.idLocal);
    const errores = [];
    if (!producto || producto.retirado) errores.push('Este producto ya no está en la carta.');
    else if (!producto.disponible) errores.push('Este producto se agotó. Retíralo para continuar.');
    if (!local || local.estado !== 'abierto' || local.sinHorarioHoy) errores.push('El local no recibe pedidos en este momento.');
    if (item.idLocal !== localId) errores.push('El carrito debe contener productos de un solo local.');
    if (!Number.isInteger(item.cantidad) || item.cantidad < 1 || item.cantidad > MAX_CANTIDAD) errores.push('La cantidad no es válida.');
    if (typeof item.nota !== 'string' || item.nota.length > MAX_NOTA) errores.push('Revisa la nota del producto.');
    const calculo = producto ? validarSeleccion(producto, catalogo.grupos[item.idProducto] || [], item.selecciones) : { errores: [], opciones: [], unitario: 0 };
    return { ...item, producto, local, ...calculo, errores: [...errores, ...calculo.errores], importe: dinero(calculo.unitario * item.cantidad) };
  });
}

export function limpiarCarrito(valor) {
  if (!Array.isArray(valor)) return [];
  return valor.filter(item => item && typeof item.key === 'string' && Number.isInteger(item.idLocal) && Number.isInteger(item.idProducto) && Number.isInteger(item.cantidad) && item.cantidad > 0 && item.cantidad <= MAX_CANTIDAD && typeof item.nota === 'string' && item.selecciones && typeof item.selecciones === 'object' && !Array.isArray(item.selecciones) && Object.values(item.selecciones).every(valores => Array.isArray(valores) && valores.every(nombre => typeof nombre === 'string'))).slice(0, 100).map(item => ({ ...item, nota: item.nota.slice(0, MAX_NOTA) }));
}

export function claveConfiguracion(item) {
  return JSON.stringify([item.idLocal, item.idProducto, Object.entries(item.selecciones).sort(([a], [b]) => a.localeCompare(b)).map(([id, valores]) => [id, [...valores].sort()]), item.nota.trim()]);
}
