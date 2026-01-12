import React, { useState, useEffect, useContext } from "react";
import type { Usuario } from "../types/Usuario";
import { updateUsuario, createUsuario } from "../services/usuariosService";
import { toast } from "react-toastify";
import { AppContext } from "../context/AppContext";
import { createRol } from "../services/rolesService";
import type { UsuarioCreate } from "../types/UsuarioCreate";

type FormProps = {
  initialData?: Usuario | null;
  mode: "crear" | "editar";
  onSaved: (usuario: Usuario, isEdit: boolean) => void;
  onCancel?: () => void;
  children?: React.ReactNode;
  labelLeft?: boolean;
  labelColor?: string;
  idSede?: number; // <- idSede opcional para crear rol al crear usuario
};

const UsuarioForm = ({
  initialData,
  mode,
  onSaved,
  onCancel,
  children,
  labelLeft = false,
  labelColor = "text-gray-700",
  idSede,
}: FormProps) => {
  // Estado del formulario
  const [form, setForm] = useState({
    idUsuario: initialData?.id_usuario || 0,
    nombre_apellido: initialData?.nombre_apellido || "",
    contraseña: initialData?.contraseña || "",
    email: initialData?.email || "",
    departamento: initialData?.departamento || "",
  });

  const { token, setUsuario } = useContext(AppContext);

  // Cuando cambian los datos iniciales o el modo, actualizar el form
  useEffect(() => {
    if (mode === "editar" && initialData) {
      setForm({
        idUsuario: initialData.id_usuario,
        nombre_apellido: initialData.nombre_apellido,
        contraseña: initialData.contraseña,
        email: initialData.email,
        departamento: initialData.departamento,
      });
    }
  }, [initialData, mode]);

  // Función para manejar submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Comprobar si no hay cambios en edición
    if (
      mode === "editar" &&
      initialData &&
      form.nombre_apellido === initialData.nombre_apellido &&
      form.contraseña === initialData.contraseña &&
      form.email === initialData.email &&
      form.departamento === initialData.departamento
    ) {
      toast.info("No ha habido cambios");
      return;
    }

    // Validaciones básicas
    if (!form.nombre_apellido.trim()) {
      toast.error("El nombre y apellido no puede estar vacío");
      return;
    }
    if (!form.contraseña.trim()) {
      toast.error("La contraseña no puede estar vacía");
      return;
    }
    if (!form.email.trim()) {
      toast.error("El email no puede estar vacío");
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(form.email)) {
      toast.error("El email no tiene un formato válido");
      return;
    }
    if (!form.departamento.trim()) {
      toast.error("El departamento no puede estar vacío");
      return;
    }

    // Payload para backend
    const payload: UsuarioCreate = {
      nombre_apellido: form.nombre_apellido,
      contraseña: form.contraseña,
      email: form.email,
      departamento: form.departamento,
      ...(idSede ? { id_sede: idSede } : {}),
    };

    try {
      if (mode === "editar" && initialData) {
        // Actualizar usuario existente
        const updatedUsuario = await updateUsuario(
          initialData.id_usuario,
          payload
        );
        // NO actualizar el usuario logueado - solo mostrar mensaje
        toast.success("Usuario actualizado con éxito");
        onSaved(updatedUsuario, true);
      } else {
        // Crear nuevo usuario
        const newUsuario = await createUsuario(payload);

        // Crear rol por defecto si idSede está definido
        if (idSede) {
          await createRol({
            id_usuario: newUsuario.id_usuario,
            id_sede: idSede, // <- clave: enviar idSede en el body
            nombre_rol: "usuario", // rol por defecto
          });
        }

        toast.success("Usuario creado con éxito");
        onSaved(newUsuario, false);
      }
    } catch (error: any) {
      console.error(error);
      // Mostrar mensaje de error específico si viene del backend
      const errorMsg = error?.response?.data?.error || 
        (mode === "editar" ? "Error al actualizar el usuario" : "Error al crear el usuario");
      toast.error(errorMsg);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={`flex flex-col gap-4 ${
        labelLeft ? "text-left" : "text-center"
      }`}
    >
      {/* Nombre y Apellido */}
      <div>
        <label
          htmlFor="nombre_apellido"
          className={`text-gray-700 font-medium mb-1 block`}
          style={labelColor ? { color: labelColor } : {}}
        >
          Nombre y Apellido
        </label>
        <input
          type="text"
          id="nombre_apellido"
          placeholder="Nombre y Apellido"
          value={form.nombre_apellido}
          onChange={(e) =>
            setForm({ ...form, nombre_apellido: e.target.value })
          }
          className="border p-2 rounded w-full"
        />
      </div>

      {/* Contraseña */}
      <div>
        <label
          htmlFor="contraseña"
          className="text-gray-700 font-medium mb-1 block"
          style={labelColor ? { color: labelColor } : {}}
        >
          Contraseña
        </label>
        <input
          type="text"
          id="contraseña"
          placeholder="Contraseña"
          value={form.contraseña}
          onChange={(e) => setForm({ ...form, contraseña: e.target.value })}
          className="border p-2 rounded w-full"
        />
      </div>

      {/* Email */}
      <div>
        <label
          htmlFor="email"
          className="text-gray-700 font-medium mb-1 block"
          style={labelColor ? { color: labelColor } : {}}
        >
          Email
        </label>
        <input
          type="email"
          id="email"
          placeholder="email@example.com"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          className="border p-2 rounded w-full"
        />
      </div>

      {/* Departamento */}
      <div>
        <label
          htmlFor="departamento"
          className="text-gray-700 font-medium mb-1 block"
          style={labelColor ? { color: labelColor } : {}}
        >
          Departamento
        </label>
        <input
          type="text"
          id="departamento"
          placeholder="Departamento"
          value={form.departamento}
          onChange={(e) => setForm({ ...form, departamento: e.target.value })}
          className="border p-2 rounded w-full"
        />
      </div>

      {/* Badge informativo */}
      {children && <div className="flex justify-center">{children}</div>}

      {/* Botones Cancelar / Crear */}
      <div className="flex gap-3 mt-6">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 px-4 py-2 rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-100 transition"
          >
            Cancelar
          </button>
        )}
        <button
          type="submit"
          className={`${
            onCancel ? "flex-1" : "w-full"
          } px-4 py-2 rounded-lg bg-[#00796b] text-white font-medium hover:bg-[#005d52] transition`}
        >
          {mode === "editar" ? "Guardar" : "Crear"}
        </button>
      </div>
    </form>
  );
};

export default UsuarioForm;
