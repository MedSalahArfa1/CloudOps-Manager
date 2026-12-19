// Petit client HTTP : ajoute le token JWT et gère les erreurs
export async function api(path: string, options: RequestInit = {}) {
  const token = localStorage.getItem('token');

  const res = await fetch('/api' + path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  // Token expiré => retour à la page de connexion
  if (res.status === 401 && token) {
    logout();
    return null;
  }

  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const msg = Array.isArray(data?.message) ? data.message.join(', ') : data?.message;
    throw new Error(msg || 'Erreur ' + res.status);
  }
  return data;
}

// Raccourcis
export const post = (path: string, body: any) => api(path, { method: 'POST', body: JSON.stringify(body) });
export const patch = (path: string, body: any) => api(path, { method: 'PATCH', body: JSON.stringify(body) });
export const del = (path: string) => api(path, { method: 'DELETE' });

// ----- Session -----
export type Role = 'ADMIN' | 'DEVOPS' | 'VIEWER';
export type SessionUser = { id: number; email: string; fullName: string; role: Role };

export function saveSession(data: { token: string; user: SessionUser }) {
  localStorage.setItem('token', data.token);
  localStorage.setItem('user', JSON.stringify(data.user));
}

export function getUser(): SessionUser | null {
  if (typeof window === 'undefined') return null;
  return JSON.parse(localStorage.getItem('user') || 'null');
}

export function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = '/login';
}

// L'utilisateur connecté a-t-il un de ces rôles ?
export function hasRole(...roles: Role[]) {
  const user = getUser();
  return !!user && roles.includes(user.role);
}

export const formatDate = (d: string) => new Date(d).toLocaleString('fr-FR');
