import axiosInstance from "../api/axiosInstance";
import type { Rol } from "../types/Rol";

//importamos la URL del BACKEND desde el archivo .env
const API_URL = import.meta.env.VITE_API_URL;

export const getRoles = async (): Promise<Rol[]> => {
  const res = await axiosInstance.get("/api/getRoles");
  return res.data;
};

export const getRolById = async (id: number): Promise<Rol> => {
  const res = await axiosInstance.get(`/api/getRolesById/${id}`);
  return res.data;
};

export const createRol = async (data: Omit<Rol, "id_rol">): Promise<Rol> => {
  const res = await axiosInstance.post("/api/createRoles", data);
  return res.data;
};
export const updateRol = async (
  id_rol: number,
  data: Omit<Rol, "id_rol">
): Promise<Rol> => {
  const res = await axiosInstance.put(`/api/updateRolesById/${id_rol}`, data);
  return res.data;
};

export const deleteRol = async (id_rol: number): Promise<void> => {
  await axiosInstance.delete(`/api/deleteRolesById/${id_rol}`);
};
