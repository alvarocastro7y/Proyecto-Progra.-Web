// Almacenamiento del navegador para la entrega de frontend. No guarda credenciales.
export function leerDemo(clave, inicial, validar = () => true) {
  try {
    const texto = localStorage.getItem(clave);
    if (texto === null) return inicial;
    const valor = JSON.parse(texto);
    return validar(valor) ? valor : inicial;
  } catch { return inicial; }
}

export function guardarDemo(clave, valor) {
  try { localStorage.setItem(clave, JSON.stringify(valor)); return true; }
  catch {
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('campuspide:sin-espacio'));
    return false;
  }
}

export function escucharDemo(clave, recibir) {
  if (typeof window === 'undefined') return () => {};
  const recibirCambio = (evento) => {
    if (evento.key !== clave && evento.key !== null) return;
    try { recibir(evento.newValue === null ? null : JSON.parse(evento.newValue)); } catch { /* dato inválido */ }
  };
  window.addEventListener('storage', recibirCambio);
  return () => window.removeEventListener('storage', recibirCambio);
}
