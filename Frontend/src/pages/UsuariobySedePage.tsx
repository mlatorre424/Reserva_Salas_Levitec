import { getUsuariosBySede } from "../services/usuariosService";
import { useContext, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import type { Usuario } from "../types/Usuario";
import type { Sede } from "../types/Sede";
import { toast } from "react-toastify";
import { deleteUsuario } from "../services/usuariosService";
import DeleteModal from "../components/DeleteModal";
import Create_EditModalUsuario from "../components/Create_EditModalUsuario";
import {
  getRoles,
  updateRol,
  createRol,
  deleteRol,
} from "../services/rolesService";
import { getSedeById } from "../services/sedesService";
import { AppContext } from "../context/AppContext";
import { isAdminOfSede } from "../utils/roleUtils";

const UsuariosbySedePage = () => {
  const navigateVolver = useNavigate();
  const { id } = useParams();
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  // Estado de carga para evitar errores mientras se cargan los datos
  const [isLoading, setIsLoading] = useState(true);
  //estado sede
  const [sede, setSede] = useState<Sede | null>(null);

  //estado modales
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isEditUsuarioOpen, setIsEditUsuarioOpen] = useState(false);
  const [isCreateUsuarioOpen, setIsCreateUsuarioOpen] = useState(false);

  //cerrar modal crear/editar usuario
  const handleCloseModalUsuario = () => {
    setIsEditUsuarioOpen(false);
    setIsCreateUsuarioOpen(false);
    setSelectedUsuario(null);
  };

  //estado usuario selecccionada para eliminar/editar
  const [selectedUsuario, setSelectedUsuario] = useState<Usuario | null>(null);
  const [roleOptions, setRoleOptions] = useState<string[]>([
    "administrador",
    "usuario",
    "invitado",
  ]);

  //verificar si es admin
  const { usuario: currentUser } = useContext(AppContext);
  const esAdmin = isAdminOfSede(currentUser, Number(id));

  //funcion de eliminar usuario
  const handleDelete = async () => {
    if (!selectedUsuario) return;
    try {
      await deleteUsuario(selectedUsuario.id_usuario); //llama al service deleteUsuario y este al backend con axios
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

  // Cargar usuarios por sede
  //-------------------------

  useEffect(() => {
    if (!id) return;

    setIsLoading(true);
    console.log(id);
    Promise.all([getUsuariosBySede(Number(id)), getSedeById(Number(id))])
      .then(([usuariosData, sedeData]) => {
        console.log("Usuarios recibidos del backend:", usuariosData);
        setUsuarios(usuariosData || []);
        setSede(sedeData || null);
      })
      .catch((error) => {
        console.error("Error al cargar usuarios:", error);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [id]);

  // Cargar opciones de roles (únicas)
  useEffect(() => {
    getRoles()
      .then((roles) => {
        const names = Array.from(new Set(roles.map((r) => r.nombre_rol)));
        if (names.length > 0) setRoleOptions(names);
      })
      .catch(() => {
        // si falla, mantenemos las opciones por defecto
      });
  }, []);

  const handleChangeRole = async (usuario: Usuario, newRol: string) => {
    if (!id) return;
    const idSede = Number(id);

    // Confirmación previa
    const confirmMsg = `Cambiar rol de ${usuario.nombre_apellido} a "${newRol}"?`;
    if (!window.confirm(confirmMsg)) return; //si usuario cancela, salir
    // Guardamos los datos previos para poder deshacer cambio
    const prevRol = (usuario as any).rol || null;
    const prevIdRol = (usuario as any).id_rol || null;
    let createdIdRol: number | null = null;

    try {
      if ((usuario as any).id_rol) {
        // actualizar rol existente
        await updateRol((usuario as any).id_rol, {
          nombre_rol: newRol,
          id_usuario: usuario.id_usuario,
          id_sede: idSede,
        });
      } else {
        // crear nuevo rol para este usuario/sede
        const created = await createRol({
          nombre_rol: newRol,
          id_usuario: usuario.id_usuario,
          id_sede: idSede,
        });
        createdIdRol = created.id_rol;
        (usuario as any).id_rol = createdIdRol;
      }

      // actualizar UI
      setUsuarios((prev) =>
        prev.map((u) =>
          u.id_usuario === usuario.id_usuario
            ? { ...u, rol: newRol, id_rol: (usuario as any).id_rol }
            : u
        )
      );

      // Mostrar toast con opción de deshacer
      const undo = async () => {
        try {
          if (prevIdRol) {
            // revertir a rol anterior
            await updateRol(prevIdRol, {
              nombre_rol: prevRol || "",
              id_usuario: usuario.id_usuario,
              id_sede: idSede,
            });
            setUsuarios((prev) =>
              prev.map((u) =>
                u.id_usuario === usuario.id_usuario
                  ? { ...u, rol: prevRol || "", id_rol: prevIdRol }
                  : u
              )
            );
          } else if (createdIdRol) {
            // eliminar rol recién creado
            await deleteRol(createdIdRol);
            setUsuarios((prev) =>
              prev.map((u) =>
                u.id_usuario === usuario.id_usuario
                  ? { ...u, rol: "", id_rol: undefined }
                  : u
              )
            );
          }
          toast.dismiss();
          toast.success("Cambio deshecho");
        } catch (err) {
          console.error(err);
          toast.error("No se pudo deshacer");
        }
      };

      toast.success(
        <div>
          Rol actualizado
          <button
            onClick={undo}
            className="ml-3 underline text-sm"
            style={{
              background: "none",
              border: "none",
              color: "#036635",
              cursor: "pointer",
            }}
          >
            Deshacer
          </button>
        </div>,
        { autoClose: 6000 }
      );
    } catch (error) {
      console.error(error);
      toast.error("Error al actualizar el rol");
    }
  };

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
              Usuarios de la Sede {sede?.nombre || ""}
            </h2>
            <p className="text-gray-700 text-lg">
              Administrar todos los usuarios de la sede
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-3">
          {/* Botón volver */}
          <button
            onClick={() => navigateVolver("/Dashboard")}
            className="px-4 py-2 rounded-lg border border-[#00796b] 
                 text-[#00796b] bg-white shadow 
                 hover:bg-gray-100 transition w-40"
          >
            ← Volver
          </button>

          {/* Botón crear Usuario*/}
          {esAdmin && (
            <button
              onClick={() => setIsCreateUsuarioOpen(true)}
              className="px-4 py-2 rounded-lg border border-[#00796b] 
                 text-[#00796b] bg-white shadow 
                 hover:bg-gray-100 transition w-40"
            >
              + Crear Usuario
            </button>
          )}
        </div>
      </div>
      {/* --------------------------------------
  Tabla de usuarios
-------------------------------------- */}

      {isLoading ? (
        <div className="text-center text-gray-600">Cargando...</div>
      ) : usuarios.length === 0 ? (
        <div className="bg-white shadow rounded-xl p-8 text-center">
          <h3 className="text-xl font-semibold text-gray-700 mb-2">
            No hay usuarios en esta sede
          </h3>
          <p className="text-gray-500">
            Esta sede aún no tiene usuarios asignados
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-xl p-6 border border-[#00796b]/10">
          <table className="w-full table-auto">
            <thead className="bg-[#00796b] text-white">
              <tr>
                <th className="p-3 text-left w- [30%]">Nombre</th>
                <th className="p-3 text-left w- [30%]">Email</th>
                <th className="p-3 text-left w- [30%]">Departamento</th>
                <th className="p-3 text-left w- [30%]">Rol</th>
                {esAdmin && (
                  <th className="p-3 text-left w- [30%]">Acciones</th>
                )}
              </tr>
            </thead>

            <tbody>
              {usuarios.map((usuario) => (
                <tr
                  key={usuario.id_usuario}
                  className="border-b hover:bg-gray-50"
                >
                  <td className="p-3 text-left w- [30%]">
                    {usuario.nombre_apellido}
                  </td>
                  <td className="p-3 text-left w- [30%]">{usuario.email}</td>
                  <td className="p-3 text-left w- [30%]">
                    {usuario.departamento}
                  </td>
                  {/*Selected Rol*/}
                  <td className="p-3 text-left w-[30%]">
                    {esAdmin ? (
                      <select
                        className="border rounded px-2 py-1"
                        value={usuario.rol || ""}
                        onChange={(e) =>
                          handleChangeRole(usuario, e.target.value)
                        }
                      >
                        <option value="">-</option>
                        {roleOptions.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span>{usuario.rol || "-"}</span>
                    )}
                  </td>
                  {esAdmin && (
                    <td className="p-3 flex gap-2">
                      <button
                        onClick={() => {
                          setIsEditUsuarioOpen(true);
                          setSelectedUsuario(usuario);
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
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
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
        idSede={Number(id)}
      >
        <span className="px-3 py-1 text-xs font-medium rounded-full bg-[#009688]/10 text-[#00796b]">
          El rol del usuario se asignará a esta sede
        </span>
      </Create_EditModalUsuario>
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

export default UsuariosbySedePage;
