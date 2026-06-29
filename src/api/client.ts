/**
 * Thin fetch wrapper around the .NET 8 Web API.
 *
 * Requests go to `/api/*` which the Vite dev server proxies to the backend
 * (see vite.config.ts). In production, set VITE_API_BASE_URL to the API origin.
 */

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? ''

/** Error thrown for any non-2xx response, carrying the HTTP status. */
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      headers: { 'Content-Type': 'application/json', ...options.headers },
      ...options,
    })
  } catch {
    // Network-level failure (server down, DNS, CORS, etc).
    throw new ApiError(
      'Could not reach the server. Is the API running?',
      0,
    )
  }

  if (!response.ok) {
    const message = await response.text().catch(() => '')
    throw new ApiError(
      message || `Request failed with status ${response.status}`,
      response.status,
    )
  }

  // 204 No Content (common for PUT/DELETE) has no body to parse.
  if (response.status === 204 || response.headers.get('content-length') === '0') {
    return undefined as T
  }

  const text = await response.text()
  return (text ? JSON.parse(text) : undefined) as T
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'POST', body: JSON.stringify(body) }),
  put: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'PUT', body: JSON.stringify(body) }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
}
