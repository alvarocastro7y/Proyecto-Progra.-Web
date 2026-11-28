// admin/services/carta_services.js
import fs from 'fs/promises';
import path from 'path';
import cartaRepository from '../repositories/carta_repositories.js';

const ID_DISPONIBLE = 1; // product_availabilities: 1 = Disponible, 2 = Agotado
const ID_AGOTADO = 2;
const PRECIO_MIN = 3.5;
const PRECIO_MAX = 18;
const MAX_DESC = 160;
const CARPETA_FOTOS = path.join(process.cwd(), 'public', 'assets', 'img', 'productos');

// Error con código HTTP (la api lo usa para responder 400, 404, 409...)
const httpError = (status, message) => Object.assign(new Error(message), { status });

// Convierte un producto de la BD al formato que ya usa el React
const toProducto = (p) => {
  const prep = p.prep_time_minutes ? `${p.prep_time_minutes} min` : null;
  return {
    id: p.id,
    categoria: p.category_id,
    nombre: p.name,
    descripcion: [p.description, prep].filter(Boolean).join(' · '),
    precio: Number(p.price), // DECIMAL llega como string
    disponible: p.availability_id === ID_DISPONIBLE,
    retirado: p.deleted_at !== null,
    foto: p.picture_url,
    texto: p.description ?? '',          // descripción sin el tiempo (para el formulario de editar)
    tiempo: p.prep_time_minutes ?? 5,
  };
};

/**
 * Carta completa de un local: categorías + productos
 */
export const fetchCarta = async (venueId) => {
  const categories = await cartaRepository.findCategoriesByVenue(venueId);
  const products = await cartaRepository.findProductsByVenue(venueId);

  return {
    categorias: categories.map(c => ({ id: c.id, nombre: c.name })),
    productos: products.map(toProducto),
  };
};

// ---------- PRODUCTOS ----------

export const setRetirado = async (id, retirado) => {
  const product = await cartaRepository.setRetirado(id, retirado);
  if (!product) throw httpError(404, 'Producto no encontrado');
  return toProducto(product);
};

export const removeProduct = async (id) => {
  try {
    const deleted = await cartaRepository.deleteProduct(id);
    if (!deleted) throw httpError(404, 'Producto no encontrado');
  } catch (error) {
    // order_items.product_id tiene ON DELETE RESTRICT
    if (error.name === 'SequelizeForeignKeyConstraintError') {
      throw httpError(409, 'Este producto ya tiene pedidos y no se puede quitar. Usa «Retirar».');
    }
    throw error;
  }
};

// ---------- CATEGORÍAS ----------

const validarNombre = async (venueId, name, ignoreId = null) => {
  const nombre = (name ?? '').trim();
  if (!nombre) throw httpError(400, 'Ingresa un nombre para la categoría.');
  if (nombre.length > 30) throw httpError(400, 'El nombre no puede tener más de 30 caracteres.');

  const repetida = await cartaRepository.findCategoryByName(venueId, nombre);
  if (repetida && repetida.id !== ignoreId) {
    throw httpError(400, 'Ya tienes una categoría con ese nombre.');
  }
  return nombre;
};

export const createCategory = async (venueId, name) => {
  const nombre = await validarNombre(venueId, name);
  const category = await cartaRepository.createCategory({ venue_id: venueId, name: nombre });
  return { id: category.id, nombre: category.name };
};

export const updateCategory = async (id, name) => {
  const category = await cartaRepository.findCategoryById(id);
  if (!category) throw httpError(404, 'Categoría no encontrada');

  const nombre = await validarNombre(category.venue_id, name, category.id);
  const updated = await cartaRepository.updateCategory(id, { name: nombre });
  return { id: updated.id, nombre: updated.name };
};

export const removeCategory = async (id) => {
  const category = await cartaRepository.findCategoryById(id);
  if (!category) throw httpError(404, 'Categoría no encontrada');

  // OJO: products.category_id es ON DELETE CASCADE, así que hay que validarlo aquí
  const total = await cartaRepository.countProductsByCategory(id);
  if (total > 0) {
    throw httpError(409, 'Solo se puede eliminar una categoría sin productos.');
  }
  await cartaRepository.deleteCategory(id);
};

