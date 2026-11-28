import * as service from '../services/resenas_services.js';

export const listByVenue = (req, res) => service.listByVenue(req.params.id).then(data =>
  res.json({ success: true, message: 'Reseñas obtenidas.', data, error: null })
).catch(error => {
  if (!error.status) console.error(error);
  return res.status(error.status || 500).json({
    success: false,
    message: error.status ? error.message : 'Error interno del servidor',
    data: null,
    error: error.status ? error.message : 'INTERNAL_ERROR',
  });
});
