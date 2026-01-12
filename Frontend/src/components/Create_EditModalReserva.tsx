import { useState, useEffect, useContext } from "react";
import type { Sala } from "../types/Sala";
import type { Reserva } from "../types/Reserva";
import type { Usuario } from "../types/Usuario";
import { createReserva, updateReserva } from "../services/reservasService";
import { getUsuariosBySede } from "../services/usuariosService";
import { toast } from "react-toastify";
import type { EventClickArg } from "fullcalendar/index.js";
import { canModifyReserva } from "../utils/roleUtils";
import { AppContext } from "../context/AppContext";
import type { Asistente } from "../types/Asistente";
import { getAsistentesByReserva } from "../services/asistentesServices";

type ModalProps = {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  mode: "crear" | "editar";
  initialData?: Reserva | null; // Si hay reserva => editar
  idSede: number;
  salas: Sala[]; // Todas las salas de la sede
  reservas: Reserva[]; // Todas las reservas de la sede
  onDayClick?: (slotInfo: { date: Date; dateStr: string }) => void; //al hacer clic sobre un dia vacio captura la fecha
  selectedDate?: { date: Date; dateStr: string } | null; // Día clicado en calendario almacena la fecha
  // ? puede no estar y si esta es un objeto con 2 propiededas date es un objeto Date de JavaScript con la fecha completa (día, mes, año, hora...
  //dateStr: string → es la misma fecha pero formateada como cadena ("2025-12-09") para usar directamente en inputs tipo date
  onSaved: (reserva: Reserva, isEdit: boolean) => void;
  eventClick?: (info: EventClickArg) => void; //captura clic sobre un evento del calendario, tipo de evento
  onDeleteClick?: () => void;
};

