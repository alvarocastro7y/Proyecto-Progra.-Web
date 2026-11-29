// Permisos de escritura de la carta: el recurso decide a qué local pertenece.
import { QueryTypes } from 'sequelize';
import sequelize from '../../configs/database.js';
import { canManage } from '../repositories/venue_repositories.js';

const idPositivo = value => {
  if (!/^[1-9]\d*$/.test(String(value ?? ''))) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) ? id : null;
};

const denegar = (res, status, message) => res.status(status).json({
  success: false, message, data: null, error: message,
});

const buscarLocal = async (sql, id) => {
  const [row] = await sequelize.query(sql, {
    replacements: { id }, type: QueryTypes.SELECT,
  });
  return row?.venue_id ?? null;
};

const recurso = sql => async (req, res, next) => {
  const id = idPositivo(req.params.id);
  if (!id) return denegar(res, 400, 'Identificador inválido.');
  try {
    const venueId = await buscarLocal(sql, id);
    if (!venueId) return denegar(res, 404, 'Recurso no encontrado.');
    if (!(await canManage(req.session.user.id, venueId))) {
      return denegar(res, 403, 'No tienes permiso para editar este local.');
    }
    return next();
  } catch (error) {
    console.error('[carta permisos]', error);
    return denegar(res, 503, 'No se pudo verificar el permiso de edición.');
  }
};

export const autorizarLocalDelFormulario = async (req, res, next) => {
  const venueId = idPositivo(req.body?.venue_id);
  if (!venueId) return denegar(res, 400, 'Indica un local válido.');
  try {
    if (!(await canManage(req.session.user.id, venueId))) {
      return denegar(res, 403, 'No tienes permiso para editar este local.');
    }
    return next();
  } catch (error) {
    console.error('[carta permisos]', error);
    return denegar(res, 503, 'No se pudo verificar el permiso de edición.');
  }
};

export const autorizarProducto = recurso(`
  SELECT c.venue_id FROM products p JOIN categories c ON c.id = p.category_id
  WHERE p.id = :id LIMIT 1
`);

export const autorizarCategoria = recurso(`
  SELECT venue_id FROM categories WHERE id = :id LIMIT 1
`);

export const autorizarGrupo = recurso(`
  SELECT c.venue_id FROM product_option_groups g
  JOIN products p ON p.id = g.product_id
  JOIN categories c ON c.id = p.category_id
  WHERE g.id = :id LIMIT 1
`);
