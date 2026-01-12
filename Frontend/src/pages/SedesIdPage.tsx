//Página de Salas bySedeId

import { useContext, useEffect, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import type { Sala } from "../types/Sala";
import type { Sede } from "../types/Sede";
import { getSalasBySedeId } from "../services/salasService";
import { getSedeById } from "../services/sedesService";
import { deleteSala } from "../services/salasService";
import CalendarComponent from "../components/CalendarComponent";
import type { Reserva } from "../types/Reserva";
import {
  getReservasByIdSede,
  deleteReserva,
} from "../services/reservasService";
import { toast } from "react-toastify";
import { AppContext } from "../context/AppContext";
import { isAdminOfSede } from "../utils/roleUtils";

// Modales reutilizables de CRUD
import DeleteModal from "../components/DeleteModal";
import Create_EditModalSala from "../components/Create_EditModalSala";
import Create_EditModalReserva from "../components/Create_EditModalReserva";

//WEBSOCKET: Importamos el hook para actualizaciones en tiempo real
import { useWebSocket, type WSMessage } from "../hooks/useWebSocket";

const SedesIdPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  //convertir idsede a numero
  const idSede = Number(id);

  // Estado de salas
  const [salas, setSalas] = useState<Sala[]>([]);

  // Estado para los datos de la Sede
  const [sede, setSede] = useState<Sede | null>(null);

  // Estado de carga para evitar errores mientras se cargan los datos
  const [isLoading, setIsLoading] = useState(true);

  // Estado del día seleccionado en el calendario
  const [selectedSlot, setSelectedSlot] = useState<{
    date: Date;
    dateStr: string;
  } | null>(null);

  // Reservas de la sede actual (para mostrarlas en el calendario)
  const [reservas, setReservas] = useState<Reserva[]>([]);

  // Estados para modales
  const [isCreateSalaOpen, setIsCreateSalaOpen] = useState(false);
  const [isEditSalaOpen, setIsEditSalaOpen] = useState(false);
  const [isCreateReservaOpen, setIsCreateReservaOpen] = useState(false);

  //reserva seleccionada para editar
  const [selectedReserva, setSelectedReserva] = useState<Reserva | null>(null);

  //sala seleccionada para editar/eliminar/crear reserva
  const [selectedSala, setSelectedSala] = useState<Sala | null>(null);

  // Estado para MODAL DELETE SALA
  const [isDeleteSalaOpen, setIsDeleteSalaOpen] = useState(false);

  // Estado para MODAL DELETE RESERVA
  const [isDeleteReservaOpen, setIsDeleteReservaOpen] = useState(false);

  //Cerrar modales edit/create
  const handleCloseModalsSala = () => {
    setIsCreateSalaOpen(false);
    setIsEditSalaOpen(false);
    setSelectedSala(null);
  };

  //verificar si es admin
  const { usuario: currentUser } = useContext(AppContext);
  const esAdmin = isAdminOfSede(currentUser, Number(id));

  // WEBSOCKET: Handler para mensajes en tiempo real
  // Esta función se ejecuta cada vez que llega un mensaje del servidor
  // useCallback memoriza la función para evitar reconexiones innecesarias
  const handleWSMessage = useCallback((data: WSMessage) => {
    console.log("[SedesIdPage] Mensaje WebSocket recibido:", data);

    switch (data.tipo) {
      // CASO 1: Otra persona creó una nueva reserva
      case "RESERVA_CREADA":
        if (data.reserva) {
          // Añadimos la nueva reserva al estado
          setReservas((prev) => [...prev, data.reserva!]);
          // Mostramos notificación al usuario
          toast.info("Nueva reserva añadida por otro usuario", {
            position: "bottom-right",
            autoClose: 4000,
          });
        }
        break;

      // CASO 2: Otra persona actualizó una reserva existente
      case "RESERVA_ACTUALIZADA":
        if (data.reserva) {
          // Actualizamos la reserva en el estado
          setReservas((prev) =>
            prev.map((r) =>
              r.id_reserva === data.reserva!.id_reserva ? data.reserva! : r
            )
          );
          toast.info("Una reserva ha sido modificada", {
            position: "bottom-right",
            autoClose: 4000,
          });
        }
        break;

      // CASO 3: Otra persona eliminó una reserva
      case "RESERVA_ELIMINADA":
        // Eliminamos la reserva del estado usando el id_reserva
        setReservas((prev) =>
          prev.filter((r) => r.id_reserva !== data.id_reserva)
        );
        toast.info("Una reserva ha sido cancelada", {
          position: "bottom-right",
          autoClose: 4000,
        });
        break;

      default:
        console.warn("[WebSocket] Tipo de mensaje desconocido:", data.tipo);
    }
  }, []); // Array vacío porque no depende de ninguna variable externa

  // WEBSOCKET: Conectar al WebSocket de esta sede
  // El hook maneja automáticamente:
  // - Conexión cuando el componente se monta
  // - Desconexión cuando el componente se desmonta
  // - Reconexión si cambia el idSede
  useWebSocket(idSede, handleWSMessage);

  // Cargar salas por sede
  useEffect(() => {
    if (!id) return;

    setIsLoading(true);

    Promise.all([getSalasBySedeId(Number(id)), getSedeById(Number(id))])
      .then(([salasData, sedeData]) => {
        // Usamos || [] para garantizar que siempre tengamos un array
        // Si salasData es null/undefined, se asigna array vacío en lugar de petar
        setSalas(salasData || []);
        setSede(sedeData);
      })
      .catch((error) => {
        // Si algo falla, mostramos error pero no petamos la app
        console.error("Error al cargar datos:", error);
        toast.error("Error al cargar la información de la sede");
        setSalas([]); // Asignamos array vacío para evitar errores de .map() más adelante
      })
      .finally(() => {
        setIsLoading(false); // Desactivamos el loading para mostrar la UI
      });
  }, [id]);

  // Cargar reservas de la sede actual
  // Se ejecuta cuando cambia el idSede (cuando estamos en otra sede)
  useEffect(() => {
    if (!idSede) return;

    // Llamamos al service que obtiene reservas filtradas por sede
    getReservasByIdSede(idSede)
      .then((data) => setReservas(data || [])) // Array vacío si data es null/undefined
      .catch((error) => {
        console.error("Error al cargar reservas:", error);
        setReservas([]); // Array vacío en caso de error
      });
  }, [idSede]);

  //borrar salas
  const handleDeleteSala = async () => {
    if (!selectedSala) return;
    try {
      await deleteSala(selectedSala.id_sala);
      setSalas((prev) =>
        prev.filter((u) => u.id_sala !== selectedSala.id_sala)
      );
      setIsDeleteSalaOpen(false);
      setSelectedSala(null);
      toast.success("Sala eliminada");
    } catch (error) {
      console.log(error);
      toast.error("Error al eliminar sala");
    }
  };

  // Función para borrar reservas
  const handleDeleteReserva = async () => {
    if (!selectedReserva) return;
    try {
      await deleteReserva(selectedReserva.id_reserva);
      setReservas((prev) =>
        prev.filter((r) => r.id_reserva !== selectedReserva.id_reserva)
      );
      setIsDeleteReservaOpen(false);
      setSelectedReserva(null);
      toast.success("Reserva eliminada");
    } catch (error) {
      console.error(error);
      toast.error("Error al eliminar reserva");
    }
  };

  // Convertimos las reservas a eventos compatibles con FULLCALENDAR
  // fallback para salas no encontradas
  const calendarEvents = reservas.map((reserva) => {
    // Buscar la sala correspondiente a esta reserva
    const sala = salas.find((s) => s.id_sala === reserva.id_sala);

    return {
      id: reserva.id_reserva.toString(),
      title: reserva.motivo,
      sala: sala?.nombre_sala || "Sala desconocida",
      hora_inicio: reserva.hora_inicio,
      hora_fin: reserva.hora_fin,
      start: `${reserva.fecha_reserva.split("T")[0]}T${reserva.hora_inicio}`,
      end: `${reserva.fecha_reserva.split("T")[0]}T${reserva.hora_fin}`,
    };
  });

  // Pantalla de carga mientras se obtienen los datos
  // Evita mostrar contenido vacío o errores mientras carga
  if (isLoading) {
    return (
      <div className="p-8 flex justify-center items-center min-h-screen">
        <div className="text-xl text-gray-600">Cargando...</div>
      </div>
    );
  }

  //------------------------------
  //---------RENDERIZADO----------
  //------------------------------
  return (
    <div className="p-8">
      {/* -----------------------------------------------------
    Encabezado — Igual que Dashboard + datos de la sede
   ----------------------------------------------------- */}
      <div
        className="
    p-6 mb-8 rounded-2xl shadow bg-gradient-to-r 
    from-[#00796b]/10 to-white border border-[#00796b]/20
    flex items-center justify-between
  "
      >
        {/* Datos de la sede */}
        {sede && (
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
              <h2 className="text-2xl font-semibold text-[#004d40]">
                {sede.nombre}
              </h2>
              <p className="text-gray-700 text-lg">{sede.ubicacion}</p>
            </div>
          </div>
        )}

        {/* Botones estilo Dashboard */}
        <div className="flex flex-col gap-3">
          {/* Botón volver */}
          <button
            onClick={() => navigate("/Dashboard")}
            className="px-4 py-2 rounded-lg border border-[#00796b] 
                 text-[#00796b] bg-white shadow 
                 hover:bg-gray-100 transition w-40"
          >
            ← Volver
          </button>

          {/* Botón crear sala*/}
          {esAdmin && (
            <button
              onClick={() => setIsCreateSalaOpen(true)}
              className="px-4 py-2 rounded-lg border border-[#00796b] 
                 text-[#00796b] bg-white shadow 
                 hover:bg-gray-100 transition w-40"
            >
              + Crear Sala
            </button>
          )}
        </div>
      </div>

      {/* --------------------------------------
        Título principal
       -------------------------------------- */}
      <h1 className="text-3xl font-bold text-[#00796b] mb-6">
        Gestión de Salas
      </h1>

      {/* --------------------------------------
        Tabla de salas o mensaje de estado vacío
       -------------------------------------- */}

      {/* Renderizado condicional según si hay salas o no
          Si salas.length === 0 muestra mensaje y botón para crear
          Si hay salas muestra la tabla normal */}
      {salas.length === 0 ? (
        //------------------------------------------
        // ESTADO VACÍO - Cuando no hay salas creadas
        // =----------------------------------------
        <div className="bg-white shadow rounded-xl p-8 text-center">
          {/* Icono de edificio vacío */}
          <div className="text-gray-400 mb-4">
            <svg
              className="w-16 h-16 mx-auto"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
              />
            </svg>
          </div>

          {/* Mensaje informativo */}
          <h3 className="text-xl font-semibold text-gray-700 mb-2">
            No hay salas creadas
          </h3>
          <p className="text-gray-500 mb-4">
            Comienza creando tu primera sala para esta sede
          </p>

          {/* Botón destacado para crear la primera sala */}
          {esAdmin && (
            <button
              onClick={() => setIsCreateSalaOpen(true)}
              className="px-6 py-3 rounded-lg bg-[#00796b] text-white 
                       hover:bg-[#004d40] transition"
            >
              + Crear primera sala
            </button>
          )}
        </div>
      ) : (
        // ----------------------------------
        // TABLA NORMAL - Cuando sí hay salas
        // ----------------------------------
        <div className="bg-white rounded-xl shadow-xl p-6 border border-[#00796b]/10">
          <table className="w-full table-auto">
            <thead className="bg-[#00796b] text-white">
              <tr>
                <th className="p-3 text-left w- [30%]">Nombre</th>
                <th className="p-3 text-left w- [30%]">Ubicación</th>
                <th className="p-3 text-left w- [30%]">Capacidad</th>
                <th className="p-3 text-left w- [30%]">Acciones</th>
              </tr>
            </thead>

            <tbody>
              {salas.map((sala) => (
                <tr key={sala.id_sala} className="border-b hover:bg-gray-50">
                  <td className="p-3 text-left w- [30%]">{sala.nombre_sala}</td>
                  <td className="p-3 text-left w- [30%]">{sala.ubicacion}</td>
                  <td className="p-3 text-left w- [30%]">{sala.capacidad}</td>

                  <td className="p-3 flex gap-2">
                    {/* Botón crear reserva*/}
                    <button
                      onClick={() => {
                        setSelectedSala(sala);
                        setSelectedReserva(null);
                        setIsCreateReservaOpen(true);
                      }}
                      className="px-3 py-1 rounded-lg border border-[#00796b] 
             text-[#00796b] bg-white hover:bg-gray-100 transition"
                    >
                      Crear Reserva
                    </button>
                    {/* Botón editar */}
                    {esAdmin && (
                      <button
                        onClick={() => {
                          setSelectedSala(sala);
                          setIsEditSalaOpen(true);
                        }}
                        className="px-3 py-1 rounded-lg border border-[#00796b] 
                             text-[#00796b] bg-white hover:bg-gray-100 transition"
                      >
                        Editar
                      </button>
                    )}
                    {/* Botón eliminar — abre modal DeleteSede */}
                    {esAdmin && (
                      <button
                        onClick={() => {
                          setSelectedSala(sala);
                          setIsDeleteSalaOpen(true);
                        }}
                        className="px-3 py-1 rounded-lg border border-red-500 
                             text-[#00796b] bg-white hover:bg-red-50 transition"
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
      )}

      {/* --------------------------------------
        Calendario
       --------------------------------------*/}
      <div className="mt-8">
        <CalendarComponent
          onDayClick={(slotInfo) => {
            console.log("Día seleccionado:", slotInfo);

            // VALIDACIÓN para evitar crear reservas sin salas
            // Si no hay salas creadas, muestra un aviso y no abre el modal
            if (salas.length === 0) {
              toast.warning(
                "Debes crear al menos una sala antes de hacer reservas"
              );
              return; // Salir de la función sin abrir el modal
            }

            setSelectedSlot(slotInfo); //guardamos la fecha seleccionada para usarla en el modal
            setSelectedReserva(null); //nueva reserva
            setIsCreateReservaOpen(true); //abrimos el modal de crear reserva
          }}
          events={calendarEvents} //añade los eventos al calendario
          //para editar al hacer click en reserva
          eventClick={(info) => {
            // Prevenir navegación por defecto de FullCalendar
            info.jsEvent.preventDefault();

            const reserva = reservas.find(
              (r) => r.id_reserva.toString() === info.event.id
            );
            if (reserva) {
              setSelectedReserva(reserva); // guarda la reserva seleccionada
              setSelectedSala(
                salas.find((s) => s.id_sala === reserva.id_sala) || null
              );
              setIsCreateReservaOpen(true); // abre el modal para editar
            }
          }}
        />
      </div>

      {/* --------------------------------------
        Modales CRUD
       -------------------------------------- */}

      {/* Modal eliminar sala */}
      <DeleteModal
        isOpen={isDeleteSalaOpen}
        onClose={() => setIsDeleteSalaOpen(false)}
        onDelete={handleDeleteSala}
        title="Eliminar sala"
      >
        <p>
          ¿Seguro que deseas eliminar{" "}
          <strong>{selectedSala?.nombre_sala}</strong>? Esta acción no se puede
          deshacer.
        </p>
      </DeleteModal>

      {/* Modal eliminar reserva */}
      <DeleteModal
        isOpen={isDeleteReservaOpen}
        onClose={() => setIsDeleteReservaOpen(false)}
        onDelete={handleDeleteReserva}
        title="Eliminar reserva"
      >
        <p>
          ¿Seguro que deseas eliminar la reserva{" "}
          <strong>{selectedReserva?.motivo}</strong>? Esta acción no se puede
          deshacer.
        </p>
      </DeleteModal>

      {/* Modal Editar/Crear Sala unificado */}
      <Create_EditModalSala
        isOpen={isCreateSalaOpen || isEditSalaOpen}
        onClose={handleCloseModalsSala}
        idSede={idSede}
        initialData={selectedSala}
        mode={selectedSala ? "editar" : "crear"}
        title={selectedSala ? "Editar Sala" : "Crear Sala"}
        onSaved={(sala, isEdit) => {
          if (isEdit) {
            setSalas((prev) =>
              prev.map((s) => (s.id_sala === sala.id_sala ? sala : s))
            );
          } else {
            setSalas((prev) => [...prev, sala]);
          }
          setSelectedSala(null);
        }}
      />

      {/* Modal Editar/Crear Reserva unificado */}
      <Create_EditModalReserva
        isOpen={isCreateReservaOpen}
        onClose={() => {
          setIsCreateReservaOpen(false);
          // Limpiar estados al cerrar para evitar bugs
          setSelectedReserva(null);
          setSelectedSlot(null);
        }}
        title={selectedReserva ? "Editar Reserva" : "Crear Reserva"}
        mode={selectedReserva ? "editar" : "crear"}
        initialData={selectedReserva}
        idSede={idSede}
        salas={salas}
        reservas={reservas}
        selectedDate={selectedSlot}
        //actualizar los datos
        onSaved={(reserva, isEdit) => {
          if (isEdit) {
            //si es edit recorre y en la que el id coincida con la editada la actualizas
            setReservas((prev) =>
              prev.map((r) =>
                r.id_reserva === reserva.id_reserva ? reserva : r
              )
            );
          } else {
            //si no estamos creando, así que mantén las anteriores y añade esta
            setReservas((prev) => [...prev, reserva]);
          }
          setSelectedReserva(null);
          setSelectedSlot(null);
        }}
        // NUEVO: Callback para manejar el click en eliminar desde el modal
        onDeleteClick={() => {
          setIsCreateReservaOpen(false); // Cerrar modal de edición
          setIsDeleteReservaOpen(true); // Abrir modal de confirmación
        }}
      />
    </div>
  );
};
export default SedesIdPage;
