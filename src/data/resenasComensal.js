// Contrato HTTP de las valoraciones del comensal autenticado.
async function request(path, options = {}) {
  const response = await fetch(`/api/v1/comensal${path}`, {
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const result = await response.json();
  if (!response.ok || !result.success) throw new Error(result.message || 'No se pudo procesar la valoración.');
  return result.data;
}

export const listarResenas = () => request('/reviews');
export const resenaDelPedido = code => request(`/orders/${encodeURIComponent(code)}/review`);
export const guardarResena = (code, score, comment, products) => request(`/orders/${encodeURIComponent(code)}/review`, {
  method: 'POST', body: JSON.stringify({ score, comment, products }),
});