const CreateEditModalReserva = ({
  isOpen,
  onClose,
  title,
  mode,
  initialData,
  idSede,
  salas,
  reservas,
  selectedDate,
  onSaved,
  onDeleteClick,
}: ModalProps) => {
  const { usuario } = useContext(AppContext);

  //Verificar si puede modificar esta reserva (admin de sede O creador)
  const puedeModificar = initialData
    ? canModifyReserva(usuario, idSede, initialData.id_usuario)
    : true; // Al crear, siempre puede

  // Estado centralizado del formulario
  const [formData, setFormData] = useState({
    fecha: selectedDate?.dateStr || "",
    horaInicio: initialData?.hora_inicio || "",
    horaFin: initialData?.hora_fin || "",
    motivo: initialData?.motivo || "",
    numeroAsistentes: initialData?.numero_asistentes || 1,
    salaSeleccionada: initialData?.id_sala || null,
  });

  // Estado para salas disponibles según fecha y hora seleccionadas
  const [salasDisponibles, setSalasDisponibles] = useState<Sala[]>([]);

  // Estado para usuarios de la sede (para el selector de asistentes)
  const [usuariosSede, setUsuariosSede] = useState<Usuario[]>([]);

  // Estado para asistentes seleccionados
  // Guardamos array de IDs de usuarios seleccionados como asistentes
  const [asistentesSeleccionados, setAsistentesSeleccionados] = useState<
    number[]
  >([]);

  // 5. Estado para búsqueda de asistentes
  const [searchAsistentes, setSearchAsistentes] = useState("");

  // Estado para mostrar/ocultar dropdown de asistentes
  const [showAsistentesDropdown, setShowAsistentesDropdown] = useState(false);
  // Estado para asistentes con estado de respuesta
  const [asistentesConEstado, setAsistentesConEstado] = useState<Asistente[]>(
    []
  );
  // En el useEffect que carga asistentes:
  useEffect(() => {
    if (isOpen && mode === "editar" && initialData?.id_reserva) {
      getAsistentesByReserva(initialData.id_reserva).then((asistentes) => {
        setAsistentesSeleccionados(asistentes.map((a) => a.id_usuario));
        setAsistentesConEstado(asistentes);
      });
    }
  }, [isOpen, mode, initialData]);

  // Cargar usuarios de la sede Y asistentes existentes cuando se abre el modal
  useEffect(() => {
    if (isOpen && idSede) {
      // Cargar usuarios de la sede
      getUsuariosBySede(idSede)
        .then((usuarios) => {
          setUsuariosSede(usuarios);
        })
        .catch((error) => {
          console.error("Error al cargar usuarios de la sede:", error);
          toast.error("Error al cargar la lista de usuarios");
        });

      // NUEVO: Si estamos editando, cargar asistentes existentes
      if (mode === "editar" && initialData?.id_reserva) {
        import("../services/asistentesServices")
          .then(({ getAsistentesByReserva }) =>
            getAsistentesByReserva(initialData.id_reserva)
          )
          .then((asistentes) => {
            const idsAsistentes = asistentes.map((a) => a.id_usuario);
            setAsistentesSeleccionados(idsAsistentes);
          })
          .catch((error) => {
            console.error("Error al cargar asistentes:", error);
            // No mostramos toast porque no es crítico
          });
      } else {
        // Si estamos creando, limpiar asistentes
        setAsistentesSeleccionados([]);
      }
    }
  }, [isOpen, idSede, mode, initialData]);

  // 3. Inicializar/Actualizar el formulario cuando se abre el modal
  useEffect(() => {
    if (mode === "editar" && initialData) {
      setFormData({
        fecha: initialData.fecha_reserva.split("T")[0],
        horaInicio: initialData.hora_inicio,
        horaFin: initialData.hora_fin,
        motivo: initialData.motivo,
        numeroAsistentes: initialData.numero_asistentes,
        salaSeleccionada: initialData.id_sala,
      });
      // TODO: Cargar asistentes existentes cuando se implemente en backend
      // getAsistentesByReserva(initialData.id_reserva).then(...)
    } else if (selectedDate) {
      // Si es crear y se clicó una fecha en el calendario
      setFormData({
        fecha: selectedDate?.dateStr || "",
        horaInicio: "",
        horaFin: "",
        motivo: "",
        numeroAsistentes: 1,
        salaSeleccionada: null as number | null,
      });
      setAsistentesSeleccionados([]); // Limpiar asistentes al crear nueva reserva
    }
  }, [initialData, mode, selectedDate, isOpen]);

  // 4. Filtrar salas disponibles según fecha y hora
  useEffect(() => {
    const { fecha, horaInicio, horaFin, salaSeleccionada } = formData; //extraer datos del formulario, desestructuración

    if (!fecha || !horaInicio || !horaFin) {
      //si falta cualquiera de estos campos no podemos calcular disponibilidad
      setSalasDisponibles([]); //vaciamos lista de salas disponibles
      return;
    }

    // Detectar salas ocupadas en el mismo rango horario
    const ocupadas = reservas
      .filter((r) => {
        //  Excluir la reserva actual al editar
        if (
          mode === "editar" &&
          initialData &&
          r.id_reserva === initialData.id_reserva
        ) {
          return false; // No considerar la propia reserva como "ocupada"
        }

        // Normalizar formato de fecha
        const fechaReserva = r.fecha_reserva.split("T")[0];

        return (
          fechaReserva === fecha && // filtra toda las reservas de la misma fecha
          ((horaInicio >= r.hora_inicio && horaInicio < r.hora_fin) ||
            (horaFin > r.hora_inicio && horaFin <= r.hora_fin) ||
            (horaInicio <= r.hora_inicio && horaFin >= r.hora_fin))
        );
      })
      .map((r) => r.id_sala);

    // Filtramos las salas disponibles
    setSalasDisponibles(salas.filter((s) => !ocupadas.includes(s.id_sala)));

    // Limpiar sala seleccionada si ya no está disponible
    //si el usuario tenía una sala seleccionada que ahora está ocupada la limpiamos
    if (salaSeleccionada && ocupadas.includes(salaSeleccionada)) {
      setFormData((prev) => ({ ...prev, salaSeleccionada: null }));
    }
  }, [
    //cada cambio recalcula disponibilidad
    formData.fecha,
    formData.horaInicio,
    formData.horaFin,
    reservas,
    salas,
    formData.salaSeleccionada,
    mode,
    initialData,
  ]);

  // NUEVO: Limpiar estado cuando se cierra el modal
  useEffect(() => {
    if (!isOpen) {
      // Resetear todo el formulario cuando se cierra
      setFormData({
        fecha: "",
        horaInicio: "",
        horaFin: "",
        motivo: "",
        numeroAsistentes: 1,
        salaSeleccionada: null,
      });
      setAsistentesSeleccionados([]);
      setAsistentesConEstado([]);
      setSearchAsistentes("");
      setShowAsistentesDropdown(false);
      setSalasDisponibles([]);
    }
  }, [isOpen]);

  // 5. Función enviar — crear o editar reserva
  const handleSubmit = async () => {
    // Verificar que el usuario esté logueado
    if (!usuario) {
      toast.error("Debes estar logueado para crear una reserva");
      return;
    }

    const {
      fecha,
      horaInicio,
      horaFin,
      motivo,
      numeroAsistentes,
      salaSeleccionada,
    } = formData;

    // Validar que el número de asistentes coincida con los seleccionados
    if (asistentesSeleccionados.length !== numeroAsistentes) {
      toast.error(
        `Debes seleccionar exactamente ${numeroAsistentes} asistente(s). Has seleccionado ${asistentesSeleccionados.length}`
      );
      return;
    }

    if (
      mode === "editar" &&
      initialData &&
      initialData.fecha_reserva === fecha &&
      initialData.hora_inicio === horaInicio &&
      initialData.hora_fin === horaFin &&
      initialData.motivo === motivo &&
      initialData.numero_asistentes === numeroAsistentes &&
      initialData.id_sala === salaSeleccionada
    ) {
      toast.info("No ha habido cambios");
      return;
    }

    //constantes para comprobaciones
    const now = new Date();
    const fechaReserva = new Date(`${fecha}T${horaInicio}`);
    const sala = salas.find((s) => s.id_sala === formData.salaSeleccionada);

    //comprobaciones
    if (!salaSeleccionada) {
      toast.error("Debes seleccionar una sala disponible");
      return;
    }
    if (fechaReserva < now) {
      toast.error("No puedes crear una reserva en el pasado");
      return;
    }
    if (horaFin <= horaInicio) {
      toast.error("La hora fin debe ser posterior a la hora inicio");
      return;
    }

    if (sala && formData.numeroAsistentes > sala.capacidad) {
      toast.error(
        `El número de asistentes no puede superar la capacidad de la sala (${sala.capacidad})`
      );
      return;
    }

    const payload = {
      id_sala: salaSeleccionada,
      id_usuario: usuario.id_usuario,
      fecha_reserva: fecha,
      hora_inicio: horaInicio,
      hora_fin: horaFin,
      numero_asistentes: numeroAsistentes,
      motivo,
      estado: "Pendiente",
      asistentes: asistentesSeleccionados, // NUEVO: Enviar IDs de asistentes al backend
    };

    try {
      if (mode === "editar" && initialData) {
        const updated = await updateReserva(initialData.id_reserva, payload);
        toast.success("Reserva actualizada");
        onSaved(updated, true);
      } else {
        const created = await createReserva(payload);
        toast.success("Reserva creada");
        onSaved(created, false);
      }
      onClose();
    } catch (error) {
      console.log(error);
      toast.error("Error al guardar la reserva");
    }
  };

  // Función para añadir asistente
  const handleAddAsistente = (idUsuario: number) => {
    // Limitar según numeroAsistentes
    if (asistentesSeleccionados.length >= formData.numeroAsistentes) {
      toast.warning(
        `Solo puedes seleccionar ${formData.numeroAsistentes} asistente(s)`
      );
      return;
    }

    if (!asistentesSeleccionados.includes(idUsuario)) {
      // Añadir a la lista de IDs
      setAsistentesSeleccionados([...asistentesSeleccionados, idUsuario]);
      
      // NUEVO: Añadir también a asistentesConEstado para visualización
      const usuario = usuariosSede.find((u) => u.id_usuario === idUsuario);
      if (usuario) {
        setAsistentesConEstado([
          ...asistentesConEstado,
          {
            id_usuario: usuario.id_usuario,
            nombre_apellido: usuario.nombre_apellido,
            email: usuario.email,
            estado_asistencia: "Pendiente",
            id_reserva: 0,
            id_asistente: 0,
          },
        ]);
      }
    }
    setSearchAsistentes("");
    setShowAsistentesDropdown(false);
  };

  // Función para quitar asistente
  const handleRemoveAsistente = (idUsuario: number) => {
    setAsistentesSeleccionados(
      asistentesSeleccionados.filter((id) => id !== idUsuario)
    );
    // NUEVO: También eliminar de asistentesConEstado para que desaparezca visualmente
    setAsistentesConEstado(
      asistentesConEstado.filter((a) => a.id_usuario !== idUsuario)
    );
  };

  // Filtrar usuarios según búsqueda
  const usuariosFiltrados = usuariosSede.filter((u) =>
    u.nombre_apellido.toLowerCase().includes(searchAsistentes.toLowerCase())
  );

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex justify-center items-center z-40 animate-fadeIn">
        <div className="bg-white rounded-xl shadow-xl w-[90%] max-w-md p-6 animate-scaleIn z-50 flex flex-col gap-4 max-h-[90vh] overflow-y-auto">
          <h2 className="text-xl font-bold text-[#0D5C4A] mb-4 uppercase tracking-wide">
            {title}
          </h2>

          {/* Mostrar advertencia si no tiene permisos para modificar */}
          {mode === "editar" && !puedeModificar && (
            <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded">
              No tienes permisos para modificar esta reserva. Solo el creador o
              un administrador de la sede pueden hacerlo.
            </div>
          )}

          <div className="flex flex-col gap-4">
            {/* Fecha */}
            <div>
              <label className="text-gray-700 font-medium mb-1 block">
                Fecha
              </label>
              <input
                type="date"
                value={formData.fecha}
                onChange={(e) =>
                  setFormData({ ...formData, fecha: e.target.value })
                }
                className="border p-2 rounded w-full"
                disabled={mode === "editar" && !puedeModificar}
              />
            </div>

            {/* Hora inicio */}
            <div>
              <label className="text-gray-700 font-medium mb-1 block">
                Hora inicio
              </label>
              <input
                type="time"
                value={formData.horaInicio}
                onChange={(e) =>
                  setFormData({ ...formData, horaInicio: e.target.value })
                }
                className="border p-2 rounded w-full"
                disabled={mode === "editar" && !puedeModificar}
              />
            </div>

            {/* Hora fin */}
            <div>
              <label className="text-gray-700 font-medium mb-1 block">
                Hora fin
              </label>
              <input
                type="time"
                value={formData.horaFin}
                onChange={(e) =>
                  setFormData({ ...formData, horaFin: e.target.value })
                }
                className="border p-2 rounded w-full"
                disabled={mode === "editar" && !puedeModificar}
              />
            </div>

            {/* Motivo */}
            <div>
              <label className="text-gray-700 font-medium mb-1 block">
                Motivo
              </label>
              <input
                type="text"
                value={formData.motivo}
                onChange={(e) =>
                  setFormData({ ...formData, motivo: e.target.value })
                }
                className="border p-2 rounded w-full"
                disabled={mode === "editar" && !puedeModificar}
              />
            </div>

            {/* Número de asistentes */}
            <div>
              <label className="text-gray-700 font-medium mb-1 block">
                Número de asistentes
              </label>
              <input
                type="number"
                min={1}
                max={
                  formData.salaSeleccionada
                    ? salas.find((s) => s.id_sala === formData.salaSeleccionada)
                        ?.capacidad
                    : undefined
                }
                value={formData.numeroAsistentes}
                onChange={(e) => {
                  const nuevoNumero = Number(e.target.value);
                  setFormData({
                    ...formData,
                    numeroAsistentes: nuevoNumero,
                  });
                  // Si reducen el número, limpiar asistentes que excedan
                  if (asistentesSeleccionados.length > nuevoNumero) {
                    const nuevosIds = asistentesSeleccionados.slice(0, nuevoNumero);
                    setAsistentesSeleccionados(nuevosIds);
                    // NUEVO: También actualizar asistentesConEstado
                    setAsistentesConEstado(
                      asistentesConEstado.filter((a) => nuevosIds.includes(a.id_usuario))
                    );
                  }
                }}
                className="border p-2 rounded w-full"
                disabled={mode === "editar" && !puedeModificar}
              />
            </div>

            {/*Selector de asistentes */}
            <div>
              <label className="text-gray-700 font-medium mb-1 block">
                Seleccionar asistentes ({asistentesSeleccionados.length}/
                {formData.numeroAsistentes})
              </label>

              {/* Campo de búsqueda */}
              <div className="relative">
                <input
                  type="text"
                  placeholder="Buscar usuario..."
                  value={searchAsistentes}
                  onChange={(e) => {
                    setSearchAsistentes(e.target.value);
                    setShowAsistentesDropdown(true);
                  }}
                  onFocus={() => setShowAsistentesDropdown(true)}
                  className="border p-2 rounded w-full"
                  disabled={mode === "editar" && !puedeModificar}
                />

                {/* Dropdown de usuarios */}
                {showAsistentesDropdown &&
                  searchAsistentes &&
                  !(!puedeModificar && mode === "editar") && (
                    <div className="absolute top-full left-0 right-0 bg-white border border-gray-300 rounded mt-1 max-h-40 overflow-y-auto z-10 shadow-lg">
                      {usuariosFiltrados.length > 0 ? (
                        usuariosFiltrados
                          .filter(
                            (u) =>
                              !asistentesSeleccionados.includes(u.id_usuario)
                          )
                          .map((u) => (
                            <div
                              key={u.id_usuario}
                              onClick={() => handleAddAsistente(u.id_usuario)}
                              className="p-2 hover:bg-gray-100 cursor-pointer"
                            >
                              {u.nombre_apellido} ({u.email})
                            </div>
                          ))
                      ) : (
                        <div className="p-2 text-gray-500">
                          No se encontraron usuarios
                        </div>
                      )}
                    </div>
                  )}
              </div>

              {/* Lista de asistentes seleccionados */}
              <div className="mt-2">
                {mode === "editar" ? (
                  // MODO EDITAR: Mostrar con estados de confirmación
                  <>
                    <p className="text-sm font-medium text-gray-700 mb-2">
                      Asistentes (
                      {
                        asistentesConEstado.filter(
                          (a) => a.estado_asistencia === "Confirmado"
                        ).length
                      }
                      /{asistentesSeleccionados.length} confirmados)
                    </p>
                    <div className="space-y-2">
                      {asistentesConEstado.map((asistente) => {
                        const estadoColors = {
                          Pendiente:
                            "bg-yellow-100 text-yellow-800 border-yellow-300",
                          Confirmado:
                            "bg-green-100 text-green-800 border-green-300",
                          Rechazado: "bg-red-100 text-red-800 border-red-300",
                        };

                        const estadoIconos = {
                          Pendiente: "🟡",
                          Confirmado: "🟢",
                          Rechazado: "🔴",
                        };

                        return (
                          <div
                            key={asistente.id_usuario}
                            className="flex items-center justify-between p-2 bg-white border rounded"
                          >
                            <div className="flex items-center gap-2">
                              <span className="text-lg">
                                {estadoIconos[asistente.estado_asistencia]}
                              </span>
                              <span className="font-medium">
                                {asistente.nombre_apellido}
                              </span>
                              <span
                                className={`text-xs px-2 py-1 rounded border ${
                                  estadoColors[asistente.estado_asistencia]
                                }`}
                              >
                                {asistente.estado_asistencia}
                              </span>
                            </div>
                            {puedeModificar && (
                              <button
                                onClick={() =>
                                  handleRemoveAsistente(asistente.id_usuario)
                                }
                                className="text-red-500 hover:text-red-700 font-bold text-xl"
                              >
                                ×
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  // MODO CREAR: Mostrar lista simple sin estados
                  <>
                    <p className="text-sm font-medium text-gray-700 mb-2">
                      Asistentes seleccionados:
                    </p>
                    {asistentesConEstado.length === 0 ? (
                      <div className="text-sm text-gray-500 italic p-3 bg-gray-50 rounded border border-dashed">
                        Aún no has seleccionado ningún asistente
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {asistentesConEstado.map((asistente) => (
                          <div
                            key={asistente.id_usuario}
                            className="flex items-center justify-between p-2 bg-blue-50 border border-blue-200 rounded"
                          >
                            <div className="flex items-center gap-2">
                              <span className="text-lg">👤</span>
                              <span className="font-medium text-gray-800">
                                {asistente.nombre_apellido}
                              </span>
                              <span className="text-xs text-gray-600">
                                ({asistente.email})
                              </span>
                            </div>
                            <button
                              onClick={() =>
                                handleRemoveAsistente(asistente.id_usuario)
                              }
                              className="text-red-500 hover:text-red-700 font-bold text-xl"
                              title="Quitar asistente"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
            {/* Sala */}
            <div>
              <label className="text-gray-700 font-medium mb-1 block">
                Sala
              </label>
              <select
                value={formData.salaSeleccionada || ""}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    salaSeleccionada: Number(e.target.value),
                  })
                }
                className="border p-2 rounded w-full"
                disabled={mode === "editar" && !puedeModificar}
              >
                <option value="" disabled>
                  Selecciona una sala
                </option>
                {salasDisponibles.map((s) => (
                  <option key={s.id_sala} value={s.id_sala}>
                    {s.nombre_sala} ({s.capacidad} pers.)
                  </option>
                ))}
              </select>
            </div>

            {/* Botón enviar */}
            {puedeModificar && (
              <button
                onClick={handleSubmit}
                type="button"
                className="bg-[#009688] text-white p-2 rounded hover:bg-[#00796b] transition"
              >
                {mode === "editar" ? "Guardar cambios" : "Crear reserva"}
              </button>
            )}
          </div>

          {/* Botón eliminar reserva - Solo en modo editar y con permisos */}
          {mode === "editar" && puedeModificar && onDeleteClick && (
            <button
              onClick={onDeleteClick}
              type="button"
              className="w-full py-2 bg-red-500 hover:bg-red-600 text-white font-semibold rounded-md transition"
            >
              Eliminar Reserva
            </button>
          )}

          {/* Botón cerrar */}
          <button
            onClick={onClose}
            type="button"
            className="mt-4 w-full py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 font-semibold rounded-md transition"
          >
            Cerrar
          </button>
        </div>
      </div>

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

export default CreateEditModalReserva;
