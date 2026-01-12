import React from "react";

type ModalProps = {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children?: React.ReactNode;
  onDelete: () => void;
};

const DeleteModal = ({
  isOpen,
  onClose,
  title,
  children,
  onDelete,
}: ModalProps) => {
  if (!isOpen) return null;

  return (
    <>
      {/* Fondo oscuro */}
      <div
        className="
          fixed inset-0 
          bg-black/50 backdrop-blur-sm 
          flex justify-center items-center
          z-40
          animate-fadeIn
        "
      >
        {/* Contenedor del modal */}
        <div
          className="
            bg-white rounded-xl shadow-xl 
            w-[90%] max-w-md p-6 
            animate-scaleIn 
            z-50
          "
        >
          {/* Título opcional del modal */}
          {title && (
            <h2 className="text-xl font-bold text-[#0D5C4A] mb-4 uppercase tracking-wide">
              {title}
            </h2>
          )}

          {/* Contenido dinámico */}
          {children}

          {/* Botón "eliminar" */}
          <button
            onClick={onDelete}
            className="
    mt-6 w-full py-2 
    bg-gray-200 hover:bg-gray-300 
    text-red-600 hover:text-red-700 
    font-semibold rounded-md transition
  "
          >
            Eliminar
          </button>
          {/* Botón "Cerrar"*/}
          <button
            onClick={onClose}
            className="
                mt-6 w-full py-2 
                bg-gray-200 hover:bg-gray-300 
                text-gray-700 font-semibold 
                rounded-md transition
              "
          >
            Cerrar
          </button>
        </div>
      </div>

      {/* Animaciones Tailwind */}
      <style>
        {`
          @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
          }

          @keyframes scaleIn {
            from { transform: scale(0.8); opacity: 0; }
            to { transform: scale(1); opacity: 1; }
          }

          .animate-fadeIn {
            animation: fadeIn 0.2s ease-out;
          }

          .animate-scaleIn {
            animation: scaleIn 0.25s ease-out;
          }
        `}
      </style>
    </>
  );
};

export default DeleteModal;
