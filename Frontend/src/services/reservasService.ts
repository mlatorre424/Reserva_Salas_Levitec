//llamada al BACKEND (HTTP-FRONTED)

// Importamos axios, una librería muy usada para hacer peticiones HTTP (GET, POST, PUT, DELETE).
// Es más cómoda que fetch y permite manejar errores fácilmente.
import axiosInstance from "../api/axiosInstance";
import type { Reserva } from "../types/Reserva.ts"; // Importamos SOLO el tipo Reserva

// Importamos la URL del BACKEND desde el archivo .env
const API_URL = import.meta.env.VITE_API_URL;

// 1) Obtener todas las Reservas
// -------------------------------------------------------------------
// Esta función hace una petición GET a la API.
// Siempre que quieras obtener las reservas desde React, llamarás a getReservas().

// Promise<Reserva[]> significa:
// "Esta función devuelve una PROMESA que eventualmente tendrá un ARRAY de Sede".
export const getReservas = async (): Promise<Reserva[]> => {
  // axios.get() → envía una petición GET a la ruta indicada.
  // `${API_URL}/sedes` → construye la URL completa: http://localhost:3000/sedes

  // await → Esperamos que el backend responda antes de continuar.
  // res contendrá TOOODA la respuesta, no solo los datos.
  const res = await axiosInstance.get("/api/getReservas");

  // res.data contiene únicamente el JSON que envía tu backend.
  // Devolvemos ese JSON como array de Sede.
  return res.data;
};

// Función para GET por ID
// ---------------------------------------------------------

export const getReservaById = async (id: number): Promise<Reserva> => {
  const res = await axiosInstance.get(`/api/getReservasById/${id}`);
  return res.data;
};

//Crear una nueva reserva
// -------------------------------------------------------------------
// Esta función manda los datos de UNA reserva NUEVA al backend.
// Usamos Omit<Reserva, "id_reserva"> porque al CREAR no enviamos el ID.
// El backend se encarga de generarlo automáticamente.

//
// Devuelve la reserva creada (incluyendo id_reserva asignado por el backend).
// ===================================================================
// Crear una nueva reserva
// ---------------------------------------------------------
export const createReserva = async (
  data: Omit<Reserva, "id_reserva">
): Promise<Reserva> => {
  const res = await axiosInstance.post("/api/createReservas", data);
  return res.data; // reserva creada devuelta por el backend
};

// Función para ACTUALIZAR una reserva existente
// Hace un PUT al backend enviando los nuevos datos
// ---------------------------------------------------------
export const updateReserva = async (
  id_reserva: number,
  data: Partial<Reserva> // permite actualizar cualquier campo
): Promise<Reserva> => {
  // axios.put() → peticiones PUT para actualizar datos
  const res = await axiosInstance.put(
    `/api/updateReservasById/${id_reserva}`,
    data
  );

  // devolvemos la reserva actualizada
  return res.data;
};

// ---------------------------------------------------------
// Función para ELIMINAR una reserva por ID
// Hace un DELETE al backend
// ---------------------------------------------------------
export const deleteReserva = async (id_reserva: number): Promise<void> => {
  // axios.delete() → elimina el recurso indicado
  await axiosInstance.delete(`/api/deleteReservasById/${id_reserva}`);
};

// Función para obtener reservas filtradas por ID de SEDE
// Devuelve SOLO las reservas pertenecientes a esa sede.
// Muy útil para mostrar las reservas en FullCalendar filtradas.
export const getReservasByIdSede = async (
  idSede: number
): Promise<Reserva[]> => {
  // GET al backend pasándole el id de la sede
  const res = await axiosInstance.get(
    `/api/getReservasByIdSede/sede/${idSede}`
  );

  // El backend responde con un array de reservas
  return res.data;
};
