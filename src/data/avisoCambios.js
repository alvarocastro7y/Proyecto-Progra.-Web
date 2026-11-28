// src/data/avisoCambios.js
// Avisa a las otras pestañas del navegador (por ejemplo, el panel del comensal) que el local
// cambió su carta, perfil, horario o estado, para que vuelvan a pedir los datos a la API.
import axios from 'axios';

export const CLAVE_AVISO = 'campuspide.catalogo.cambio';

export const avisarCambioCatalogo = () => {
  try { localStorage.setItem(CLAVE_AVISO, String(Date.now())); } catch { /* sin almacenamiento */ }
};

// Toda escritura exitosa del panel del local (/api/v1/local/...) dispara el aviso.
axios.interceptors.response.use(respuesta => {
  const metodo = String(respuesta.config?.method || '').toLowerCase();
  const url = String(respuesta.config?.url || '');
  if (['post', 'put', 'delete'].includes(metodo) && url.startsWith('/api/v1/local/')) avisarCambioCatalogo();
  return respuesta;
});
