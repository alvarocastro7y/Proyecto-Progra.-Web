// Contrato HTTP del panel de administración. Todas las rutas usan la sesión actual.
const BASE = '/api/v1/admin';

function params(values) {
  const query = new URLSearchParams();
  Object.entries(values).forEach(([key, value]) => {
    if (value !== '' && value !== null && value !== undefined) query.set(key, String(value));
  });
  return `?${query}`;
}

async function api(path, options = {}) {
  const response = await fetch(`${BASE}${path}`, {
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const json = response.headers.get('content-type')?.includes('application/json')
    ? await response.json() : null;
  if (!response.ok || json?.success === false) {
    throw new Error(json?.message || json?.error || `Error ${response.status}. Vuelve a intentarlo.`);
  }
  return json?.data ?? null;
}

export const getMetrics = (filters, signal) => api(`/metrics${params(filters)}`, { signal });
export const getProfile = (signal) => api('/me', { signal });
export const saveProfileName = (name) => api('/me', {
  method: 'PATCH', body: JSON.stringify({ name }),
});
export const saveProfilePassword = (current, password, confirmation) => api('/me/password', {
  method: 'PATCH', body: JSON.stringify({ current, password, confirmation }),
});
export const getAccounts = (filters, signal) => api(`/accounts${params(filters)}`, { signal });
export const getAccount = (id) => api(`/accounts/${encodeURIComponent(id)}`);
export const setAccountBlocked = (id, blocked, reason) => api(`/accounts/${encodeURIComponent(id)}/block`, {
  method: 'PATCH', body: JSON.stringify({ blocked, reason }),
});
export const getRequests = (signal) => api('/requests', { signal });
export const decideRequest = (id, approved, reason) => api(`/requests/${encodeURIComponent(id)}`, {
  method: 'PATCH', body: JSON.stringify({ approved, reason }),
});

export const formatMoney = value => new Intl.NumberFormat('es-PE', {
  style: 'currency', currency: 'PEN',
}).format(Number(value) || 0);
export const formatNumber = value => new Intl.NumberFormat('es-PE').format(Number(value) || 0);

export function formatDate(value, short = false) {
  if (!value) return '—';
  const date = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('es-PE', short
    ? { day: '2-digit', month: '2-digit' }
    : { day: '2-digit', month: 'short', year: 'numeric' }).format(date);
}

export function defaultDates() {
  const end = new Date();
  const start = new Date(end.getTime() - 14 * 86400000);
  const lima = date => {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit',
    }).formatToParts(date);
    const value = type => parts.find(part => part.type === type)?.value;
    return `${value('year')}-${value('month')}-${value('day')}`;
  };
  return { from: lima(start), to: lima(end), venue_id: '' };
}
