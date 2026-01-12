//llamada al BACKEND (HTTP - FRONTEND)

//importamos axios, libreria para hacer peticiones HTTP (GET, POST, PUT, DELETE)

import axiosInstance from "../api/axiosInstance"; // Usamos nuestra instancia con interceptores
import type { Usuario } from "../types/Usuario.ts";
import type { AuthResponse } from "../types/AuthResponse.ts";
import type { UsuarioCreate } from "../types/UsuarioCreate";
//importamos la URL del BACKEND desde el archivo .env
const API_URL = import.meta.env.VITE_API_URL;

//------------------------------------------
// GET USUARIOS - obtener todos los usuarios
//------------------------------------------

export const getUsuarios = async (): Promise<Usuario[]> => {
  const res = await axiosInstance.get("/api/getUsuarios");
  return res.data;
};

//-----------------------------------------
// DELETE USUARIO--------------------------
//-----------------------------------------

export const deleteUsuario = async (id_usuario: number): Promise<void> => {
  await axiosInstance.delete(`/api/deleteUsuariosById/${id_usuario}`);
};

//-----------------------------------------
// CREATE USUARIO--------------------------
//-----------------------------------------
export const createUsuario = async (
  usuario: UsuarioCreate
): Promise<Usuario> => {
  const res = await axiosInstance.post<Usuario>(
    `${API_URL}/api/createUsuarios`,
    usuario
  );
  return res.data;
};

//-----------------------------------------
// UPDATE USUARIO--------------------------
//-----------------------------------------

export const updateUsuario = async (
  id_usuario: number,
  usuario: Omit<Usuario, "id_usuario">
): Promise<Usuario> => {
  const res = await axiosInstance.put<Usuario>(
    `${API_URL}/api/updateUsuariosById/${id_usuario}`,
    usuario
  );
  return res.data;
};

//----------------------------------------
// AuthLogin - validar login usuario
//----------------------------------------
export const authLogin = async (
  email: string,
  contraseña: string
): Promise<AuthResponse> => {
  const res = await axiosInstance.post<AuthResponse>(`${API_URL}/`, {
    email,
    contraseña,
  });
  return res.data;
};

//----------------------------------------------------
// GET USUARIOS BY SEDE - obtener usuarios por id_sede
//----------------------------------------------------

export const getUsuariosBySede = async (
  id_sede: number
): Promise<Usuario[]> => {
  const res = await axiosInstance.get(`/api/getUsuariosByIdSede/${id_sede}`);
  return res.data;
};
