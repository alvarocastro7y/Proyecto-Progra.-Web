// admin/services/opciones_services.js
import opcionesRepository from '../repositories/opciones_repositories.js';
import cartaRepository from '../repositories/carta_repositories.js';

const PRECIO_MAX = 20;

const httpError = (status, message) => Object.assign(new Error(message), { status });
const esErrorFK = (error) => error.name === 'SequelizeForeignKeyConstraintError';

// Convierte un grupo de la BD al formato que usa OpcionesAgregados.jsx
const toGrupo = (g) => ({
  id: g.id,
  nombre: g.name,
  seleccion: g.selection_type === 'single' ? 'unica' : 'multiple',
  obligatorio: g.is_required,
  alternativas: g.options.map((o) => ({ id: o.id, nombre: o.name, precio: Number(o.extra_price) })),
});

// Valida el formulario y lo convierte a columnas de las tablas
const validarGrupo = async (productId, body, ignoreId = null) => {
  const name = (body.nombre ?? '').trim();
  if (!name) throw httpError(400, 'Escribe el nombre del grupo.');
  if (name.length > 40) throw httpError(400, 'El nombre del grupo no puede tener más de 40 caracteres.');

  const grupos = await opcionesRepository.findByProduct(productId);
  if (grupos.some((g) => g.id !== ignoreId && g.name.toLowerCase() === name.toLowerCase())) {
    throw httpError(400, 'Ya existe un grupo con ese nombre en este producto.');
  }

  if (!['unica', 'multiple'].includes(body.seleccion)) throw httpError(400, 'Tipo de selección no válido.');

  const options = (Array.isArray(body.alternativas) ? body.alternativas : []).map((a) => ({
    name: (a.nombre ?? '').trim(),
    extra_price: Number(a.precio ?? 0),
  }));
  if (options.length === 0) throw httpError(400, 'Agrega al menos una alternativa.');
  if (options.some((o) => !o.name)) throw httpError(400, 'Cada precio necesita el nombre de su alternativa.');
  if (options.some((o) => o.name.length > 40)) throw httpError(400, 'El nombre de una alternativa no puede tener más de 40 caracteres.');
  if (new Set(options.map((o) => o.name.toLowerCase())).size !== options.length) {
    throw httpError(400, 'No repitas el nombre de una alternativa.');
  }
  if (options.some((o) => isNaN(o.extra_price) || o.extra_price < 0 || o.extra_price > PRECIO_MAX)) {
    throw httpError(400, `Los precios deben estar entre S/ 0.00 y S/ ${PRECIO_MAX.toFixed(2)}.`);
  }

  const unica = body.seleccion === 'unica';
  return {
    name,
    selection_type: unica ? 'single' : 'multiple',
    is_required: body.obligatorio === true,
    max_choices: unica ? 1 : null,
    options,
  };
};

export const fetchGrupos = async (productId) => {
  const grupos = await opcionesRepository.findByProduct(productId);
  return grupos.map(toGrupo);
};

export const createGrupo = async (productId, body) => {
  const product = await cartaRepository.findProductById(productId);
  if (!product) throw httpError(404, 'Producto no encontrado');

  const data = await validarGrupo(productId, body);
  const group = await opcionesRepository.create(productId, data);
  return toGrupo(group);
};

export const updateGrupo = async (id, body) => {
  const existente = await opcionesRepository.findById(id);
  if (!existente) throw httpError(404, 'Grupo no encontrado');

  const data = await validarGrupo(existente.product_id, body, existente.id);
  try {
    const group = await opcionesRepository.update(id, data);
    return toGrupo(group);
  } catch (error) {
    // order_item_options.product_option_id tiene ON DELETE RESTRICT
    if (esErrorFK(error)) {
      throw httpError(409, 'Una alternativa que quitaste ya fue pedida y no se puede eliminar.');
    }
    throw error;
  }
};

export const removeGrupo = async (id) => {
  try {
    const deleted = await opcionesRepository.delete(id);
    if (!deleted) throw httpError(404, 'Grupo no encontrado');
  } catch (error) {
    if (esErrorFK(error)) {
      throw httpError(409, 'Este grupo tiene alternativas que ya fueron pedidas y no se puede eliminar.');
    }
    throw error;
  }
};
