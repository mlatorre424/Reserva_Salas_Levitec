// ============================================================================
// HOOK useWebSocket - Conexión WebSocket para actualizaciones en tiempo real
// ============================================================================
//
// ¿QUÉ HACE ESTE HOOK?
// Establece una conexión WebSocket con el backend y ejecuta un callback
// cuando llega un mensaje (nueva reserva, reserva actualizada, etc.)
//
// ¿CÓMO FUNCIONA?
// 1. Cuando el componente se monta, crea una conexión WebSocket
// 2. Escucha mensajes del servidor
// 3. Cuando llega un mensaje, ejecuta el callback onMessage
// 4. Cuando el componente se desmonta, cierra la conexión
//
// USO:
// useWebSocket(idSede, (data) => {
//   if (data.tipo === 'RESERVA_CREADA') {
//     // Añadir reserva al estado
//   }
// });
//
// ============================================================================

import { useEffect, useRef, useCallback } from "react";

// ============================================================================
// TIPOS
// ============================================================================

// Importamos el tipo Reserva para tipar correctamente los datos
import type { Reserva } from "../types/Reserva";

// Tipos de mensajes que puede enviar el servidor
// Estos deben coincidir con los tipos definidos en el backend (reserva.go)
export type WSMessageType =
  | "RESERVA_CREADA"
  | "RESERVA_ACTUALIZADA"
  | "RESERVA_ELIMINADA";

// Estructura del mensaje WebSocket que recibimos del servidor
export interface WSMessage {
  tipo: WSMessageType;
  reserva: Reserva | null; // Datos de la reserva (null en eliminaciones)
  id_reserva: number; // ID de la reserva afectada
}

// ============================================================================
// CONFIGURACIÓN
// ============================================================================

// URL base del WebSocket (cambiar en producción)
// En desarrollo: ws://localhost:3000
// En producción: wss://tu-dominio.com (con SSL)
const WS_BASE_URL = "ws://localhost:3000";

// ============================================================================
// HOOK useWebSocket
// ============================================================================
//
// Parámetros:
// - idSede: ID de la sede a la que conectarse (null si no hay sede)
// - onMessage: Función que se ejecuta cuando llega un mensaje
//
// El hook maneja:
// - Conexión automática cuando hay idSede
// - Reconexión si se pierde la conexión (opcional, puedes añadirlo)
// - Limpieza al desmontar el componente
//
export function useWebSocket(
  idSede: number | null,
  onMessage: (data: WSMessage) => void
) {
  // useRef mantiene la referencia al WebSocket entre renders
  // sin causar re-renders cuando cambia
  const wsRef = useRef<WebSocket | null>(null);

  // useCallback memoriza la función para evitar reconexiones innecesarias
  // cuando el componente se re-renderiza
  const stableOnMessage = useCallback(onMessage, [onMessage]);

  useEffect(() => {
    // Si no hay idSede, no conectamos
    if (!idSede) {
      console.log("[WebSocket] No hay idSede, no se conecta");
      return;
    }

    // Construir URL del WebSocket
    // Ejemplo: ws://localhost:3000/ws/sede/1
    const wsUrl = `${WS_BASE_URL}/ws/sede/${idSede}`;
    console.log(`[WebSocket] Conectando a ${wsUrl}...`);

    // Crear conexión WebSocket
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    // -------------------------------------------------------------------------
    // EVENTO: Conexión establecida
    // -------------------------------------------------------------------------
    ws.onopen = () => {
      console.log(`[WebSocket] Conectado a sede ${idSede}`);
    };

    // -------------------------------------------------------------------------
    // EVENTO: Mensaje recibido del servidor
    // -------------------------------------------------------------------------
    ws.onmessage = (event) => {
      try {
        // Parsear el JSON recibido
        const data: WSMessage = JSON.parse(event.data);
        console.log("[WebSocket] Mensaje recibido:", data);

        // Ejecutar el callback del componente padre
        stableOnMessage(data);
      } catch (error) {
        console.error("[WebSocket] Error parseando mensaje:", error);
      }
    };

    // -------------------------------------------------------------------------
    // EVENTO: Error en la conexión
    // -------------------------------------------------------------------------
    ws.onerror = (error) => {
      console.error("[WebSocket] Error:", error);
    };

    // -------------------------------------------------------------------------
    // EVENTO: Conexión cerrada
    // -------------------------------------------------------------------------
    ws.onclose = (event) => {
      console.log(
        `[WebSocket] Desconectado. Código: ${event.code}, Razón: ${event.reason}`
      );

      // Aquí podrías implementar reconexión automática si lo deseas:
      // setTimeout(() => { /* reconectar */ }, 3000);
    };

    // -------------------------------------------------------------------------
    // CLEANUP: Se ejecuta cuando el componente se desmonta o cambia idSede
    // -------------------------------------------------------------------------
    return () => {
      console.log("[WebSocket] Cerrando conexión...");
      ws.close();
      wsRef.current = null;
    };
  }, [idSede, stableOnMessage]); // Se re-ejecuta si cambia idSede o el callback

  // Devolvemos la referencia por si el componente necesita acceso directo
  // (por ejemplo, para enviar mensajes al servidor)
  return wsRef.current;
}
