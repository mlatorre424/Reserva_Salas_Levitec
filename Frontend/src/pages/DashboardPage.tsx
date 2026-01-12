import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { Sede } from "../types/Sede";
import { getSedes } from "../services/sedesService";
import { deleteSede } from "../services/sedesService";
import DeleteModal from "../components/DeleteModal";
import Create_EditModal from "../components/Create_EditModalSede";
import { toast } from "react-toastify";
import { AppContext } from "../context/AppContext";
import { useContext } from "react";
const Dashboard = () => {
  const navigate = useNavigate();
  const navigateUsuarios = useNavigate();
  const navigateUsuariosbySede = useNavigate();

  // Estado con la lista de sedes
  const [sedes, setSedes] = useState<Sede[]>([]);

  //estado usuario
  const { usuario } = useContext(AppContext);

  // Estados abrir/cerrar modales
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  // Sede seleccionada para editar/eliminar
  const [selectedSede, setSelectedSede] = useState<Sede | null>(null);

  //Eliminar sede
  const handleDelete = async () => {
    if (!selectedSede) return;
    try {
      await deleteSede(selectedSede.id_sede);
      setSedes((prev) =>
        prev.filter((u) => u.id_sede !== selectedSede.id_sede)
      );

      setIsDeleteOpen(false);
      setSelectedSede(null);

      toast.success("sede eliminada");
    } catch (error) {
      toast.error("errror al eliminar la sede");
      console.log(error);
    }
  };

  // Cerrar modal edit/eliminar
  const handleCloseModals = () => {
    setIsEditOpen(false);
    setIsCreateOpen(false);
    setSelectedSede(null);
  };

  // Cargar sedes al montar el componente
  useEffect(() => {
    getSedes().then((data) => setSedes(data));
  }, []);

  return (
    <div className="p-8">
      {/* -----------------------------------------------------
          Tarjeta superior
         ----------------------------------------------------- */}
      <div
        className="
        p-6 mb-8 rounded-2xl shadow bg-gradient-to-r 
        from-[#00796b]/10 to-white border border-[#00796b]/20
        flex items-center justify-between
      "
      >
        {/* Icono lado izquierdo */}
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
            <h2 className="text-3xl font-bold text-[#004d40]">
              Sedes Registradas
            </h2>
            <p className="text-gray-700 text-lg">
              Administrar todas las sedes del sistema
            </p>
          </div>
        </div>

        {/* Botón crear sede */}
        {usuario?.rolGlobal === "superAdmin" && (
          <button
            onClick={() => setIsCreateOpen(true)}
            className="px-4 py-2 rounded-lg border border-[#00796b] text-[#00796b] bg-white shadow hover:bg-gray-100 transition"
          >
            + Crear Sede
          </button>
        )}

        {/* Botón ver Usuarios — lleva a page usuarios */}
        {usuario?.rolGlobal === "superAdmin" && (
          <button
            onClick={() => navigateUsuarios("/usuarios")}
            className="px-4 py-2 rounded-lg border border-[#00796b] text-[#00796b] bg-white shadow hover:bg-gray-100 transition"
          >
            Ver todos los Usuarios
          </button>
        )}
      </div>

      {/* Título principal */}
      <h1 className="text-3xl font-bold text-[#00796b] mb-6">Panel de Sedes</h1>

      {/* -----------------------------------------------------
          Tabla de sedes
         ----------------------------------------------------- */}
      <div className="bg-white rounded-xl shadow-xl p-6 border border-[#00796b]/10">
        <table className="w-full table-auto">
          <thead className="bg-[#00796b] text-white">
            <tr>
              <th className="p-3 text-left w- [30%]">Nombre Sedes</th>
              <th className="p-3 text-left w- [30%]">Ubicación</th>
              <th className="p-3 text-left w- [30%]">Acciones</th>
            </tr>
          </thead>

          <tbody>
            {sedes.map((sede) => (
              <tr
                key={sede.id_sede}
                className="border-b hover:bg-gray-50 transition"
              >
                <td className="p-3 text-left w- [30%]">{sede.nombre}</td>
                <td className="p-3 text-left w- [30%]">{sede.ubicacion}</td>

                <td className="p-3 flex gap-2">
                  {/* Botón ver salas */}
                  <button
                    onClick={() => navigate(`/sedes/${sede.id_sede}`)}
                    className="px-3 py-1 rounded-lg border border-[#00796b] text-[#00796b] bg-white hover:bg-gray-100 transition"
                  >
                    Ver Salas
                  </button>

                  {/* Botón ver usuarios */}
                  <button
                    onClick={() =>
                      navigateUsuariosbySede(
                        `/usuariosbyIdSede/${sede.id_sede}`
                      )
                    }
                    className="px-3 py-1 rounded-lg border border-[#00796b] text-[#00796b] bg-white hover:bg-gray-100 transition"
                  >
                    Ver Usuarios Sede
                  </button>

                  {/* Botón editar */}
                  {usuario?.rolGlobal === "superAdmin" && (
                    <button
                      onClick={() => {
                        setSelectedSede(sede);
                        setIsEditOpen(true);
                      }}
                      className="px-3 py-1 rounded-lg border border-[#00796b] text-[#00796b] bg-white hover:bg-gray-100 transition"
                    >
                      Editar Sede
                    </button>
                  )}

                  {/* Botón eliminar — abre modal DeleteSede */}
                  {usuario?.rolGlobal === "superAdmin" && (
                    <button
                      onClick={() => {
                        setSelectedSede(sede);
                        setIsDeleteOpen(true);
                      }}
                      className="px-3 py-1 rounded-lg border border-red-500 text-[#00796b] bg-white hover:bg-red-50 transition"
                    >
                      Eliminar
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* -------------------------------------------------
          MODALES 
         -------------------------------------------------- */}

      {/* Modal Editar/Crear Sede unificado */}
      <Create_EditModal
        isOpen={isEditOpen || isCreateOpen}
        onClose={handleCloseModals}
        initialData={selectedSede}
        mode={selectedSede ? "editar" : "crear"}
        title={selectedSede ? "Editar Sede" : "Crear Sede"}
        onSaved={(sede, isEdit) => {
          if (isEdit) {
            setSedes((prev) =>
              prev.map((s) => (s.id_sede === sede.id_sede ? sede : s))
            );
          } else {
            setSedes((prev) => [...prev, sede]);
          }
          setSelectedSede(null);
        }}
      >
        {/* children*/}
      </Create_EditModal>
      {/* Modal Eliminar Sede */}
      <DeleteModal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onDelete={handleDelete}
        title="Eliminar Sede"
      >
        {/*esto es el children*/}
        <p className="text-gray-700">
          ¿Seguro que desea eliminar la sede{" "}
          <strong>{selectedSede?.nombre}</strong>?
        </p>
      </DeleteModal>
    </div>
  );
};

export default Dashboard;
