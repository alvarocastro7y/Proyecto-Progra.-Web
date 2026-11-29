import { createReview, listReviews } from '../services/review_services.js';

const respond = (operation, status = 200) => async (req, res) => {
  try {
    const data = await operation(req);
    return res.status(status).json({ success: true, data, error: null });
  } catch (error) {
    if (!error.status) console.error('[reviews]', error);
    const message = error.status ? error.message : 'No se pudo procesar la valoración.';
    return res.status(error.status || 500).json({ success: false, message, data: null, error: message });
  }
};

export const list = respond(req => listReviews(req.session.user.id));
export const byOrder = respond(async req => (await listReviews(req.session.user.id, req.params.code))[0] || null);
export const create = respond(req => createReview(req.session.user.id, req.params.code, req.body || {}), 201);
