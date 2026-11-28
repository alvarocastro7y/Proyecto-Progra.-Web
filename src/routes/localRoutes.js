// src/routes/localRoutes.js
// Direcciones compartidas por las rutas y el menú del panel.
export const SECCIONES_LOCAL = [
  { id: 'perfil', 
    ruta: '/local/perfil', 
    titulo: 'Perfil del local' 
  },
  {
    "id": "editar",
    "ruta": "/local/perfil/editar",
    "titulo": "Editar perfil del local"
  },
  {
    "id": "bandeja",
    "ruta": "/local/bandeja",
    "titulo": "Bandeja del día"
  },
  {
    "id": "entrega",
    "ruta": "/local/entrega",
    "titulo": "Entrega contra código"
  },
  {
    "id": "resumen",
    "ruta": "/local/resumen",
    "titulo": "Resumen del día"
  },
  {
    "id": "carta",
    "ruta": "/local/carta",
    "titulo": "Mi carta"
  },
  { id: 'nuevoProducto', 
    ruta: '/local/carta/nuevo', 
    titulo: 'Nuevo producto' 
  },
  {
    "id": "opciones",
    "ruta": "/local/opciones",
    "titulo": "Opciones y agregados"
  },
  {
    "id": "agotados",
    "ruta": "/local/agotados",
    "titulo": "Agotados del día"
  },
  {
    "id": "horario",
    "ruta": "/local/horario",
    "titulo": "Horario de atención"
  },
  {
    "id": "reseñas",
    "ruta": "/local/resenas",
    "titulo": "Reseñas"
  }
];

export function rutaLocal(id) {
  return SECCIONES_LOCAL.find(seccion => seccion.id === id).ruta;
}
