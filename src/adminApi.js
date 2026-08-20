const PASSWORD_KEY = 'admin_password';

export function getStoredPassword() {
  return localStorage.getItem(PASSWORD_KEY) || '';
}

export function setStoredPassword(password) {
  localStorage.setItem(PASSWORD_KEY, password);
}

export function clearStoredPassword() {
  localStorage.removeItem(PASSWORD_KEY);
}

async function handleResponse(res) {
  if (res.status === 401) {
    clearStoredPassword();
    const err = new Error('Contraseña incorrecta o vencida. Volvé a ingresarla.');
    err.unauthorized = true;
    throw err;
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Error ${res.status}`);
  }
  if (res.status === 204) return null;
  return res.json();
}

function authHeaders(extra = {}) {
  return { 'x-admin-password': getStoredPassword(), ...extra };
}

export function checkAdminPassword(password) {
  return fetch('/api/admin/check', { headers: { 'x-admin-password': password } }).then(handleResponse);
}

export function getPedidos() {
  return fetch('/api/admin/pedidos', { headers: authHeaders() }).then(handleResponse);
}

export function getPedidoDetail(id) {
  return fetch(`/api/admin/pedidos/${id}`, { headers: authHeaders() }).then(handleResponse);
}

export function deletePedido(id) {
  return fetch(`/api/admin/pedidos/${id}`, {
    method: 'DELETE',
    headers: authHeaders(),
  }).then(handleResponse);
}

export function updatePedidoEstado(id, estado) {
  return fetch(`/api/admin/pedidos/${id}`, {
    method: 'PATCH',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ estado }),
  }).then(handleResponse);
}

export async function exportPedidosExcel() {
  const res = await fetch('/api/admin/export/excel', { headers: authHeaders() });
  if (res.status === 401) {
    clearStoredPassword();
    throw new Error('Contraseña incorrecta o vencida. Volvé a ingresarla.');
  }
  if (!res.ok) throw new Error('No se pudo exportar');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'pedidos.xlsx';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
