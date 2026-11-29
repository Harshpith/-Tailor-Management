
const TOKEN_KEY = "tailor-auth-token";

export async function apiFetch(url, options = {}) {
  const token = localStorage.getItem(TOKEN_KEY);

  const headers = new Headers(options.headers || {});

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  return fetch(url, {
    ...options,
    headers,
  });
}

export { TOKEN_KEY };
