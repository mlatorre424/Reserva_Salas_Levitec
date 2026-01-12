import React, { useContext } from "react";
import type { Usuario } from "../types/Usuario";
import { AppContext } from "../context/AppContext";
import UsuarioForm from "./UsuarioForm";

type ModalProps = {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  mode: "crear" | "editar";
  initialData?: Usuario | null;
  onSaved: (usuario: Usuario, isEdit: boolean) => void;
  children?: React.ReactNode;
  idSede?: number;
};

const CreateEditModalUsuario = ({
  isOpen,
  onClose,
  title,
  mode,
  initialData,
  onSaved,
  children,
  idSede,
}: ModalProps) => {
  useContext(AppContext);

  if (!isOpen) return null;

  const handleFormSaved = (usuario: Usuario, isEdit: boolean) => {
    onSaved(usuario, isEdit);
    onClose();
  };

  return (
    <>
      {/* Fondo oscuro */}
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex justify-center items-center z-40 animate-fadeIn">
        {/* Contenedor del modal */}
        <div className="bg-white rounded-xl shadow-xl w-[90%] max-w-md p-6 animate-scaleIn z-50">
          {/* Título del modal */}
          <h2 className="text-xl font-bold text-[#0D5C4A] mb-4 uppercase tracking-wide">
            {title}
          </h2>
          <UsuarioForm
            initialData={initialData}
            mode={mode}
            onSaved={handleFormSaved}
            onCancel={onClose}
            idSede={idSede}
          >
            {children}
          </UsuarioForm>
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
export default CreateEditModalUsuario;
