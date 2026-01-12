import { useState, useEffect } from "react";
import type { Sede } from "../types/Sede";
import { updateSede, createSede } from "../services/sedesService";
import { toast } from "react-toastify";

type ModalProps = {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  mode: "crear" | "editar"; // crear: formulario vacio, editar carga datos de initialdata
  initialData?: Sede | null; // solo en modo editar es la sede selccionada
  onSaved?: (sede: Sede, isEdit: boolean) => void; // para actualizar lista en el padre
  //si es creación pasará pasa/añade la nueva sede, si es edición actualiza lista sera la sede ya modificada
  //isEdit: boolean, indica si la sede es una edición (true) o una creación (false).
};

const CreateEditModalsede = ({
  isOpen,
  onClose,
  title,
  mode,
  initialData,
  onSaved,
}: ModalProps) => {
  // Estado del formulario
  const [form, setForm] = useState({ nombre: "", ubicacion: "" });

  // Cargar datos si es editar datos y form, y si no form vacio

  useEffect(() => {
    if (initialData && mode === "editar") setForm(initialData);
    else setForm({ nombre: "", ubicacion: "" });
  }, [initialData, mode, isOpen]);

  if (!isOpen) return null;

  // Función interna para crear/editar

  const handleSubmit = async () => {
    if (!form.nombre || form.nombre.trim() === "") {
      toast.error("El nombre de la sede no puede estar vacio");
      return;
    }
    if (!form.ubicacion || form.ubicacion.trim() === "") {
      toast.error("La ubicación de la sede no puede estar vacio");
      return;
    }

    if (
      mode === "editar" &&
      initialData &&
      form.nombre === initialData.nombre &&
      form.ubicacion === initialData.ubicacion
    ) {
      toast.info("No ha habido cambios");
      return;
    }

    if (mode === "editar" && initialData) {
      try {
        const updated = await updateSede(initialData.id_sede, form);
        toast.success("Sede actualizada");
        onSaved?.(updated, true);
        onClose();
      } catch (error) {
        toast.error("Error al actualizar la sede");
        console.log(error);
      }
    } else if (mode === "crear") {
      try {
        const newSede = await createSede(form);
        toast.success("Sede creada");
        onSaved?.(newSede, false);
        onClose();
      } catch (error) {
        toast.error("Error al crear la sede");
        console.log(error);
      }
    }
  };

  return (
    <>
      {/* Fondo oscuro (overlay) - con animación de opacidad */}
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex justify-center items-center z-40 animate-fadeIn">
        {/* Contenedor del modal */}
        <div className="bg-white rounded-xl shadow-xl w-[90%] max-w-md p-6 animate-scaleIn z-50">
          {/* Título del modal   */}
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
                htmlFor="nombre"
                className="text-gray-700 font-medium mb-1"
              >
                Nombre
              </label>
              <input
                type="text"
                placeholder="Nombre"
                value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                className="border p-2 rounded"
              />
              <label
                htmlFor="ubicacion"
                className="text-gray-700 font-medium mb-1"
              >
                Ubicación
              </label>
              <input
                type="text"
                placeholder="Ubicación"
                value={form.ubicacion}
                onChange={(e) =>
                  setForm({ ...form, ubicacion: e.target.value })
                }
                className="border p-2 rounded"
              />
              {/* Botón guardar cambios*/}
              <button
                onClick={handleSubmit}
                className="bg-[#009688] text-white p-2 rounded hover:bg-[#00796b] transition"
              >
                {mode === "editar" ? "Guardar Cambios" : "Crear Sede"}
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

export default CreateEditModalsede;
