package controllers

import (
	"encoding/json"
	"fmt"
	"log"
	"reservas_salas/database"
	"reservas_salas/email"
	"reservas_salas/models"
	"reservas_salas/utils"
	"reservas_salas/websocket" // Importamos el paquete WebSocket para notificaciones
	"strconv"

	"github.com/gofiber/fiber/v2"
)

// ============================================================================
// TIPOS DE MENSAJES WEBSOCKET
// ============================================================================
// Estos tipos definen la estructura de los mensajes que enviamos a los clientes
// El frontend usará el campo "tipo" para saber qué hacer con los datos

// WSMessage es la estructura del mensaje que enviamos por WebSocket
type WSMessage struct {
	Tipo      string          `json:"tipo"`       // RESERVA_CREADA, RESERVA_ACTUALIZADA, RESERVA_ELIMINADA
	Reserva   *models.Reserva `json:"reserva"`    // Datos de la reserva (null en eliminación)
	IdReserva uint            `json:"id_reserva"` // ID de la reserva (útil para eliminaciones)
}

// ============================================================================
// FUNCIÓN AUXILIAR: Obtener idSede de una sala
// ============================================================================
// Necesitamos saber a qué sede pertenece una sala para notificar a los usuarios
// correctos (solo los que están viendo esa sede)
func getIdSedeBySala(idSala uint) (uint, error) {
	var idSede uint
	err := database.DB.QueryRow("SELECT id_sede FROM Salas WHERE id_sala = ?", idSala).Scan(&idSede)
	return idSede, err
}

// ============================================================================
// FUNCIÓN AUXILIAR: Enviar notificación WebSocket
// ============================================================================
// Centraliza la lógica de envío de mensajes WebSocket
// Se ejecuta en una goroutine para no bloquear la respuesta HTTP
func notificarCambioReserva(idSede uint, mensaje WSMessage) {
	// Convertir el mensaje a JSON
	jsonMsg, err := json.Marshal(mensaje)
	if err != nil {
		log.Printf("[WebSocket] Error serializando mensaje: %v", err)
		return
	}

	// Enviar a todos los usuarios conectados a esta sede
	log.Printf("[WebSocket] Notificando cambio tipo '%s' a sede %d", mensaje.Tipo, idSede)
	websocket.GlobalHub.Broadcast(idSede, jsonMsg)
}

