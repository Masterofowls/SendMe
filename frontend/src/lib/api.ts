const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string,
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: 'include',
    headers,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }
  const ct = res.headers.get('content-type') ?? '';
  if (ct.includes('application/json')) {
    return res.json() as Promise<T>;
  }
  return null as unknown as T;
}

export const apiGet = <T>(path: string, token?: string) =>
  request<T>(path, { method: 'GET' }, token);

export const apiPost = <T>(path: string, body: unknown, token?: string) =>
  request<T>(path, { method: 'POST', body: JSON.stringify(body) }, token);

export const apiPatch = <T>(path: string, body: unknown, token?: string) =>
  request<T>(path, { method: 'PATCH', body: JSON.stringify(body) }, token);

export const apiDelete = <T>(path: string, token?: string) =>
  request<T>(path, { method: 'DELETE' }, token);
