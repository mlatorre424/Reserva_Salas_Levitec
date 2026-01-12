// ===========================================================
// servicios/salasServices.ts
// Servicio para consumir la API de SALAS (CRUD completo)
// ===========================================================

import axiosInstance from "../api/axiosInstance";
import type { Sala } from "../types/Sala";

const API_URL = import.meta.env.VITE_API_URL;

// ---------------------------------------------------------
// 1) GET → Todas las salas
// ---------------------------------------------------------
export const getSalas = async (): Promise<Sala[]> => {
  const res = await axiosInstance.get("/api/getSalas");
  return res.data;
};

// ---------------------------------------------------------
// 2) GET → Sala por ID
// ---------------------------------------------------------
export const getSalaById = async (id: number): Promise<Sala> => {
  const res = await axiosInstance.get(`/api/getSalasById/${id}`);
  return res.data;
};

// ---------------------------------------------------------
// 3) GET → Salas por sede
// ---------------------------------------------------------
export const getSalasBySedeId = async (id_sede: number): Promise<Sala[]> => {
  const res = await axiosInstance.get(
    `${API_URL}/api/getSalasByIdSede/sede/${id_sede}`
  );
  return res.data;
};

// ---------------------------------------------------------
// 4) POST → Crear sala
// ---------------------------------------------------------
export const createSala = async (
  data: Omit<Sala, "id_sala">
): Promise<Sala> => {
  const res = await axiosInstance.post("/api/CreateSalas", data);
  return res.data;
};

// ---------------------------------------------------------
// 5) PUT → Actualizar sala
// ---------------------------------------------------------
export const updateSala = async (
  id_sala: number,
  data: Partial<Omit<Sala, "id_sala">>
): Promise<Sala> => {
  const res = await axiosInstance.put(
    `${API_URL}/api/updateSalasById/${id_sala}`,
    data
  );
  return res.data;
};

// ---------------------------------------------------------
// 6) DELETE → Eliminar sala
// ---------------------------------------------------------
export const deleteSala = async (id_sala: number): Promise<void> => {
  await axiosInstance.delete(`/api/deleteSalasById/${id_sala}`);
};
