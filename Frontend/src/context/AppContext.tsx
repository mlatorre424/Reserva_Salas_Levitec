import React, { createContext, useState, useEffect } from "react";
import type { Usuario } from "../types/Usuario";
import { setAuthToken, setLogout } from "../api/authStore";

// Creamos el contexto
export const AppContext = createContext({
  usuario: null as Usuario | null, // estado que guarda el usuario logueado
  token: null as string | null, // estado que guarda el token
  setUsuario: (usuario: Usuario | null, token?: string) => {}, // función para actualizar usuario y token
  logout: () => {}, // función para hacer logout
});

// Creamos el Provider
export const AppProvider = ({ children }: { children: React.ReactNode }) => {
  // -------------------------
  // Inicializamos el estado leyendo localStorage
  // -------------------------
  const [usuarioState, setUsuarioState] = useState<Usuario | null>(() => {
    try {
      const saved = localStorage.getItem("usuario");
      return saved ? (JSON.parse(saved) as Usuario) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem("token");
    } catch {
      return null;
    }
  });

  // -------------------------
  // Sincronizamos token con authStore al montar
  // -------------------------
  useEffect(() => {
    setAuthToken(token);
    setLogout(logout); // Registramos logout global
  }, []);

  // -------------------------
  // setUsuario actualiza estado, localStorage y authStore
  // -------------------------
  const setUsuario = (usuario: Usuario | null, newToken?: string) => {
    setUsuarioState(usuario);
    setToken(newToken || null);
    setAuthToken(newToken || null);

    if (usuario) {
      try {
        // Nos aseguramos de que rolGlobal siempre exista
        const usuarioConRol = {
          ...usuario,
          rolGlobal: usuario.rolGlobal || "user",
        };
        localStorage.setItem("usuario", JSON.stringify(usuarioConRol));
        if (newToken) {
          localStorage.setItem("token", newToken);
        }
      } catch (err) {
        console.error("Error guardando usuario o token en localStorage", err);
      }
    } else {
      // Si no hay usuario, eliminamos de localStorage
      localStorage.removeItem("usuario");
      localStorage.removeItem("token");
    }
  };

  // -------------------------
  // logout limpia estado, localStorage y authStore
  // -------------------------
  const logout = () => {
    setUsuarioState(null);
    setToken(null);
    setAuthToken(null);

    localStorage.removeItem("usuario");
    localStorage.removeItem("token");
  };

  // -------------------------
  // Cada vez que cambia el token, sincronizamos authStore
  // -------------------------
  useEffect(() => {
    setAuthToken(token);
  }, [token]);

  return (
    <AppContext.Provider
      value={{
        usuario: usuarioState,
        token,
        setUsuario,
        logout,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};
