import axiosInstance from "../api/axiosInstance";
import type { Asistente } from "../types/Asistente";
//importamos la URL del BACKEND desde el archivo .env
const API_URL = import.meta.env.VITE_API_URL;

//------------------------------------------
// GET ASISTENTES BY RESERVA - obtener asistentes de una reserva
//------------------------------------------

export const getAsistentesByReserva = async (
  id_reserva: number
): Promise<Asistente[]> => {
  const res = await axiosInstance.get(
    `/api/getAsistentesByReserva/${id_reserva}`
  );
  return res.data;
};

//-----------------------------------------
// UPDATE ESTADO ASISTENTE - cambiar estado de asistencia
//-----------------------------------------

export const updateEstadoAsistente = async (
  id_reserva_asistente: number,
  estado: "Pendiente" | "Confirmado" | "Rechazado"
): Promise<Asistente> => {
  const res = await axiosInstance.put<Asistente>(
    `${API_URL}/api/updateEstadoAsistente/${id_reserva_asistente}`,
    { estado_asistencia: estado }
  );
  return res.data;
};
