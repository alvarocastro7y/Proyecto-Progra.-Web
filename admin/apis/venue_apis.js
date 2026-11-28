import * as service from '../services/venue_services.js';
import multer from 'multer';

const respond = (res, promise, message, status = 200) => promise.then(data =>
  res.status(status).json({ success: true, message, data: data ?? null, error: null })
).catch(error => {
  if (!error.status) console.error(error);
  return res.status(error.status || 500).json({
    success: false, message: error.status ? error.message : 'Error interno del servidor',
    data: null, error: error.status ? error.message : 'INTERNAL_ERROR',
  });
});

export const list = (_req, res) => respond(res, service.list(), 'Locales obtenidos.');
export const find = (req, res) => respond(res, service.findPublic(req.params.id), 'Local obtenido.');
export const findOwn = (req, res) => respond(res, service.findOwn(req.params.id), 'Local obtenido.');
export const mine = (req, res) => respond(res, service.findByUser(req.session.user.id), 'Local obtenido.');
export const myVenues = (req, res) => respond(res, service.listManageableByUser(req.session.user.id), 'Locales del encargado obtenidos.');
export const update = (req, res) => respond(res, service.update(req.params.id, req.body ?? {}), 'Perfil actualizado.');
export const setStatus = (req, res) => respond(res, service.setStatus(req.params.id, req.body?.status), 'Estado actualizado.');
export const replaceSchedules = (req, res) => respond(res, service.replaceSchedules(req.params.id, req.body?.days), 'Horario actualizado.');
export const addPhoto = (req, res) => respond(res, service.addPhoto(req.params.id, req.body?.url), 'Fotografía agregada.', 201);
export const removePhoto = (req, res) => respond(res, service.removePhoto(req.params.id, req.params.photoId), 'Fotografía eliminada.');
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });
export const uploadImage = (req, res, next) => upload.single('foto')(req, res, error => {
  if (error) return res.status(400).json({ success: false, message: error.message, data: null, error: error.message });
  next();
});
export const uploadPhoto = (req, res) => respond(res, service.uploadPhoto(req.params.id, req.file), 'Fotografía agregada.', 201);
export const uploadLogo = (req, res) => respond(res, service.uploadLogo(req.params.id, req.file), 'Logotipo actualizado.');
