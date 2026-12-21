// Memory first, localStorage so a reload keeps the session. A script injected into the page
// could read localStorage; this is listed under limitations.
const KEY = 'ich.token';
let memory = null;

export const tokenStore = {
  get: () => memory ?? localStorage.getItem(KEY),
  set(token) {
    memory = token;
    localStorage.setItem(KEY, token);
  },
  clear() {
    memory = null;
    localStorage.removeItem(KEY);
  },
};
