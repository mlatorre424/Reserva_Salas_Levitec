import { AppContext } from "../context/AppContext";
import { useContext } from "react";
import { useNavigate } from "react-router-dom";
import { ToastContainer } from "react-toastify";

const HeaderComponent = () => {
  const { usuario, setUsuario } = useContext(AppContext);
  const navigate = useNavigate();

  const handleLogout = () => {
    setUsuario(null);
    navigate("/");
  };

  return (
    <header className="w-full bg-transparent shadow-none">
      <ToastContainer />
      <div className="max-w-6xl mx-auto px-4 py-4 flex justify-end items-center gap-4">
        {/* Saludo solo si hay usuario */}
        {usuario && (
          <span className="text-[#009688] font-medium">
            Hola, {usuario.nombre_apellido}
          </span>
        )}

        <nav className="flex items-center gap-4">
          {/* Botón logout */}
          <button
            onClick={handleLogout}
            className="bg-[#009688] text-white p-2 rounded hover:bg-[#00796b] transition"
          >
            Logout
          </button>
        </nav>
      </div>
    </header>
  );
};

export default HeaderComponent;
