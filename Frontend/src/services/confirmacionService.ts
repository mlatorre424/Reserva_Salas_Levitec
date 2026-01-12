import axios from "axios";
import type { AsistenteDetalle } from "../types/Asistente";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080";

export const verificarToken = async (
  token: string
): Promise<AsistenteDetalle> => {
  const response = await axios.get(
    `${API_URL}/api/asistentes/verificar/${token}`
  );
  return response.data;
};

export const confirmarAsistencia = async (token: string): Promise<void> => {
  await axios.post(`${API_URL}/api/asistentes/confirmar/${token}`);
};

export const rechazarAsistencia = async (token: string): Promise<void> => {
  await axios.post(`${API_URL}/api/asistentes/rechazar/${token}`);
};
