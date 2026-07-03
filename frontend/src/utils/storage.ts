// Almacenamiento de tokens en localStorage
// RIESGO: localStorage es accesible por JavaScript de cualquier script en el mismo
// origen, lo que lo hace vulnerable a XSS. Se eligió localStorage sobre cookies
// porque el backend usa Authorization: Bearer (sin cookies), siguiendo el estándar
// JWT para SPA. Para mitigar XSS, el frontend nunca usa dangerouslySetInnerHTML
// sin sanitizar y todas las entradas se renderizan con React (escapado por defecto).
// En producción se recomienda: httpOnly cookies + CSRF tokens, o usar el patrón
// BFF (Backend for Frontend) para evitar exponer tokens al JS del cliente.

export const getAccessToken = () => localStorage.getItem('accessToken');
export const setAccessToken = (t: string) => localStorage.setItem('accessToken', t);
export const getRefreshToken = () => localStorage.getItem('refreshToken');
export const setRefreshToken = (t: string) => localStorage.setItem('refreshToken', t);
export const getUser = () => { const u = localStorage.getItem('user'); return u ? JSON.parse(u) : null; };
export const setUser = (u: any) => localStorage.setItem('user', JSON.stringify(u));
export const clearTokens = () => {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('user');
};
