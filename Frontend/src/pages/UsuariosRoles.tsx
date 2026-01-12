import { useLocation, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import type { Usuario } from "../types/Usuario";
import { getUsuarios } from "../services/usuariosService";
import UsuarioForm from "../components/UsuarioForm";
import { toast } from "react-toastify";
import { getSedes } from "../services/sedesService";
import {
  getRoles,
  updateRol,
  createRol,
  deleteRol,
} from "../services/rolesService";
import type { Rol } from "../types/Rol";
import type { Sede } from "../types/Sede";

const UsuariosRoles = () => {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (state?.usuario) {
      setUsuario(state.usuario);
      setLoading(false);
    } else {
      getUsuarios()
        .then(() => {
          setLoading(false);
        })
        .catch((error) => {
          console.error("Error al cargar usuario:", error);
          setLoading(false);
        });
    }
  }, [state]);

  const handleSaved = () => {
    navigate("/usuarios");
  };

  // sedes y roles por sede para este usuario
  const [sedes, setSedes] = useState<Sede[]>([]);
  const [roleOptions, setRoleOptions] = useState<string[]>([
    "administrador",
    "usuario",
    "invitado",
  ]);
  const [rolesBySede, setRolesBySede] = useState<
    Array<{ id_sede: number; id_rol?: number; nombre_rol: string }>
  >([]);

  // Cargar sedes y roles (solo cuando tenemos el usuario)
  useEffect(() => {
    if (!usuario) return;

    Promise.all([getSedes(), getRoles()])
      .then(([sedesData, rolesData]) => {
        setSedes(sedesData || []);

        // obtener opciones de nombres de rol únicos
        const names = Array.from(
          new Set(rolesData.map((r: Rol) => r.nombre_rol))
        );
        if (names.length > 0) setRoleOptions(names);

        // construir mapping por sede para el usuario actual
        const mapping = (sedesData || []).map((s: Sede) => {
          const r = (rolesData as Rol[]).find(
            (rr) =>
              rr.id_usuario === usuario.id_usuario && rr.id_sede === s.id_sede
          );
          return {
            id_sede: s.id_sede,
            id_rol: r?.id_rol,
            nombre_rol: r?.nombre_rol || "",
          };
        });
        setRolesBySede(mapping);
      })
      .catch((err) => {
        console.error("Error cargando sedes/roles:", err);
      });
  }, [usuario]);

  const handleChangeRoleForSede = async (idSede: number, newRol: string) => {
    if (!usuario) return;

    const confirmMsg = `Cambiar rol en esta sede a "${newRol}"?`;
    if (!window.confirm(confirmMsg)) return;

    const prev = rolesBySede.find((r) => r.id_sede === idSede);
    const prevRol = prev?.nombre_rol || "";
    const prevIdRol = prev?.id_rol;
    let createdIdRol: number | null = null;

    try {
      if (prevIdRol) {
        await updateRol(prevIdRol, {
          nombre_rol: newRol,
          id_usuario: usuario.id_usuario,
          id_sede: idSede,
        });
      } else {
        const created = await createRol({
          nombre_rol: newRol,
          id_usuario: usuario.id_usuario,
          id_sede: idSede,
        });
        createdIdRol = created.id_rol;
      }

      setRolesBySede((prev) =>
        prev.map((p) =>
          p.id_sede === idSede
            ? {
                ...p,
                nombre_rol: newRol,
                id_rol: p.id_rol || createdIdRol || undefined,
              }
            : p
        )
      );

      const undo = async () => {
        try {
          if (prevIdRol) {
            await updateRol(prevIdRol, {
              nombre_rol: prevRol || "",
              id_usuario: usuario.id_usuario,
              id_sede: idSede,
            });
            setRolesBySede((prev) =>
              prev.map((p) =>
                p.id_sede === idSede
                  ? { ...p, nombre_rol: prevRol || "", id_rol: prevIdRol }
                  : p
              )
            );
          } else if (createdIdRol) {
            await deleteRol(createdIdRol);
            setRolesBySede((prev) =>
              prev.map((p) =>
                p.id_sede === idSede
                  ? { ...p, nombre_rol: "", id_rol: undefined }
                  : p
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

  if (loading) {
    return (
      <div className="p-8">
        <div className="flex items-center justify-center h-64">
          <p className="text-gray-500 text-lg">Cargando...</p>
        </div>
      </div>
    );
  }

  if (!usuario) {
    return (
      <div className="p-8">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-700 font-medium">No se encontró el usuario</p>
        </div>
        <button
          onClick={() => navigate("/usuarios")}
          className="mt-4 px-4 py-2 rounded-lg border border-[#00796b] text-[#00796b] bg-white shadow hover:bg-gray-100 transition"
        >
          Volver
        </button>
      </div>
    );
  }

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
              <path d="M11 19a7 7 0 100-14 7 7 0 000 14z" />
              <path d="M21 21l-4.35-4.35" />
            </svg>
          </div>
          <div>
            <h2 className="text-3xl font-bold text-[#004d40]">
              Editar Usuario
            </h2>
            <p className="text-gray-700 text-lg">{usuario.nombre_apellido}</p>
          </div>
        </div>
        <button
          onClick={() => navigate("/usuarios")}
          className="px-4 py-2 rounded-lg border border-[#00796b] text-[#00796b] bg-white shadow hover:bg-gray-100 transition"
        >
          Volver
        </button>
      </div>

      {/* Formulario */}
      <div className="bg-white rounded-xl shadow-xl p-6 border border-[#00796b]/10">
        <UsuarioForm
          initialData={usuario}
          mode="editar"
          onSaved={handleSaved}
          labelLeft={true}
          labelColor="#00796b"
        />
      </div>
      {/* Tabla con sedes y roles del usuario */}
      <div className="mt-6 bg-white rounded-xl shadow-xl p-6 border border-[#00796b]/10">
        <h3 className="text-xl font-semibold mb-4">Roles por Sede</h3>
        <div className="overflow-x-auto">
          <table className="w-full table-auto">
            <thead className="bg-[#00796b] text-white">
              <tr>
                <th className="p-3 text-center w-[30%]">Nombre Sede</th>
                <th className="p-3 text-center w-[30%]">Rol</th>
              </tr>
            </thead>
            <tbody>
              {sedes.map((s) => {
                const mapping = rolesBySede.find(
                  (r) => r.id_sede === s.id_sede
                );
                return (
                  <tr key={s.id_sede} className="border-b hover:bg-gray-50">
                    <td className="p-3 text-center w- [30%]">{s.nombre}</td>
                    <td className="p-3 text-center w- [30%]">
                      <select
                        className="border rounded px-2 py-1"
                        value={mapping?.nombre_rol || ""}
                        onChange={(e) =>
                          handleChangeRoleForSede(s.id_sede, e.target.value)
                        }
                      >
                        <option value="">-</option>
                        {roleOptions.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default UsuariosRoles;
