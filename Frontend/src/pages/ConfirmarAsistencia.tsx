import { useState, useEffect } from "react";
import { useParams, useSearchParams, useNavigate } from "react-router-dom";
import {
  verificarToken,
  confirmarAsistencia,
  rechazarAsistencia,
} from "../services/confirmacionService";
import type { AsistenteDetalle } from "../types/Asistente";
import { toast } from "react-toastify";

const ConfirmarAsistencia = () => {
  const { token } = useParams<{ token: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const accion = searchParams.get("accion"); // "confirmar" o "rechazar"

  const [loading, setLoading] = useState(true);
  const [procesando, setProcesando] = useState(false);
  const [detalle, setDetalle] = useState<AsistenteDetalle | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exitoso, setExitoso] = useState(false);

  useEffect(() => {
    const cargarDatos = async () => {
      if (!token) {
        setError("Token inválido");
        setLoading(false);
        return;
      }

      try {
        const data = await verificarToken(token);
        setDetalle(data);

        // Si viene con acción automática (desde email) y está pendiente, procesar directamente
        if (accion && data.estado_asistencia === "Pendiente") {
          await procesarRespuesta(accion);
        } else if (data.estado_asistencia !== "Pendiente" && !accion) {
          // Solo mostrar error si NO viene desde email y ya fue procesado
          setError(
            `Ya has ${
              data.estado_asistencia === "Confirmado"
                ? "confirmado"
                : "rechazado"
            } esta invitación`
          );
        }
      } catch (err) {
        setError("Token inválido o expirado");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    cargarDatos();
  }, [token, accion]);

  const procesarRespuesta = async (tipoRespuesta: string) => {
    if (!token) return;

    setProcesando(true);
    try {
      if (tipoRespuesta === "confirmar") {
        await confirmarAsistencia(token);
        toast.success("✅ Asistencia confirmada correctamente");
        setExitoso(true);
        if (detalle) {
          setDetalle({ ...detalle, estado_asistencia: "Confirmado" });
        }
      } else {
        await rechazarAsistencia(token);
        toast.info("❌ Has rechazado la invitación");
        setExitoso(true);
        if (detalle) {
          setDetalle({ ...detalle, estado_asistencia: "Rechazado" });
        }
      }
      // Limpiar el error si existía
      setError(null);
    } catch (err) {
      toast.error("Error al procesar tu respuesta");
      console.error(err);
    } finally {
      setProcesando(false);
    }
  };

  const formatearFecha = (fecha: string) => {
    return new Date(fecha).toLocaleDateString("es-ES", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-[#009688] mx-auto"></div>
          <p className="mt-4 text-gray-600">Cargando...</p>
        </div>
      </div>
    );
  }

  if (error && !detalle) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="bg-white p-8 rounded-lg shadow-lg max-w-md w-full">
          <div className="text-center">
            <div className="text-6xl mb-4">⚠️</div>
            <h1 className="text-2xl font-bold text-gray-800 mb-4">{error}</h1>
            <p className="text-gray-600 mb-6">
              El enlace puede haber expirado o ser incorrecto.
            </p>
            <button
              onClick={() => navigate("/")}
              className="bg-[#009688] text-white px-6 py-2 rounded hover:bg-[#00796b] transition"
            >
              Ir al inicio
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!detalle) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="bg-white p-8 rounded-lg shadow-lg max-w-md w-full">
          <div className="text-center">
            <div className="text-6xl mb-4">⚠️</div>
            <h1 className="text-2xl font-bold text-gray-800 mb-4">
              Token no válido
            </h1>
            <p className="text-gray-600 mb-6">
              El enlace puede haber expirado o ser incorrecto.
            </p>
            <button
              onClick={() => navigate("/")}
              className="bg-[#009688] text-white px-6 py-2 rounded hover:bg-[#00796b] transition"
            >
              Ir al inicio
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#009688] to-[#00796b] p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full overflow-hidden">
        {/* Header */}
        <div className="bg-[#009688] text-white p-6">
          <h1 className="text-3xl font-bold text-center">
            {exitoso ? "✅ Respuesta Registrada" : "📅 Invitación a Reunión"}
          </h1>
        </div>

        {/* Content */}
        <div className="p-8">
          {exitoso ? (
            <div className="text-center">
              <div className="text-6xl mb-4">
                {detalle.estado_asistencia === "Confirmado" ? "✅" : "❌"}
              </div>
              <h2 className="text-2xl font-bold mb-2">
                {detalle.estado_asistencia === "Confirmado"
                  ? "¡Gracias por confirmar!"
                  : "Hemos registrado tu respuesta"}
              </h2>
              <p className="text-gray-600 mb-6">
                El organizador ha sido notificado de tu decisión.
              </p>
              <button
                onClick={() => navigate("/")}
                className="bg-[#009688] text-white px-6 py-3 rounded-lg hover:bg-[#00796b] transition"
              >
                Ir al sistema
              </button>
            </div>
          ) : (
            <>
              <div className="mb-6">
                <p className="text-gray-700 mb-4">
                  Hola <strong>{detalle.nombre_apellido}</strong>,
                </p>
                <p className="text-gray-700">
                  Has sido invitado a la siguiente reunión:
                </p>
              </div>

              {/* Detalles de la reunión */}
              <div className="bg-gray-50 rounded-lg p-6 mb-6 space-y-3">
                <div className="flex items-start">
                  <span className="text-2xl mr-3">📅</span>
                  <div>
                    <p className="font-semibold text-gray-700">Fecha</p>
                    <p className="text-gray-600">
                      {formatearFecha(detalle.fecha_reserva)}
                    </p>
                  </div>
                </div>

                <div className="flex items-start">
                  <span className="text-2xl mr-3">🕒</span>
                  <div>
                    <p className="font-semibold text-gray-700">Horario</p>
                    <p className="text-gray-600">
                      {detalle.hora_inicio} - {detalle.hora_fin}
                    </p>
                  </div>
                </div>

                <div className="flex items-start">
                  <span className="text-2xl mr-3">🏢</span>
                  <div>
                    <p className="font-semibold text-gray-700">Sala</p>
                    <p className="text-gray-600">{detalle.nombre_sala}</p>
                  </div>
                </div>

                <div className="flex items-start">
                  <span className="text-2xl mr-3">📝</span>
                  <div>
                    <p className="font-semibold text-gray-700">Motivo</p>
                    <p className="text-gray-600">{detalle.motivo}</p>
                  </div>
                </div>

                <div className="flex items-start">
                  <span className="text-2xl mr-3">👤</span>
                  <div>
                    <p className="font-semibold text-gray-700">Organizador</p>
                    <p className="text-gray-600">
                      {detalle.nombre_organizador}
                    </p>
                  </div>
                </div>
              </div>

              {/* Estado actual */}
              {detalle.estado_asistencia !== "Pendiente" ? (
                <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-6">
                  <p className="text-yellow-800">
                    Ya has respondido a esta invitación:{" "}
                    <strong>{detalle.estado_asistencia}</strong>
                  </p>
                </div>
              ) : (
                <>
                  {/* Pregunta */}
                  <div className="text-center mb-6">
                    <p className="text-xl font-semibold text-gray-800">
                      ¿Asistirás a esta reunión?
                    </p>
                  </div>

                  {/* Botones */}
                  <div className="flex gap-4">
                    <button
                      onClick={() => procesarRespuesta("confirmar")}
                      disabled={procesando}
                      className="flex-1 bg-green-500 hover:bg-green-600 text-white py-4 px-6 rounded-lg font-semibold text-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {procesando ? "Procesando..." : "✅ Sí, asistiré"}
                    </button>

                    <button
                      onClick={() => procesarRespuesta("rechazar")}
                      disabled={procesando}
                      className="flex-1 bg-red-500 hover:bg-red-600 text-white py-4 px-6 rounded-lg font-semibold text-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {procesando ? "Procesando..." : "❌ No asistiré"}
                    </button>
                  </div>
                </>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="bg-gray-100 p-4 text-center text-sm text-gray-600">
          Sistema de Reservas de Salas
        </div>
      </div>
    </div>
  );
};

export default ConfirmarAsistencia;
