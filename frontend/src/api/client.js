const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';
const TOKEN_STORAGE_KEY = 'syllabustrack_tokens';

let refreshPromise = null;
let onAuthFailureCallback = null;

export function setAuthFailureHandler(cb) {
  onAuthFailureCallback = cb;
}

export function getStoredTokens() {
  try {
    const raw = localStorage.getItem(TOKEN_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function storeTokens(tokens) {
  if (!tokens) {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    return;
  }
  localStorage.setItem(TOKEN_STORAGE_KEY, JSON.stringify(tokens));
}

async function performTokenRefresh() {
  const tokens = getStoredTokens();
  if (!tokens?.refreshToken) {
    throw new Error('No refresh token available');
  }

  const response = await fetch(`${API_BASE}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken: tokens.refreshToken }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.accessToken) {
    storeTokens(null);
    if (onAuthFailureCallback) onAuthFailureCallback();
    throw new Error(data.message || 'Session expired. Please sign in again.');
  }

  storeTokens({
    accessToken: data.accessToken,
    refreshToken: data.refreshToken || tokens.refreshToken,
  });

  return data.accessToken;
}

/**
 * Fetch API wrapper with automatic JWT Bearer attachment and refresh-token retry on 401.
 */
export async function apiRequest(endpoint, options = {}, isRetry = false) {
  const tokens = getStoredTokens();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (tokens?.accessToken && !headers.Authorization) {
    headers.Authorization = `Bearer ${tokens.accessToken}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  const isAuthEndpoint =
    endpoint.startsWith('/auth/login') ||
    endpoint.startsWith('/auth/register') ||
    endpoint.startsWith('/auth/refresh');

  if (response.status === 401 && !isRetry && !isAuthEndpoint && tokens?.refreshToken) {
    if (!refreshPromise) {
      refreshPromise = performTokenRefresh().finally(() => {
        refreshPromise = null;
      });
    }
    const newAccessToken = await refreshPromise;
    return apiRequest(
      endpoint,
      {
        ...options,
        headers: {
          ...(options.headers || {}),
          Authorization: `Bearer ${newAccessToken}`,
        },
      },
      true
    );
  }

  if (!response.ok) {
    const error = new Error(data.message || `Request failed (${response.status})`);
    error.status = response.status;
    error.code = data.code;
    throw error;
  }

  return data;
}
