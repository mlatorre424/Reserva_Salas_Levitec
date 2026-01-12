import axios from "axios";

// 1 Creamos una instancia de axios
const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL, // URL base del backend
  headers: {
    "Content-Type": "application/json", // Siempre enviamos JSON
  },
});

// 2️ Funcionalidad para conectar con AppContext mediante un "puente"
// Importamos las funciones de authStore
// Este puente permite que axios lea el token actualizado y ejecute logout
import {
  getAuthToken,
  logout as logoutAxios,
  getIsAuthChecked,
} from "./authStore";
// 3️ Configuramos interceptors automáticos
axiosInstance.interceptors.request.use(
  (config) => {
    // Leemos token actual desde authStore
    const token = getAuthToken();
    if (token) {
      // Añadimos automáticamente el token al header Authorization
      config.headers = config.headers ?? {};
      config.headers["Authorization"] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    // Si el backend devuelve 401, hacemos logout automático
    // Evitamos ejecutar logout varias veces por la misma petición usando un flag `_retry`.
    const status = error.response?.status;
    const originalRequest: any = error.config || {};
    if (status === 401 && getIsAuthChecked()) {
      if (!originalRequest._retry) {
        originalRequest._retry = true;
        logoutAxios();
        console.error(
          "Token inválido o expirado. Sesión cerrada automáticamente."
        );
      } else {
        // Si ya habíamos intentado el logout para esta petición, no hacemos nada
        console.warn(
          "401 recibido pero ya se procesó logout para esta petición"
        );
      }
    }
    return Promise.reject(error);
  }
);

// 4️ Exportamos la instancia para usarla en los servicios
export default axiosInstance;
