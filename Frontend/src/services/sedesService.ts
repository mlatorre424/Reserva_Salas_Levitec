//llamada al BACKEND (HTTP-FRONTED)

// Importamos axios, una librería muy usada para hacer peticiones HTTP (GET, POST, PUT, DELETE).
// Es más cómoda que fetch y permite manejar errores fácilmente.

import axiosInstance from "../api/axiosInstance"; // Usamos nuestra instancia con interceptores
import type { Sede } from "../types/Sede.ts";

// Importamos la URL del BACKEND desde el archivo .env
const API_URL = import.meta.env.VITE_API_URL;

// 1) Obtener todas las sedes
// -------------------------------------------------------------------
// Esta función hace una petición GET a la API.
// Siempre que quieras obtener las sedes desde React, llamarás a getSedes().

// Promise<Sede[]> significa:
// "Esta función devuelve una PROMESA que eventualmente tendrá un ARRAY de Sede".
export const getSedes = async (): Promise<Sede[]> => {
  const token = localStorage.getItem("token"); // obtenemos el JWT

  const res = await axiosInstance.get("/api/getSedes", {
    headers: {
      Authorization: `Bearer ${token}`, // 🔹 enviamos el token
    },
  });

  return res.data;
};

// Función para GET por ID
// ---------------------------------------------------------

export const getSedeById = async (id: number): Promise<Sede> => {
  const res = await axiosInstance.get(`/api/getSedesById/${id}`);
  return res.data;
};

//Crear una nueva sede
// -------------------------------------------------------------------
// Esta función manda los datos de UNA SEDE NUEVA al backend.
// Usamos Omit<Sede, "id_sede"> porque al CREAR no enviamos el ID.
// El backend se encarga de generarlo automáticamente.
//
// Ejemplo de lo que recibe:
// { nombre: "Sede Norte", ubicacion: "Madrid" }
//
// Devuelve la sede creada (incluyendo id_sede asignado por el backend).
// ===================================================================
export const createSede = async (
  data: Omit<Sede, "id_sede"> // Recibimos solo los campos nombre y ubicacion
): Promise<Sede> => {
  // axios.post() → hace una petición POST con un cuerpo JSON.
  // `${API_URL}/sedes` → endpoint para crear una sede.
  const res = await axiosInstance.post("/api/createSedes", data);

  // res.data contendrá la sede creada con su id_sede generado.
  return res.data;
};

// Función para ACTUALIZAR una sede existente
// Hace un PUT al backend enviando los nuevos datos
// ---------------------------------------------------------
export const updateSede = async (
  id_sede: number,
  data: { nombre: string; ubicacion: string }
): Promise<Sede> => {
  // axios.put() → peticiones PUT para actualizar datos
  const res = await axiosInstance.put(
    `${API_URL}/api/updateSedesById/${id_sede}`,
    data
  );

  // devolvemos la sede actualizada
  return res.data;
};

// ---------------------------------------------------------
// Función para ELIMINAR una sede por ID
// Hace un DELETE al backend
// ---------------------------------------------------------
export const deleteSede = async (id_sede: number): Promise<void> => {
  // axios.delete() → elimina el recurso indicado
  await axiosInstance.delete(`/api/deleteSedesById/${id_sede}`);
};
