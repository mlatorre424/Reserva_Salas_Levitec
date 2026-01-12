// HANDLER DE WEBSOCKET - Configura el endpoint y maneja las conexiones

//
// Configura el endpoint WebSocket en Fiber y maneja el ciclo de vida de
// cada conexión (conexión -> mantener viva -> desconexión)
//
// ENDPOINT: ws://localhost:3000/ws/sede/:idSede
// Ejemplo: ws://localhost:3000/ws/sede/1 (conecta a la sede 1)
//

package websocket

import (
	"log"
	"strconv"

	"github.com/gofiber/contrib/websocket"
	"github.com/gofiber/fiber/v2"
)

// ============================================================================
// SetupWebSocket - Configura las rutas WebSocket en la aplicación Fiber
// ============================================================================
// Esta función se llama desde main.go para registrar el endpoint WebSocket
// IMPORTANTE: Debe llamarse ANTES de app.Listen()
func SetupWebSocket(app *fiber.App) {
	// -------------------------------------------------------------------------
	// MIDDLEWARE: Verificar que la petición es un upgrade a WebSocket
	// -------------------------------------------------------------------------
	// Los WebSockets empiezan como una petición HTTP normal y luego se
	// "upgraden" a WebSocket. Este middleware verifica que sea el caso.
	app.Use("/ws", func(c *fiber.Ctx) error {
		if websocket.IsWebSocketUpgrade(c) {
			// Permitir cualquier origen para WebSocket (necesario para desarrollo)
			c.Locals("allowed", true)
			return c.Next()
		}
		// Si no es un upgrade a WebSocket, devolvemos error 426
		return fiber.ErrUpgradeRequired
	})

	// -------------------------------------------------------------------------
	// ENDPOINT WEBSOCKET: /ws/sede/:idSede
	// -------------------------------------------------------------------------
	// Cuando el frontend se conecta a ws://localhost:3000/ws/sede/1,
	// esta función maneja la conexión
	app.Get("/ws/sede/:idSede", websocket.New(func(c *websocket.Conn) {
		// 1. Obtener el ID de la sede de la URL
		idSedeStr := c.Params("idSede")
		idSede, err := strconv.ParseUint(idSedeStr, 10, 32)
		if err != nil {
			log.Printf("[WebSocket] Error parseando idSede '%s': %v", idSedeStr, err)
			return
		}
		sedeID := uint(idSede)

		log.Printf("[WebSocket] Nueva conexión iniciada para sede %d", sedeID)

		// 2. Registrar la conexión en el Hub
		// A partir de ahora, esta conexión recibirá broadcasts de esta sede
		GlobalHub.Register(sedeID, c)

		// 3. Asegurar que se elimine la conexión cuando termine
		// defer se ejecuta cuando la función termina (usuario cierra página)
		defer func() {
			GlobalHub.Unregister(sedeID, c)
			log.Printf("[WebSocket] Conexión cerrada para sede %d", sedeID)
		}()

		// 4. Mantener la conexión viva escuchando mensajes
		// Este loop mantiene la conexión abierta. Si el cliente desconecta,
		// ReadMessage devuelve error y salimos del loop
		for {
			// Leemos mensajes del cliente (aunque no esperamos recibir ninguno)
			// El propósito principal es detectar cuando se cierra la conexión
			messageType, message, err := c.ReadMessage()
			if err != nil {
				// Error significa que la conexión se cerró
				if websocket.IsUnexpectedCloseError(err,
					websocket.CloseGoingAway,
					websocket.CloseAbnormalClosure) {
					log.Printf("[WebSocket] Error inesperado: %v", err)
				}
				break // Salir del loop -> ejecuta defer -> elimina conexión
			}

			// Si el cliente envía un mensaje (opcional, para futuras funcionalidades)
			// Por ahora solo lo logueamos
			log.Printf("[WebSocket] Mensaje recibido (tipo %d): %s", messageType, message)
		}
	}))

	log.Println("[WebSocket] Endpoint configurado en /ws/sede/:idSede")
}
