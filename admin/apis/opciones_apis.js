// admin/apis/opciones_apis.js
import * as opcionesService from '../services/opciones_services.js';

const fail = (res, error, defaultMessage) => {
  console.error(error.stack);
  return res.status(error.status || 500).json({
    success: false,
    message: error.status ? error.message : defaultMessage,
    data: null,
    error: error.message
  });
};

/**
 * GET /api/v1/local/productos/:id/grupos
 */
export async function listGrupos(req, res) {
  try {
    const result = await opcionesService.fetchGrupos(req.params.id);
    return res.status(200).json({ success: true, message: 'Grupos listados con éxito', data: result, error: null });
  } catch (error) {
    return fail(res, error, 'Error al listar los grupos de opciones');
  }
}

/**
 * POST /api/v1/local/productos/:id/grupos
 * body: { nombre, seleccion: 'unica' | 'multiple', obligatorio, alternativas: [{ nombre, precio }] }
 */
export async function createGrupo(req, res) {
  try {
    const result = await opcionesService.createGrupo(req.params.id, req.body);
    return res.status(201).json({ success: true, message: 'Grupo creado con éxito', data: result, error: null });
  } catch (error) {
    return fail(res, error, 'Error al crear el grupo');
  }
}

/**
 * PUT /api/v1/local/grupos/:id   (mismo body que el POST)
 */
export async function updateGrupo(req, res) {
  try {
    const result = await opcionesService.updateGrupo(req.params.id, req.body);
    return res.status(200).json({ success: true, message: 'Grupo actualizado con éxito', data: result, error: null });
  } catch (error) {
    return fail(res, error, 'Error al actualizar el grupo');
  }
}

/**
 * DELETE /api/v1/local/grupos/:id
 */
export async function deleteGrupo(req, res) {
  try {
    await opcionesService.removeGrupo(req.params.id);
    return res.status(200).json({ success: true, message: 'Grupo eliminado con éxito', data: null, error: null });
  } catch (error) {
    return fail(res, error, 'Error al eliminar el grupo');
  }
}