// ---------- PRODUCTOS: crear y editar ----------

// Fecha de hoy en Lima (YYYY-MM-DD), para sold_out_date
const hoyLima = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' });

// Valida el formulario de producto y lo convierte a columnas de la tabla products
const validarProducto = async (body, venueId) => {
  const name = (body.name ?? '').trim();
  if (!name) throw httpError(400, 'Ingresa el nombre del producto.');
  if (name.length > 60) throw httpError(400, 'El nombre no puede tener más de 60 caracteres.');

  const description = (body.description ?? '').trim();
  if (description.length > MAX_DESC) throw httpError(400, `La descripción admite máximo ${MAX_DESC} caracteres.`);

  const price = parseFloat(String(body.price).replace(',', '.'));
  if (isNaN(price) || price < PRECIO_MIN || price > PRECIO_MAX) {
    throw httpError(400, `El precio debe estar entre S/ ${PRECIO_MIN.toFixed(2)} y S/ ${PRECIO_MAX.toFixed(2)}.`);
  }

  const prep = parseInt(body.prep_time_minutes, 10);
  if (isNaN(prep) || prep < 1 || prep > 60) throw httpError(400, 'Indica un tiempo entre 1 y 60 minutos.');

  const category = await cartaRepository.findCategoryById(parseInt(body.category_id, 10));
  if (!category || category.venue_id !== venueId) throw httpError(400, 'La categoría no pertenece a este local.');

  const disponible = body.disponible === true || body.disponible === 'true';

  return {
    name,
    description: description || null,
    price,
    prep_time_minutes: prep,
    category_id: category.id,
    availability_id: disponible ? ID_DISPONIBLE : ID_AGOTADO,
    sold_out_date: disponible ? null : hoyLima(),
  };
};

// Guarda la foto en public/assets/img/productos y devuelve la ruta que va en picture_url
const guardarFoto = async (file) => {
  if (!file.mimetype.startsWith('image/')) throw httpError(400, 'El archivo debe ser una imagen.');
  const ext = { 'image/png': 'png', 'image/webp': 'webp' }[file.mimetype] ?? 'jpg';
  const nombre = `producto-${Date.now()}.${ext}`;
  await fs.mkdir(CARPETA_FOTOS, { recursive: true });
  await fs.writeFile(path.join(CARPETA_FOTOS, nombre), file.buffer);
  return `/assets/img/productos/${nombre}`;
};

export const createProduct = async (body, file) => {
  const venueId = parseInt(body.venue_id, 10) || 1;
  const data = await validarProducto(body, venueId);
  if (!file) throw httpError(400, 'La fotografía es obligatoria.');
  data.picture_url = await guardarFoto(file);

  const product = await cartaRepository.createProduct(data);
  return toProducto(product);
};

export const updateProduct = async (id, body, file) => {
  const product = await cartaRepository.findProductById(id);
  if (!product) throw httpError(404, 'Producto no encontrado');

  // el producto solo puede moverse a categorías de su mismo local
  const actual = await cartaRepository.findCategoryById(product.category_id);
  const data = await validarProducto(body, actual.venue_id);
  if (file) data.picture_url = await guardarFoto(file);

  const updated = await cartaRepository.updateProduct(id, data);
  return toProducto(updated);
};

// ---------- AGOTADOS DEL DÍA ----------

export const setDisponibilidad = async (id, disponible) => {
  const product = await cartaRepository.updateProduct(id, {
    availability_id: disponible ? ID_DISPONIBLE : ID_AGOTADO,
    sold_out_date: disponible ? null : hoyLima(),
  });
  if (!product) throw httpError(404, 'Producto no encontrado');
  return toProducto(product);
};

export const restablecerDisponibilidad = async (venueId) => {
  return await cartaRepository.restablecerDisponibilidad(venueId);
};
