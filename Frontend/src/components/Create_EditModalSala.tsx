import React, { useState, useEffect } from "react";
import type { Sala } from "../types/Sala";
import { updateSala, createSala } from "../services/salasService";
import { toast } from "react-toastify";

type ModalProps = {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  mode: "crear" | "editar";
  initialData?: Sala | null;
  idSede: number;
  onSaved: (sala: Sala, isEdit: boolean) => void;
  children?: React.ReactNode;
};

const CreateEditModalSala = ({
  isOpen,
  onClose,
  title,
  mode,
  initialData,
  idSede,
  onSaved,
  children,
}: ModalProps) => {
  // Estado del formulario

  const [form, setForm] = useState({
    idSede: idSede,
    nombre: "",
    capacidad: 0,
    ubicación: "",
  });

  // Cargar datos si es editar, y si es crear el formulario vacío
  // ----------------------------------------------------------
  // mapeamos manualmente las propiedades porque los nombres
  // de form son distintos a los de la API (nombre vs nombre_sala, idSede vs id_sede)
  useEffect(() => {
    if (mode === "editar" && initialData) {
      setForm({
        idSede: initialData.id_sede,
        nombre: initialData.nombre_sala,
        capacidad: initialData.capacidad,
        ubicación: initialData.ubicacion,
      });
    } else {
      setForm({
        idSede: idSede,
        nombre: "",
        capacidad: 0,
        ubicación: "",
      });
    }
  }, [initialData, mode, idSede, isOpen]);

  if (!isOpen) return null;

  // Función interna para crear/editar
  const handleSubmit = async () => {
    if (!form.nombre || form.nombre.trim() === "") {
      toast.error("El nombre de la sala no puede estar vacio");
      return;
    }

    if (!form.ubicación || form.ubicación.trim() === "") {
      toast.error("El nombre de la sala no puede estar vacio");
      return;
    }

    if (
      mode === "editar" &&
      initialData &&
      form.nombre === initialData.nombre_sala &&
      form.capacidad === initialData.capacidad &&
      form.ubicación === initialData.ubicacion
    ) {
      toast.info("No ha habido cambios");
      return;
    }

    // Creamos un payload con los nombres correctos para la API
    const payload = {
      id_sede: form.idSede,
      nombre_sala: form.nombre,
      capacidad: form.capacidad,
      ubicacion: form.ubicación,
    };

    if (mode === "editar" && initialData) {
      try {
        const updated = await updateSala(initialData.id_sala, payload);
        toast.success("Sala actualizada");
        onSaved(updated, true);
        onClose();
      } catch (error) {
        toast.error("Error al actualizar la sala");
        console.log(error);
      }
    } else if (mode === "crear") {
      try {
        const newSala = await createSala(payload);
        toast.success("Sala creada");
        onSaved(newSala, false);
        onClose();
      } catch (error) {
        toast.error("Error al crear la sala");
        console.log(error);
      }
    }
  };

  return (
    <>
      {/* Fondo oscuro  */}
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex justify-center items-center z-40 animate-fadeIn">
        {/* Contenedor del modal */}
        <div className="bg-white rounded-xl shadow-xl w-[90%] max-w-md p-6 animate-scaleIn z-50">
          {/* Título del modal */}
          <h2 className="text-xl font-bold text-[#0D5C4A] mb-4 uppercase tracking-wide">
            {title}
          </h2>
          {/* FORMULARIO PARA CREAR/EDITAR */}
          <div className="flex flex-col gap-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSubmit();
              }}
              className="flex flex-col gap-4"
            >
              <label
                htmlFor="Nombre de la sala"
                className="text-gray-700 font-medium mb-1"
              >
                Nombre
              </label>
              <input
                type="text"
                placeholder="Nombre de la sala"
                value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                className="border p-2 rounded"
              />
              <label
                htmlFor="nombre"
                className="text-gray-700 font-medium mb-1"
              >
                Capacidad
              </label>
              <input
                type="number"
                placeholder="Capacidad"
                value={form.capacidad}
                min={1}
                onChange={(e) =>
                  setForm({ ...form, capacidad: Number(e.target.value) })
                }
                className="border p-2 rounded"
              />
              <label
                htmlFor="nombre"
                className="text-gray-700 font-medium mb-1"
              >
                Ubicación
              </label>
              <input
                type="text"
                placeholder="Ubicación"
                value={form.ubicación}
                onChange={(e) =>
                  setForm({ ...form, ubicación: e.target.value })
                }
                className="border p-2 rounded"
              />
              {/* Contenido extra opcional (children) */}
              {children}
              {/* Botón enviar/guarar cambios  */}
              <button
                onClick={handleSubmit}
                className="bg-[#009688] text-white p-2 rounded hover:bg-[#00796b] transition"
              >
                {mode === "editar" ? "Guardar Cambios" : "Crear Sala"}
              </button>
            </form>
          </div>
          {/* Botón "Cerrar" */}
          <button
            onClick={onClose}
            className="mt-4 w-full py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 font-semibold rounded-md transition"
          >
            Cerrar
          </button>
        </div>
      </div>
      {/* Animaciones Tailwind */}
      <style>
        {`
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes scaleIn { from { transform: scale(0.8); opacity: 0; } to { transform: scale(1); opacity: 1; } }

        .animate-fadeIn { animation: fadeIn 0.2s ease-out; }
        .animate-scaleIn { animation: scaleIn 0.25s ease-out; }
      `}
      </style>
    </>
  );
};

export default CreateEditModalSala;
