import axios from 'axios';
import './avisoCambios';

const base = '/api/v1/local/venues';

export const obtenerLocalesApi = async () => (await axios.get('/api/v1/venues')).data.data;
// Vista pública (comensal): sin RUC ni usuario dueño.
export const obtenerLocalPublicoApi = async id => (await axios.get(`/api/v1/venues/${id}`)).data.data;
// Panel del encargado: datos completos de su propio local.
export const obtenerMiLocalApi = async () => (await axios.get(`${base}/me`)).data.data;
export const obtenerMisLocalesApi = async () => (await axios.get(base)).data.data;
export const obtenerLocalApi = async id => (await axios.get(`${base}/${id}`)).data.data;
export const actualizarLocalApi = async (id, datos) => (await axios.put(`${base}/${id}`, datos)).data.data;
export const cambiarEstadoApi = async (id, status) => (await axios.put(`${base}/${id}/status`, { status })).data.data;
export const guardarHorarioApi = async (id, days) => (await axios.put(`${base}/${id}/schedules`, { days })).data.data;
export const obtenerResenasApi = async id => (await axios.get(`${base}/${id}/reviews`)).data.data;
export const quitarFotoApi = async (id, fotoId) => (await axios.delete(`${base}/${id}/photos/${fotoId}`)).data;

const subir = async (ruta, archivo) => {
  const form = new FormData();
  form.append('foto', archivo);
  return (await axios.post(ruta, form)).data.data;
};

export const subirFotoApi = (id, archivo) => subir(`${base}/${id}/photos/upload`, archivo);
export const subirLogoApi = async (id, archivo) => {
  const form = new FormData();
  form.append('foto', archivo);
  return (await axios.put(`${base}/${id}/logo`, form)).data.data;
};

export const mensajeApi = error => error.response?.data?.message || error.message || 'No se pudo conectar con el servidor.';
