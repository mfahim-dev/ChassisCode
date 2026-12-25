async function fetchJson(url, options = {}) {
  const { token, headers = {}, ...rest } = options;
  const mergedHeaders = { ...headers };
  if (token) {
    mergedHeaders.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(url, { ...rest, headers: mergedHeaders });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.details = data.details;
    throw err;
  }
  return data;
}

export function getCars(params = {}) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
  }
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return fetchJson(`/api/cars${suffix}`);
}

export function getCarByPath(make, model, generation) {
  return fetchJson(
    `/api/cars/${encodeURIComponent(make)}/${encodeURIComponent(model)}/${encodeURIComponent(generation)}`
  );
}

export function resolveChassisCode(code) {
  return fetchJson(`/api/c/${encodeURIComponent(code)}`);
}

export function getEngineByCode(code) {
  return fetchJson(`/api/engines/${encodeURIComponent(code)}`);
}

export function compareCars(slugA, slugB) {
  const pair = `${encodeURIComponent(slugA)},${encodeURIComponent(slugB)}`;
  return fetchJson(`/api/compare?cars=${pair}`);
}

export function getFamilyTree(make = '') {
  const qs = make ? `?make=${encodeURIComponent(make)}` : '';
  return fetchJson(`/api/family-tree${qs}`);
}

export function getCorrections(limit = 20) {
  return fetchJson(`/api/corrections?limit=${encodeURIComponent(limit)}`);
}

export async function submitCorrection(payload) {
  return fetchJson('/api/corrections', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function registerAccount(payload) {
  return fetchJson('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function loginAccount(payload) {
  return fetchJson('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function getCurrentUser(token) {
  return fetchJson('/api/auth/me', { token });
}

export function updateGaragePrivacy(token, garagePublic) {
  return fetchJson('/api/auth/me/privacy', {
    method: 'PATCH',
    token,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ garagePublic }),
  });
}

export function getMyGarage(token) {
  return fetchJson('/api/garage', { token });
}

export function addGarageItem(token, payload) {
  return fetchJson('/api/garage', {
    method: 'POST',
    token,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function updateGarageItem(token, itemId, payload) {
  return fetchJson(`/api/garage/${encodeURIComponent(itemId)}`, {
    method: 'PATCH',
    token,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function deleteGarageItem(token, itemId) {
  return fetchJson(`/api/garage/${encodeURIComponent(itemId)}`, {
    method: 'DELETE',
    token,
  });
}

export function getPublicGarage(username) {
  return fetchJson(`/api/garage/public/${encodeURIComponent(username)}`);
}
