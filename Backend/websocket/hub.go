// HUB DE WEBSOCKETS - Gestiona todas las conexiones activas

//
// Es como una "central telefónica" que mantiene registro de todas las conexiones
// WebSocket activas. Cuando alguien hace una reserva, el Hub se encarga de
// notificar a todos los usuarios conectados a esa sede.
//
// ESTRUCTURA:
// - Connections: Mapa que agrupa conexiones por sede
//   Ejemplo: { sede_1: [conn1, conn2], sede_2: [conn3] }
// - mu: Mutex para evitar problemas de concurrencia (varios usuarios conectando
//   al mismo tiempo)
//

package websocket

import (
	"log"
	"sync"

	"github.com/gofiber/contrib/websocket"
)

// Hub mantiene el registro de todas las conexiones WebSocket activas
// organizadas por sede (idSede -> lista de conexiones)
type Hub struct {
	// Mapa: idSede -> array de conexiones WebSocket de esa sede
	// Cuando un usuario abre /sedes/1, se añade su conexión a Connections[1]
	Connections map[uint][]*websocket.Conn

	// Mutex para sincronizar acceso concurrente
	// Evita errores cuando varios usuarios se conectan/desconectan a la vez
	mu sync.RWMutex
}

// GlobalHub es la instancia global del Hub que usaremos en toda la aplicación
// Se inicializa aquí y se usa desde los controladores
var GlobalHub = &Hub{
	Connections: make(map[uint][]*websocket.Conn),
}

// ============================================================================
// Register - Añade una nueva conexión al Hub
// ============================================================================
// Se llama cuando un usuario abre la página de una sede
// Ejemplo: Usuario entra a /sedes/1 -> Register(1, conexión)
func (h *Hub) Register(idSede uint, conn *websocket.Conn) {
	h.mu.Lock()         // Bloqueamos para escritura segura
	defer h.mu.Unlock() // Desbloqueamos al salir de la función

	h.Connections[idSede] = append(h.Connections[idSede], conn)
	log.Printf("[WebSocket] Nueva conexión registrada en sede %d. Total conexiones: %d",
		idSede, len(h.Connections[idSede]))
}

// ============================================================================
// Unregister - Elimina una conexión del Hub
// ============================================================================
// Se llama cuando un usuario cierra la página o pierde conexión
// Buscamos la conexión en el array y la eliminamos
func (h *Hub) Unregister(idSede uint, conn *websocket.Conn) {
	h.mu.Lock()
	defer h.mu.Unlock()

	conns := h.Connections[idSede]
	for i, c := range conns {
		if c == conn {
			// Eliminamos la conexión del slice
			// Usamos append para "saltar" el elemento que queremos eliminar
			h.Connections[idSede] = append(conns[:i], conns[i+1:]...)
			log.Printf("[WebSocket] Conexión eliminada de sede %d. Quedan: %d",
				idSede, len(h.Connections[idSede]))
			break
		}
	}
}

// ============================================================================
// Broadcast - Envía un mensaje a TODOS los usuarios de una sede
// ============================================================================
// Esta es la función clave: cuando alguien crea/edita/elimina una reserva,
// llamamos a Broadcast para notificar a todos los demás usuarios de esa sede
//
// Parámetros:
// - idSede: ID de la sede a notificar
// - message: Mensaje JSON con los datos (tipo de evento + datos de la reserva)
func (h *Hub) Broadcast(idSede uint, message []byte) {
	h.mu.RLock()         // Bloqueamos solo para lectura (más eficiente)
	defer h.mu.RUnlock()

	totalConexiones := len(h.Connections[idSede])
	if totalConexiones == 0 {
		log.Printf("[WebSocket] No hay conexiones activas en sede %d, mensaje no enviado", idSede)
		return
	}

	log.Printf("[WebSocket] Enviando broadcast a %d conexiones en sede %d",
		totalConexiones, idSede)

	// Recorremos todas las conexiones de esa sede y enviamos el mensaje
	for _, conn := range h.Connections[idSede] {
		// websocket.TextMessage indica que es un mensaje de texto (JSON)
		err := conn.WriteMessage(websocket.TextMessage, message)
		if err != nil {
			log.Printf("[WebSocket] Error enviando mensaje: %v", err)
		}
	}
}
