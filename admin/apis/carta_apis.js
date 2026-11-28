// admin/apis/carta_apis.js
import multer from 'multer';
import * as cartaService from '../services/carta_services.js';

// Respuesta de error: si el servicio lanzó un error con status (400, 404, 409) se respeta
const fail = (res, error, defaultMessage) => {
  console.error(error.stack);
  return res.status(error.status || 500).json({
    success: false,
    message: error.status ? error.message : defaultMessage,
    data: null,
    error: error.message
  });
};

// Subida de la foto del producto (campo "foto" del formulario). Queda en memoria y el servicio la guarda en disco.
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });
export const uploadFoto = (req, res, next) => {
  upload.single('foto')(req, res, (error) => {
    if (error) return fail(res, Object.assign(error, { status: 400 }), 'Error al subir la fotografía');
    next();
  });
};

/**
 * GET /api/v1/local/carta?venue_id=1
 */
export async function getCartaLocal(req, res) {
  try {
    const venueId = parseInt(req.query.venue_id) || 1; // por ahora Coffee Break
    const result = await cartaService.fetchCarta(venueId);

    return res.status(200).json({ success: true, message: 'Carta obtenida con éxito', data: result, error: null });
  } catch (error) {
    return fail(res, error, 'Error al obtener la carta');
  }
}

/**
 * PUT /api/v1/local/productos/:id/retiro   body: { retirado: true | false }
 */
export async function retirarProducto(req, res) {
  try {
    const { retirado } = req.body;
    const result = await cartaService.setRetirado(req.params.id, retirado === true);

    return res.status(200).json({
      success: true,
      message: retirado === true ? 'Producto retirado de la carta' : 'Producto repuesto en la carta',
      data: result,
      error: null
    });
  } catch (error) {
    return fail(res, error, 'Error al actualizar el producto');
  }
}

/**
 * DELETE /api/v1/local/productos/:id
 */
export async function quitarProducto(req, res) {
  try {
    await cartaService.removeProduct(req.params.id);
    return res.status(200).json({ success: true, message: 'Producto quitado de la carta', data: null, error: null });
  } catch (error) {
    return fail(res, error, 'Error al quitar el producto');
  }
}

/**
 * POST /api/v1/local/categorias   body: { venue_id, name }
 */
export async function createCategoria(req, res) {
  try {
    const venueId = parseInt(req.body.venue_id) || 1;
    const result = await cartaService.createCategory(venueId, req.body.name);
    return res.status(201).json({ success: true, message: 'Categoría creada con éxito', data: result, error: null });
  } catch (error) {
    return fail(res, error, 'Error al crear la categoría');
  }
}

/**
 * PUT /api/v1/local/categorias/:id   body: { name }
 */
export async function updateCategoria(req, res) {
  try {
    const result = await cartaService.updateCategory(req.params.id, req.body.name);
    return res.status(200).json({ success: true, message: 'Categoría actualizada con éxito', data: result, error: null });
  } catch (error) {
    return fail(res, error, 'Error al actualizar la categoría');
  }
}

/**
 * DELETE /api/v1/local/categorias/:id
 */
export async function deleteCategoria(req, res) {
  try {
    await cartaService.removeCategory(req.params.id);
    return res.status(200).json({ success: true, message: 'Categoría eliminada con éxito', data: null, error: null });
  } catch (error) {
    return fail(res, error, 'Error al eliminar la categoría');
  }
}

/**
 * POST /api/v1/local/productos   (multipart: venue_id, name, description, price, prep_time_minutes, category_id, disponible, foto)
 */
export async function createProducto(req, res) {
  try {
    const result = await cartaService.createProduct(req.body, req.file);
    return res.status(201).json({ success: true, message: 'Producto creado con éxito', data: result, error: null });
  } catch (error) {
    return fail(res, error, 'Error al crear el producto');
  }
}

/**
 * PUT /api/v1/local/productos/:id   (multipart; la foto es opcional al editar)
 */
export async function updateProducto(req, res) {
  try {
    const result = await cartaService.updateProduct(req.params.id, req.body, req.file);
    return res.status(200).json({ success: true, message: 'Producto actualizado con éxito', data: result, error: null });
  } catch (error) {
    return fail(res, error, 'Error al actualizar el producto');
  }
}

/**
 * PUT /api/v1/local/productos/:id/disponibilidad   body: { disponible: true | false }
 */
export async function disponibilidadProducto(req, res) {
  try {
    const { disponible } = req.body;
    const result = await cartaService.setDisponibilidad(req.params.id, disponible === true);
    return res.status(200).json({
      success: true,
      message: disponible === true ? 'Producto disponible' : 'Producto marcado como agotado',
      data: result,
      error: null
    });
  } catch (error) {
    return fail(res, error, 'Error al cambiar la disponibilidad');
  }
}

/**
 * PUT /api/v1/local/carta/restablecer   body: { venue_id }
 */
export async function restablecerCarta(req, res) {
  try {
    const venueId = parseInt(req.body.venue_id) || 1;
    const total = await cartaService.restablecerDisponibilidad(venueId);
    return res.status(200).json({ success: true, message: 'Productos restablecidos', data: { total }, error: null });
  } catch (error) {
    return fail(res, error, 'Error al restablecer la disponibilidad');
  }
}