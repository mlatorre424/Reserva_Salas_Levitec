import { useState, useContext } from "react";
import { authLogin } from "../services/usuariosService";
import { toast, ToastContainer } from "react-toastify";
import { AppContext } from "../context/AppContext";
import { useNavigate } from "react-router-dom";
import type { AuthResponse } from "../types/AuthResponse";

const Login = () => {
  const navigateDashboard = useNavigate();

  //accedo a contexto estadocontext
  const { setUsuario } = useContext(AppContext);
  // Estado del formulario
  const [formData, setFormData] = useState({
    email: "",
    contraseña: "",
  });

  const handleSubmit = async () => {
    try {
      const response: AuthResponse = await authLogin(
        formData.email,
        formData.contraseña
      );
      setUsuario(response.usuario, response.token);
      toast.success(`Bienvenido ${response.usuario.nombre_apellido}`);
      navigateDashboard("/Dashboard");
    } catch (error: any) {
      console.log(error);
      toast.error("Error al iniciar sesión");
    }
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-50">
      <ToastContainer />
      <div className="w-[90%] max-w-md p-8 bg-white rounded-2xl shadow">
        {/* -----------------------------------------------------
          Encabezado 
      ----------------------------------------------------- */}
        <div
          className="
          p-6 mb-8 rounded-2xl shadow bg-gradient-to-r 
          from-[#00796b]/10 to-white border border-[#00796b]/20
          flex items-center justify-between
        "
        >
          <div className="flex items-center gap-4">
            <div className="bg-[#00796b] text-white p-3 rounded-xl shadow">
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path d="M3 7l9-4 9 4-9 4-9-4z" />
                <path d="M3 17l9 4 9-4" />
                <path d="M3 12l9 4 9-4" />
              </svg>
            </div>

            <div>
              <h1 className="text-2xl font-semibold text-[#004d40]">Login</h1>
            </div>
          </div>
        </div>

        {/* Formulario */}
        <div className="flex flex-col gap-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSubmit();
            }}
            className="flex flex-col gap-4"
          >
            {/* Email */}
            <div className="flex flex-col">
              <label className="text-gray-700 font-medium mb-1">Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                className="border p-2 rounded"
              />
            </div>

            {/* Contraseña */}
            <div className="flex flex-col">
              <label className="text-gray-700 font-medium mb-1">
                Contraseña
              </label>
              <input
                type="password"
                value={formData.contraseña}
                onChange={(e) =>
                  setFormData({ ...formData, contraseña: e.target.value })
                }
                className="border p-2 rounded"
              />
            </div>

            {/* Botón enviar */}
            <button
              type="submit"
              className="bg-[#009688] text-white p-2 rounded hover:bg-[#00796b] transition"
            >
              Enviar
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
export default Login;