// CreateReserva crea una nueva reserva y sus asistentes
func CreateReserva(c *fiber.Ctx) error {
	// 1. Parsear JSON recibido (incluye array de asistentes)
	var body struct {
		models.Reserva
		Asistentes []int `json:"asistentes"` // Array de IDs de usuarios
	}

	if err := c.BodyParser(&body); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(
			fiber.Map{"error": "JSON inválido"},
		)
	}

	// 2. Insertar la reserva en la base de datos
	result, err := database.DB.Exec(`
		INSERT INTO Reservas 
		(id_usuario, id_sala, fecha_reserva, hora_inicio, hora_fin, numero_asistentes, motivo, estado)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
		body.IdUsuario,
		body.IdSala,
		body.FechaReserva,
		body.HoraInicio,
		body.HoraFin,
		body.NumeroAsistentes,
		body.Motivo,
		body.Estado,
	)

	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(
			fiber.Map{"error": "Error al crear la reserva"},
		)
	}

	// 3. Obtener el ID de la reserva recién insertada
	idReserva, err := result.LastInsertId()
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(
			fiber.Map{"error": "Error al obtener ID de reserva"},
		)
	}

	// 4. Insertar asistentes con tokens
	if len(body.Asistentes) > 0 {
		// Obtener datos del organizador (una sola vez)
		var nombreOrganizador string
		err := database.DB.QueryRow("SELECT nombre_apellido FROM Usuarios WHERE id_usuario = ?", body.IdUsuario).Scan(&nombreOrganizador)
		if err != nil {
			log.Printf("Error al obtener nombre del organizador: %v", err)
			nombreOrganizador = "Organizador"
		}

		// Obtener nombre de la sala (una sola vez)
		var nombreSala string
		err = database.DB.QueryRow("SELECT nombre_sala FROM Salas WHERE id_sala = ?", body.IdSala).Scan(&nombreSala)
		if err != nil {
			log.Printf("Error al obtener nombre de sala: %v", err)
			nombreSala = "Sala"
		}

		for _, idUsuario := range body.Asistentes {
			// Generar token único
			token, err := utils.GenerarToken()
			if err != nil {
				log.Printf("Error generando token: %v", err)
				continue
			}

			// Insertar asistente con token
			_, err = database.DB.Exec(`
				INSERT INTO ReservaAsistentes 
				(id_reserva, id_usuario, estado_asistencia, token) 
				VALUES (?, ?, 'Pendiente', ?)
			`, idReserva, idUsuario, token)

			if err != nil {
				log.Printf("Error insertando asistente: %v", err)
				continue
			}

			// Obtener datos del usuario para enviar email
			var nombreUsuario, emailUsuario string
			err = database.DB.QueryRow(`
				SELECT nombre_apellido, email FROM Usuarios WHERE id_usuario = ?
			`, idUsuario).Scan(&nombreUsuario, &emailUsuario)

			if err != nil {
				log.Printf("Error obteniendo datos usuario: %v", err)
				continue
			}

			// Enviar email de forma asíncrona (no bloquea la creación de la reserva)
			go func(emailDest, nombreDest, tokenParam string) {
				err := email.EnviarEmailNuevaReserva(
					emailDest,
					nombreDest,
					nombreOrganizador,
					body.Motivo,
					body.FechaReserva,
					body.HoraInicio,
					body.HoraFin,
					nombreSala,
					tokenParam, // Token para confirmación
				)
				if err != nil {
					log.Printf("Error enviando email a %s: %v", emailDest, err)
				}
			}(emailUsuario, nombreUsuario, token)
		}
	}

	// 5. Recuperar la reserva creada desde DB para devolverla
	createdReserva, err := fetchReservaByID(idReserva)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(
			fiber.Map{"error": "Error al obtener la reserva creada"},
		)
	}

	// 6. WEBSOCKET: Notificar a todos los usuarios de la sede
	// Obtenemos el idSede de la sala para saber a quién notificar
	// Ejecutamos en goroutine para no bloquear la respuesta al cliente
	go func() {
		idSede, err := getIdSedeBySala(body.IdSala)
		if err != nil {
			log.Printf("[WebSocket] Error obteniendo sede de sala %d: %v", body.IdSala, err)
			return
		}

		// Enviamos mensaje con tipo RESERVA_CREADA y los datos de la reserva
		notificarCambioReserva(idSede, WSMessage{
			Tipo:      "RESERVA_CREADA",
			Reserva:   &createdReserva,
			IdReserva: createdReserva.IdReserva,
		})
	}()

	return c.Status(fiber.StatusCreated).JSON(createdReserva)
}

// fetchReservaByID obtiene una reserva por su ID (helper interno usado por CreateReserva).
func fetchReservaByID(id int64) (models.Reserva, error) {
	var r models.Reserva
	err := database.DB.QueryRow(`
		SELECT id_reserva, id_usuario, id_sala, fecha_reserva, hora_inicio, hora_fin, 
		       duracion, numero_asistentes, motivo, estado
		FROM Reservas WHERE id_reserva = ?`, id,
	).Scan(
		&r.IdReserva,
		&r.IdUsuario,
		&r.IdSala,
		&r.FechaReserva,
		&r.HoraInicio,
		&r.HoraFin,
		&r.Duracion,
		&r.NumeroAsistentes,
		&r.Motivo,
		&r.Estado,
	)
	return r, err
}

// GetReservas obtiene todas las reservas registradas.
func GetReservas(c *fiber.Ctx) error {

	// 1. Ejecutar SELECT
	rows, err := database.DB.Query(`
		SELECT id_reserva, id_usuario, id_sala, fecha_reserva, hora_inicio, hora_fin, 
		       duracion, numero_asistentes, motivo, estado
		FROM Reservas`)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(
			fiber.Map{"error": "Error al obtener las reservas"},
		)
	}
	defer rows.Close()

	var reservas []models.Reserva

	// 2. Recorrer filas y mapearlas al struct
	for rows.Next() {
		var r models.Reserva

		err := rows.Scan(
			&r.IdReserva,
			&r.IdUsuario,
			&r.IdSala,
			&r.FechaReserva,
			&r.HoraInicio,
			&r.HoraFin,
			&r.Duracion,
			&r.NumeroAsistentes,
			&r.Motivo,
			&r.Estado,
		)

		if err != nil {
			return c.Status(fiber.StatusInternalServerError).JSON(
				fiber.Map{"error": "Error al leer los datos de reserva"},
			)
		}

		reservas = append(reservas, r)
	}

	// 3. Devolver lista
	return c.JSON(reservas)
}

// GetReservaByID obtiene una reserva por su ID.
func GetReservaByID(c *fiber.Ctx) error {

	id, err := strconv.ParseInt(c.Params("id"), 10, 64)
	// 1. Query para obtener una reserva
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(
			fiber.Map{"error": "Error al parsear el ID de reserva"},
		)
	}
	var r models.Reserva
	r, err = fetchReservaByID(id)

	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(
			fiber.Map{"error": "Error al leer los datos de reserva"},
		)
	}

	// 2. Devolver reserva encontrada
	return c.JSON(r)
}

// UpdateReserva actualiza una reserva y sus asistentes
func UpdateReserva(c *fiber.Ctx) error {
	id := c.Params("id")

	// 1. Parsear JSON (incluye array de asistentes)
	var body struct {
		models.Reserva
		Asistentes []int `json:"asistentes"` // Array de IDs de usuarios
	}

	if err := c.BodyParser(&body); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(
			fiber.Map{"error": "JSON inválido: " + err.Error()},
		)
	}

	// 2. Convertir id a int64
	idInt, err := strconv.ParseInt(id, 10, 64)
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(
			fiber.Map{"error": "ID de reserva inválido"},
		)
	}

	// 2.5. Obtener datos de la reserva ANTES de actualizar (para comparar cambios)
	reservaAnterior, err := fetchReservaByID(idInt)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(
			fiber.Map{"error": "Error al obtener reserva anterior: " + err.Error()},
		)
	}

	// 3. Ejecutar UPDATE de la reserva
	result, err := database.DB.Exec(`
		UPDATE Reservas SET
			id_usuario = ?, id_sala = ?, fecha_reserva = ?, hora_inicio = ?, hora_fin = ?,
			numero_asistentes = ?, motivo = ?, estado = ?
		WHERE id_reserva = ?`,
		body.IdUsuario,
		body.IdSala,
		body.FechaReserva,
		body.HoraInicio,
		body.HoraFin,
		body.NumeroAsistentes,
		body.Motivo,
		body.Estado,
		id,
	)

	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(
			fiber.Map{"error": "Error al actualizar la reserva: " + err.Error()},
		)
	}

	// 4. Verificar si se modificó una fila
	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		return c.Status(fiber.StatusNotFound).JSON(
			fiber.Map{"error": "Reserva no encontrada"},
		)
	}

	// 5. Actualizar asistentes
	// Primero eliminamos los asistentes anteriores
	_, err = database.DB.Exec("DELETE FROM ReservaAsistentes WHERE id_reserva = ?", id)
	if err != nil {
		log.Println("Error al eliminar asistentes anteriores:", err)
	}

	// Luego insertamos los nuevos asistentes con tokens
	if len(body.Asistentes) > 0 {
		// Obtener datos del organizador y sala
		var nombreOrganizador string
		database.DB.QueryRow("SELECT nombre_apellido FROM Usuarios WHERE id_usuario = ?", body.IdUsuario).Scan(&nombreOrganizador)

		var nombreSala string
		database.DB.QueryRow("SELECT nombre_sala FROM Salas WHERE id_sala = ?", body.IdSala).Scan(&nombreSala)

		for _, idUsuario := range body.Asistentes {
			// Generar nuevo token
			token, err := utils.GenerarToken()
			if err != nil {
				log.Printf("Error generando token: %v", err)
				continue
			}

			// Insertar asistente con token
			_, err = database.DB.Exec(`
				INSERT INTO ReservaAsistentes (id_reserva, id_usuario, estado_asistencia, token) 
				VALUES (?, ?, 'Pendiente', ?)
			`, idInt, idUsuario, token)

			if err != nil {
				log.Println("Error al insertar asistente:", err)
				continue
			}

			// Obtener email del asistente
			var emailAsistente, nombreAsistente string
			database.DB.QueryRow("SELECT email, nombre_apellido FROM Usuarios WHERE id_usuario = ?", idUsuario).Scan(&emailAsistente, &nombreAsistente)

			// Enviar email si hubo cambios
			cambios := detectarCambios(reservaAnterior, body.Reserva)
			if cambios != "" {
				go func(emailDest, nombreDest, tokenParam, cambios string) {
					err := email.EnviarEmailModificacionReserva(
						emailDest,
						nombreDest,
						nombreOrganizador,
						body.Motivo,
						body.FechaReserva,
						body.HoraInicio,
						body.HoraFin,
						nombreSala,
						cambios,
						tokenParam,
					)
					if err != nil {
						log.Printf("Error enviando email: %v", err)
					}
				}(emailAsistente, nombreAsistente, token, cambios)
			}
		}
	}

	// 6. Recuperar la reserva actualizada desde DB
	updatedReserva, err := fetchReservaByID(idInt)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(
			fiber.Map{"error": "Error al obtener la reserva actualizada: " + err.Error()},
		)
	}

	// 7. WEBSOCKET: Notificar actualización a todos los usuarios de la sede
	go func() {
		idSede, err := getIdSedeBySala(body.IdSala)
		if err != nil {
			log.Printf("[WebSocket] Error obteniendo sede: %v", err)
			return
		}

		notificarCambioReserva(idSede, WSMessage{
			Tipo:      "RESERVA_ACTUALIZADA",
			Reserva:   &updatedReserva,
			IdReserva: updatedReserva.IdReserva,
		})
	}()

	return c.JSON(updatedReserva)
}

// detectarCambios compara la reserva anterior con la nueva y devuelve texto con los cambios
func detectarCambios(anterior models.Reserva, nueva models.Reserva) string {
	cambios := ""

	if anterior.FechaReserva != nueva.FechaReserva {
		cambios += fmt.Sprintf("• Fecha cambió de %s a %s\n", anterior.FechaReserva, nueva.FechaReserva)
	}
	if anterior.HoraInicio != nueva.HoraInicio || anterior.HoraFin != nueva.HoraFin {
		cambios += fmt.Sprintf("• Horario cambió de %s-%s a %s-%s\n", anterior.HoraInicio, anterior.HoraFin, nueva.HoraInicio, nueva.HoraFin)
	}
	if anterior.IdSala != nueva.IdSala {
		cambios += "• Se cambió la sala\n"
	}
	if anterior.Motivo != nueva.Motivo {
		cambios += "• Se modificó el motivo\n"
	}

	return cambios
}

// DeleteReserva elimina una reserva por ID y notifica a los asistentes
func DeleteReserva(c *fiber.Ctx) error {

	id := c.Params("id")

	// 1. Convertir ID a int64
	idInt, err := strconv.ParseInt(id, 10, 64)
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(
			fiber.Map{"error": "ID de reserva inválido"},
		)
	}

	// 2. Obtener datos de la reserva ANTES de eliminarla (para enviar emails)
	reserva, err := fetchReservaByID(idInt)
	if err != nil {
		return c.Status(fiber.StatusNotFound).JSON(
			fiber.Map{"error": "Reserva no encontrada"},
		)
	}

	// 3. Obtener datos del organizador y sala
	var nombreOrganizador string
	err = database.DB.QueryRow("SELECT nombre_apellido FROM Usuarios WHERE id_usuario = ?", reserva.IdUsuario).Scan(&nombreOrganizador)
	if err != nil {
		log.Printf("Error al obtener nombre del organizador: %v", err)
		nombreOrganizador = "Organizador"
	}

	var nombreSala string
	err = database.DB.QueryRow("SELECT nombre_sala FROM Salas WHERE id_sala = ?", reserva.IdSala).Scan(&nombreSala)
	if err != nil {
		log.Printf("Error al obtener nombre de sala: %v", err)
		nombreSala = "Sala"
	}

	// 4. Obtener lista de asistentes ANTES de eliminar
	rows, err := database.DB.Query(`
		SELECT u.email, u.nombre_apellido 
		FROM ReservaAsistentes ra
		INNER JOIN Usuarios u ON ra.id_usuario = u.id_usuario
		WHERE ra.id_reserva = ?
	`, id)

	if err != nil {
		log.Printf("Error al obtener asistentes: %v", err)
	} else {
		defer rows.Close()

		// 5. Enviar emails de forma asíncrona a cada asistente
		for rows.Next() {
			var emailAsistente, nombreAsistente string
			if err := rows.Scan(&emailAsistente, &nombreAsistente); err != nil {
				log.Printf("Error al leer asistente: %v", err)
				continue
			}

			// Enviar email asíncrono
			go func(emailDest, nombreDest string) {
				err := email.EnviarEmailCancelacionReserva(
					emailDest,
					nombreDest,
					nombreOrganizador,
					reserva.Motivo,
					reserva.FechaReserva,
					reserva.HoraInicio,
					reserva.HoraFin,
					nombreSala,
				)
				if err != nil {
					log.Printf("Error enviando email de cancelación a %s: %v", emailDest, err)
				}
			}(emailAsistente, nombreAsistente)
		}
	}

	// 6. Ejecutar DELETE
	result, err := database.DB.Exec(`
		DELETE FROM Reservas WHERE id_reserva = ?`, id)

	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(
			fiber.Map{"error": "Error al eliminar la reserva"},
		)
	}

	// 7. Comprobar si se eliminó algo
	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		return c.Status(fiber.StatusNotFound).JSON(
			fiber.Map{"error": "Reserva no encontrada"},
		)
	}

	// 8. WEBSOCKET: Notificar eliminación a todos los usuarios de la sede
	// Usamos los datos que guardamos ANTES de eliminar (reserva.IdSala)
	go func() {
		idSede, err := getIdSedeBySala(reserva.IdSala)
		if err != nil {
			log.Printf("[WebSocket] Error obteniendo sede: %v", err)
			return
		}

		// En eliminación solo enviamos el ID, no necesitamos todos los datos
		notificarCambioReserva(idSede, WSMessage{
			Tipo:      "RESERVA_ELIMINADA",
			Reserva:   nil, // No enviamos datos porque ya no existe
			IdReserva: reserva.IdReserva,
		})
	}()

	// 9. Respuesta final
	return c.JSON(fiber.Map{
		"message": "Reserva eliminada correctamente",
	})
}

// GetReservasBySede obtiene todas las reservas de una sede concreta.
func GetReservasBySede(c *fiber.Ctx) error {
	idSede, err := strconv.Atoi(c.Params("idSede"))
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": "ID de sede inválido",
		})
	}

	// Consulta: obtener reservas cuya sala pertenece a esa sede
	rows, err := database.DB.Query(`
        SELECT r.id_reserva, r.id_usuario, r.id_sala, r.fecha_reserva, 
               r.hora_inicio, r.hora_fin, r.duracion, r.numero_asistentes, r.motivo, r.estado
        FROM Reservas r
        INNER JOIN Salas s ON r.id_sala = s.id_sala
        WHERE s.id_sede = ?`, idSede)

	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "Error al obtener reservas de la sede",
		})
	}
	defer rows.Close()

	var reservas []models.Reserva

	for rows.Next() {
		var r models.Reserva
		if err := rows.Scan(
			&r.IdReserva,
			&r.IdUsuario,
			&r.IdSala,
			&r.FechaReserva,
			&r.HoraInicio,
			&r.HoraFin,
			&r.Duracion,
			&r.NumeroAsistentes,
			&r.Motivo,
			&r.Estado,
		); err != nil {
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
				"error": "Error al leer datos de reserva",
			})
		}

		reservas = append(reservas, r)
	}

	return c.JSON(reservas)
}