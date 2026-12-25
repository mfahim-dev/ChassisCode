async function fetchJson(url) {
  const res = await fetch(url);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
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
  const res = await fetch('/api/corrections', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Submission failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}
