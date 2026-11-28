// src/data/cartaApi.js
import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import './avisoCambios';

/* ---------- LECTURA ---------- */

export function useCartaApi(idLocal) {
  const [carta, setCarta] = useState({ categorias: [], productos: [], cargando: true, error: null });

  const cargar = useCallback(async () => {
    try {
      const response = await axios.get('/api/v1/local/carta', { params: { venue_id: idLocal } });
      setCarta({ ...response.data.data, cargando: false, error: null });
    } catch (error) {
      console.error(error);
      setCarta({ categorias: [], productos: [], cargando: false, error: error.message });
    }
  }, [idLocal]);

  useEffect(() => { cargar(); }, [cargar]);

  // Cuando cualquier escritura termina, todos los componentes que usan la carta se refrescan
  useEffect(() => {
    window.addEventListener('carta:cambio', cargar);
    return () => window.removeEventListener('carta:cambio', cargar);
  }, [cargar]);

  return { ...carta, recargar: cargar };
}

const notificar = (r) => {
  window.dispatchEvent(new Event('carta:cambio'));
  return r.data;
};

// ---------- ESCRITURA ----------

export const retirarProductoApi = (id, retirado) =>
  axios.put(`/api/v1/local/productos/${id}/retiro`, { retirado }).then(notificar);

export const quitarProductoApi = (id) =>
  axios.delete(`/api/v1/local/productos/${id}`).then(notificar);

export const crearCategoriaApi = (venueId, name) =>
  axios.post('/api/v1/local/categorias', { venue_id: venueId, name }).then(notificar);

export const renombrarCategoriaApi = (id, name) =>
  axios.put(`/api/v1/local/categorias/${id}`, { name }).then(notificar);

export const eliminarCategoriaApi = (id) =>
  axios.delete(`/api/v1/local/categorias/${id}`).then(notificar);

// Nuevo producto / editar: se envía FormData porque lleva la fotografía
export const crearProductoApi = (formData) =>
  axios.post('/api/v1/local/productos', formData).then(notificar);

export const actualizarProductoApi = (id, formData) =>
  axios.put(`/api/v1/local/productos/${id}`, formData).then(notificar);

// Agotados del día
export const disponibilidadProductoApi = (id, disponible) =>
  axios.put(`/api/v1/local/productos/${id}/disponibilidad`, { disponible }).then(notificar);

export const restablecerDisponibilidadApi = (venueId) =>
  axios.put('/api/v1/local/carta/restablecer', { venue_id: venueId }).then(notificar);

/* ---------- OPCIONES Y AGREGADOS ---------- */

export function useGruposApi(productoId) {
  const [grupos, setGrupos] = useState([]);

  const cargar = useCallback(async () => {
    if (!productoId) { setGrupos([]); return; }
    try {
      const response = await axios.get(`/api/v1/local/productos/${productoId}/grupos`);
      setGrupos(response.data.data);
    } catch (error) {
      console.error(error);
      setGrupos([]);
    }
  }, [productoId]);

  useEffect(() => { cargar(); }, [cargar]);

  return { grupos, recargarGrupos: cargar };
}

export const crearGrupoApi = (productoId, datos) =>
  axios.post(`/api/v1/local/productos/${productoId}/grupos`, datos).then((r) => r.data);

export const actualizarGrupoApi = (id, datos) =>
  axios.put(`/api/v1/local/grupos/${id}`, datos).then((r) => r.data);

export const eliminarGrupoApi = (id) =>
  axios.delete(`/api/v1/local/grupos/${id}`).then((r) => r.data);
