const TOKEN_KEY = 'taskflow_token';

/**
 * Uses sessionStorage so the JWT is cleared when the browser tab/session ends.
 * Note: browser storage is not immune to XSS; HttpOnly cookies would be required
 * to fully prevent script access to tokens in high-security production deployments.
 */
export function getStoredToken() {
  try {
    return window.sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      window.sessionStorage.setItem(TOKEN_KEY, token);
    }
  } catch {
    // Ignore storage quota / privacy mode errors cleanly.
  }
}

export function clearStoredToken() {
  try {
    window.sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    // Ignore storage access errors cleanly.
  }
}
