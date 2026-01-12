import { useState, useEffect } from "react";
import { getUsuarios } from "../services/usuariosService";
import type { Usuario } from "../types/Usuario";
import { useNavigate } from "react-router-dom";
import DeleteModal from "../components/DeleteModal";
import { toast } from "react-toastify";
import { deleteUsuario } from "../services/usuariosService";
import Create_EditModalUsuario from "../components/Create_EditModalUsuario";
import { useMemo } from "react";

const UsuariosPage = () => {
  const navigateDashboard = useNavigate();
  const navigateUsuariosRoles = useNavigate();
  //estado con el array de usuarios
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  //estado paginación
  const [currentPage, setCurrentPage] = useState(1);
  const usersPerPage = 5;
  const totalPages = Math.ceil(usuarios.length / usersPerPage);
  //estado modales
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isEditUsuarioOpen, setIsEditUsuarioOpen] = useState(false);
  const [isCreateUsuarioOpen, setIsCreateUsuarioOpen] = useState(false);

  //cerrar modal crear/editar usua
  const handleCloseModalUsuario = () => {
    setIsEditUsuarioOpen(false);
    setIsCreateUsuarioOpen(false);
    setSelectedUsuario(null);
  };

  //estado usuario selecccionada para eliminar/editar
  const [selectedUsuario, setSelectedUsuario] = useState<Usuario | null>(null);

  //pruebas para commit

  //funcion de eliminar usuario
  const handleDelete = async () => {
    if (!selectedUsuario) return;
    try {
      await deleteUsuario(selectedUsuario.id_usuario);
      setUsuarios((prev) =>
        prev.filter((u) => u.id_usuario !== selectedUsuario.id_usuario)
      );
      setIsDeleteOpen(false);
      setSelectedUsuario(null);
      toast.success("usuario eliminado ");
    } catch (error) {
      toast.error("error al eliminar el usuario");
      console.log(error);
    }
  };

  //useEffect para cargar usuarios
  useEffect(() => {
    getUsuarios().then((data) => setUsuarios(data));
  }, []);

  //usememo para paginación
  const paginatedUsers = useMemo(() => {
    const startIndex = (currentPage - 1) * usersPerPage;
    const endIndex = startIndex + usersPerPage;
    return usuarios.slice(startIndex, endIndex);
  }, [usuarios, currentPage]);

  //----------------------------------
  //----Renderizado-------------------
  //-----------------------------------
  return (
    <div className="p-8">
      {/*----------------------------------
  Tarjeta superior
 -------------------------------------*/}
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
              Usuario Registrados
            </h2>
            <p className="text-gray-700 text-lg">
              Administrar todos los usuarios
            </p>
          </div>
        </div>

        {/* Botón crear usuario*/}
        <button
          onClick={() => setIsCreateUsuarioOpen(true)}
          className="px-4 py-2 rounded-lg border border-[#00796b] 
                 text-[#00796b] bg-white shadow 
                 hover:bg-gray-100 transition w-40"
        >
          + Crear Usuario
        </button>
        {/* Botón volver - lleva a page /Dashboard */}
        <button
          onClick={() => navigateDashboard("/dashboard")}
          className="px-4 py-2 rounded-lg border border-[#00796b] text-[#00796b] bg-white shadow hover:bg-gray-100 transition"
        >
          Volver
        </button>
      </div>
      {/*Título principal*/}
      <h1 className="text-3xl font-bold text-[#00796b] mb-6">
        {" "}
        Panel de Usuario
      </h1>
      {/*-----------------------
-----Tabla de usuarios----
 -----------------------*/}
      <div className="bg-white rounded-xl shadow-xl p-6 border border-[#00796b]/10">
        <table className="w-full table-auto">
          <thead className="bg-[#00796b] text-white">
            <tr>
              <th className="p-3 text-left w- [30%]"> Nombre y Apellido </th>
              <th className="p-3 text-left w- [30%]">Email</th>
              <th className="p-3 text-left w- [30%]">Departamento</th>
              <th className="p-3 text-left w- [30%]">Acciones</th>
            </tr>
          </thead>

          <tbody>
            {paginatedUsers.map((usuario) => (
              <tr
                key={usuario.id_usuario}
                className="border-b hover:bg-gray-50 transition"
              >
                <td className="p-3 text-left w- [30%]">
                  {usuario.nombre_apellido}
                </td>
                <td className="p-3 text-left w- [30%]">{usuario.email}</td>
                <td className="p-3 text-left w- [30%]">
                  {usuario.departamento}
                </td>
                <td className="p-3 flex gap-2">
                  <button
                    onClick={() => {
                      navigateUsuariosRoles(
                        `/usuariosroles/${usuario.id_usuario}`,
                        { state: { usuario } }
                      );
                    }}
                    className="px-3 py-1 rounded-lg border border-[#00796b] 
                             text-[#00796b] bg-white hover:bg-gray-100 transition"
                  >
                    editar
                  </button>
                  {/*Botón Eliminar usuarios*/}
                  <button
                    onClick={() => {
                      setIsDeleteOpen(true);
                      setSelectedUsuario(usuario);
                    }}
                    className="px-3 py-1 rounded-lg border border-red-500 text-[#00796b] bg-white hover:bg-red-50 transition"
                  >
                    Eliminar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {/* Paginación */}
        <div className="flex justify-center gap-2 mt-4 w-full flex-wrap">
          <button
            onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
            disabled={currentPage === 1}
            className="px-3 py-1 border rounded hover:bg-gray-100 transition disabled:opacity-50"
          >
            ← Anterior
          </button>

          {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
            <button
              key={page}
              onClick={() => setCurrentPage(page)}
              className={`px-3 py-1 border rounded transition hover:bg-gray-100 ${
                page === currentPage
                  ? "bg-[#00796b] text-white cursor-default"
                  : "bg-white text-[#00796b]"
              }`}
            >
              {page}
            </button>
          ))}

          <button
            onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
            disabled={currentPage === totalPages}
            className="px-3 py-1 border rounded hover:bg-gray-100 transition disabled:opacity-50"
          >
            Siguiente →
          </button>
        </div>
      </div>
      {/* ----------------------------- */}
      {/*       MODAL CREAR/EDITAR USUARIO  */}
      {/*------------------------------*/}
      <Create_EditModalUsuario
        isOpen={isEditUsuarioOpen || isCreateUsuarioOpen}
        onClose={handleCloseModalUsuario}
        initialData={selectedUsuario || undefined}
        mode={selectedUsuario ? "editar" : "crear"}
        title={selectedUsuario ? "Editar usuario" : "Crear usuario"}
        onSaved={(usuario, isEdit) => {
          if (isEdit) {
            setUsuarios((prev) =>
              prev.map((u) =>
                u.id_usuario === usuario.id_usuario ? usuario : u
              )
            );
          } else {
            setUsuarios((prev) => [...prev, usuario]);
          }
        }}
      />
      {/* ----------------------------- */}
      {/*       MODAL ELIMINAR  */}
      {/*------------------------------*/}
      <DeleteModal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onDelete={handleDelete}
        title="Eliminar usuario"
      >
        {/*esto es el children*/}
        <p className="text-gray-700">
          ¿Seguro que deseas eliminar al usuario{" "}
          <strong>{selectedUsuario?.nombre_apellido}</strong>? Esta acción no se
          puede deshacer.
        </p>
      </DeleteModal>
    </div>
  );
};
export default UsuariosPage;
