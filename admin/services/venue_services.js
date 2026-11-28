import * as repo from '../repositories/venue_repositories.js';
import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';

const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
const idValido = id => Number.isInteger(Number(id)) && Number(id) > 0;
const required = value => typeof value === 'string' && value.trim().length > 0;
const statuses = { abierto: 1, suspendido: 2, cerrado: 3 };

const assertId = id => { if (!idValido(id)) fail(400, 'Identificador de local inválido.'); };
const requireVenue = async id => {
  assertId(id);
  const venue = await repo.find(id);
  if (!venue) fail(404, 'Local no encontrado.');
  return venue;
};

export const list = () => repo.list();
export const find = requireVenue;

export const update = async (id, body) => {
  await requireVenue(id);
  const fields = {
    business_name: [60, true], email: [45, false], phone: [15, false],
    description: [1000, false], campus_location: [100, true],
  };
  const values = {};
  for (const [key, [max, mandatory]] of Object.entries(fields)) {
    if (body[key] === undefined) continue;
    if (typeof body[key] !== 'string' || body[key].trim().length > max ||
        (mandatory && !required(body[key]))) fail(400, `Campo ${key} inválido.`);
    values[key] = body[key].trim() || null;
  }
  if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) fail(400, 'Correo inválido.');
  if (values.phone && !/^\d{9,15}$/.test(values.phone.replace(/\s/g, ''))) fail(400, 'Teléfono inválido.');
  if (!Object.keys(values).length) fail(400, 'No hay cambios para guardar.');
  return repo.update(id, values);
};

export const setStatus = async (id, value) => {
  await requireVenue(id);
  const statusId = statuses[String(value).toLowerCase()];
  if (!statusId) fail(400, 'Estado inválido.');
  return repo.setStatus(id, statusId);
};

export const replaceSchedules = async (id, days) => {
  await requireVenue(id);
  if (!Array.isArray(days) || days.length !== 7) fail(400, 'Se requieren los siete días de la semana.');
  const seen = new Set();
  const time = /^([01]\d|2[0-3]):[0-5]\d$/;
  const normalized = days.map(day => {
    const weekday = Number(day.weekday);
    if (!Number.isInteger(weekday) || weekday < 1 || weekday > 7 || seen.has(weekday))
      fail(400, 'Días de horario inválidos o repetidos.');
    seen.add(weekday);
    const is_closed = day.is_closed === true;
    if (!is_closed && (!time.test(day.opens_at) || !time.test(day.closes_at) || day.closes_at <= day.opens_at))
      fail(400, `Horario inválido para el día ${weekday}.`);
    return { weekday, opens_at: is_closed ? null : day.opens_at, closes_at: is_closed ? null : day.closes_at, is_closed };
  });
  return repo.replaceSchedules(id, normalized);
};

export const addPhoto = async (id, url) => {
  const venue = await requireVenue(id);
  if (venue.photos.length >= 4) fail(409, 'El local ya tiene cuatro fotografías.');
  if (typeof url !== 'string' || !/^\/assets\/img\/[\w./-]+$/.test(url) || url.length > 100)
    fail(400, 'Ruta de fotografía inválida.');
  return repo.addPhoto(id, url);
};

const saveImage = async file => {
  if (!file || !['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype))
    fail(400, 'Sube una imagen JPG, PNG o WebP.');
  const extension = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[file.mimetype];
  const name = `${crypto.randomUUID()}.${extension}`;
  const directory = path.join(process.cwd(), 'public', 'assets', 'img', 'venues');
  await fs.mkdir(directory, { recursive: true });
  await fs.writeFile(path.join(directory, name), file.buffer);
  return `/assets/img/venues/${name}`;
};

export const uploadPhoto = async (id, file) => {
  const venue = await requireVenue(id);
  if (venue.photos.length >= 4) fail(409, 'El local ya tiene cuatro fotografías.');
  const url = await saveImage(file);
  try { return await repo.addPhoto(id, url); }
  catch (error) { await fs.unlink(path.join(process.cwd(), 'public', url.slice(1))); throw error; }
};

export const uploadLogo = async (id, file) => {
  await requireVenue(id);
  const url = await saveImage(file);
  try { return await repo.update(id, { logo_url: url }); }
  catch (error) { await fs.unlink(path.join(process.cwd(), 'public', url.slice(1))); throw error; }
};

export const removePhoto = async (id, photoId) => {
  await requireVenue(id);
  if (!idValido(photoId)) fail(400, 'Identificador de fotografía inválido.');
  if (!await repo.removePhoto(id, photoId)) fail(404, 'Fotografía no encontrada.');
};
