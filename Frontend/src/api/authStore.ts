// authStore.ts
// Este archivo sirve como puente entre React (AppContext) y axios

let token: string | null = null;
let logoutFn: (() => void) | null = null;
let isAuthChecked = false; // Variable para rastrear si se ha verificado la autenticación, refresh de página

// Se llamará desde AppContext para guardar el token actual
export const setAuthToken = (newToken: string | null) => {
  token = newToken;
  isAuthChecked = true; // marcamos que ya tenemos token cargado, refresh de página
};

// Se llamará desde AppContext para registrar la función logout
export const setLogout = (fn: () => void) => {
  logoutFn = fn;
};

// axios podrá leer el token desde aquí
export const getAuthToken = () => token;

// axios podrá llamar al logout desde aquí
export const logout = () => {
  if (logoutFn) logoutFn();
};

// getter para el interceptor, resfresh de página
export const getIsAuthChecked = () => isAuthChecked;
