package controllers

import (
	"database/sql"
	"reservas_salas/database"
	"reservas_salas/models"

	"github.com/gofiber/fiber/v2"
)

// GetAsistentesByReserva devuelve los asistentes de una reserva con sus datos de usuario
func GetAsistentesByReserva(c *fiber.Ctx) error {
	idReserva := c.Params("id")

	rows, err := database.DB.Query(`
		SELECT 
			ra.id_reserva_asistente,
			ra.id_reserva,
			ra.id_usuario,
			ra.estado_asistencia,
			ra.fecha_invitacion,
			ra.fecha_respuesta,
			u.nombre_apellido,
			u.email
		FROM ReservaAsistentes ra
		JOIN Usuarios u ON ra.id_usuario = u.id_usuario
		WHERE ra.id_reserva = ?
	`, idReserva)

	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(
			fiber.Map{"error": "Error al obtener los asistentes"},
		)
	}
	defer rows.Close()

	var asistentes []models.Asistente

	for rows.Next() {
		var asistente models.Asistente
		var fechaRespuesta sql.NullString

		err := rows.Scan(
			&asistente.IdReservaAsistente,
			&asistente.IdReserva,
			&asistente.IdUsuario,
			&asistente.EstadoAsistencia,
			&asistente.FechaInvitacion,
			&fechaRespuesta,
			&asistente.NombreApellido,
			&asistente.Email,
		)

		if err != nil {
			return c.Status(fiber.StatusInternalServerError).JSON(
				fiber.Map{"error": "Error al leer datos del asistente"},
			)
		}

		// Manejar fecha_respuesta NULL
		if fechaRespuesta.Valid {
			asistente.FechaRespuesta = fechaRespuesta.String
		}

		asistentes = append(asistentes, asistente)
	}

	// Si no hay asistentes, devolver array vacío en lugar de null
	if asistentes == nil {
		asistentes = []models.Asistente{}
	}

	return c.JSON(asistentes)
}

// UpdateEstadoAsistente actualiza el estado de asistencia de un asistente
func UpdateEstadoAsistente(c *fiber.Ctx) error {
	id := c.Params("id")

	// Parsear JSON recibido
	var body struct {
		EstadoAsistencia string `json:"estado_asistencia"`
	}

	if err := c.BodyParser(&body); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(
			fiber.Map{"error": "JSON inválido"},
		)
	}

	// Validar que el estado sea válido
	estadosValidos := map[string]bool{
		"Pendiente":  true,
		"Confirmado": true,
		"Rechazado":  true,
	}

	if !estadosValidos[body.EstadoAsistencia] {
		return c.Status(fiber.StatusBadRequest).JSON(
			fiber.Map{"error": "Estado inválido. Debe ser: Pendiente, Confirmado o Rechazado"},
		)
	}

	// Actualizar estado y fecha de respuesta
	result, err := database.DB.Exec(`
		UPDATE ReservaAsistentes 
		SET estado_asistencia = ?, fecha_respuesta = NOW()
		WHERE id_reserva_asistente = ?
	`, body.EstadoAsistencia, id)

	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(
			fiber.Map{"error": "Error al actualizar el estado"},
		)
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		return c.Status(fiber.StatusNotFound).JSON(
			fiber.Map{"error": "Asistente no encontrado"},
		)
	}

	// Obtener el asistente actualizado
	var asistente models.Asistente
	var fechaRespuesta sql.NullString

	err = database.DB.QueryRow(`
		SELECT 
			ra.id_reserva_asistente,
			ra.id_reserva,
			ra.id_usuario,
			ra.estado_asistencia,
			ra.fecha_invitacion,
			ra.fecha_respuesta,
			u.nombre_apellido,
			u.email
		FROM ReservaAsistentes ra
		JOIN Usuarios u ON ra.id_usuario = u.id_usuario
		WHERE ra.id_reserva_asistente = ?
	`, id).Scan(
		&asistente.IdReservaAsistente,
		&asistente.IdReserva,
		&asistente.IdUsuario,
		&asistente.EstadoAsistencia,
		&asistente.FechaInvitacion,
		&fechaRespuesta,
		&asistente.NombreApellido,
		&asistente.Email,
	)

	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(
			fiber.Map{"error": "Error al obtener el asistente actualizado"},
		)
	}

	// Manejar fecha_respuesta NULL
	if fechaRespuesta.Valid {
		asistente.FechaRespuesta = fechaRespuesta.String
	}

	return c.JSON(asistente)
}

// NUEVO: VerificarToken - Verifica un token y devuelve detalles de la reserva
func VerificarToken(c *fiber.Ctx) error {
	token := c.Params("token")

	var detalle models.AsistenteDetalle
	var fechaRespuesta sql.NullString

	err := database.DB.QueryRow(`
		SELECT 
			ra.id_reserva_asistente,
			ra.id_reserva,
			ra.id_usuario,
			ra.estado_asistencia,
			ra.fecha_invitacion,
			ra.fecha_respuesta,
			ra.token,
			u.nombre_apellido,
			u.email,
			r.fecha_reserva,
			r.hora_inicio,
			r.hora_fin,
			r.motivo,
			s.nombre_sala,
			org.nombre_apellido as nombre_organizador
		FROM ReservaAsistentes ra
		JOIN Usuarios u ON ra.id_usuario = u.id_usuario
		JOIN Reservas r ON ra.id_reserva = r.id_reserva
		JOIN Salas s ON r.id_sala = s.id_sala
		JOIN Usuarios org ON r.id_usuario = org.id_usuario
		WHERE ra.token = ?
	`, token).Scan(
		&detalle.IdReservaAsistente,
		&detalle.IdReserva,
		&detalle.IdUsuario,
		&detalle.EstadoAsistencia,
		&detalle.FechaInvitacion,
		&fechaRespuesta,
		&detalle.Token,
		&detalle.NombreApellido,
		&detalle.Email,
		&detalle.FechaReserva,
		&detalle.HoraInicio,
		&detalle.HoraFin,
		&detalle.Motivo,
		&detalle.NombreSala,
		&detalle.NombreOrganizador,
	)

	if err == sql.ErrNoRows {
		return c.Status(fiber.StatusNotFound).JSON(
			fiber.Map{"error": "Token inválido o expirado"},
		)
	}

	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(
			fiber.Map{"error": "Error al verificar el token"},
		)
	}

	// Manejar fecha_respuesta NULL
	if fechaRespuesta.Valid {
		detalle.FechaRespuesta = fechaRespuesta.String
	}

	return c.JSON(detalle)
}

// NUEVO: ConfirmarPorToken - Confirma asistencia usando token
func ConfirmarPorToken(c *fiber.Ctx) error {
	token := c.Params("token")

	// Actualizar estado a Confirmado
	result, err := database.DB.Exec(`
		UPDATE ReservaAsistentes 
		SET estado_asistencia = 'Confirmado', fecha_respuesta = NOW()
		WHERE token = ? AND estado_asistencia = 'Pendiente'
	`, token)

	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(
			fiber.Map{"error": "Error al confirmar asistencia"},
		)
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		return c.Status(fiber.StatusBadRequest).JSON(
			fiber.Map{"error": "Token inválido o asistencia ya procesada"},
		)
	}

	return c.JSON(fiber.Map{
		"success": true,
		"message": "Asistencia confirmada correctamente",
	})
}

// RechazarPorToken - Rechaza asistencia usando token
func RechazarPorToken(c *fiber.Ctx) error {
	token := c.Params("token")

	// Actualizar estado a Rechazado
	result, err := database.DB.Exec(`
		UPDATE ReservaAsistentes 
		SET estado_asistencia = 'Rechazado', fecha_respuesta = NOW()
		WHERE token = ? AND estado_asistencia = 'Pendiente'
	`, token)

	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(
			fiber.Map{"error": "Error al rechazar asistencia"},
		)
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		return c.Status(fiber.StatusBadRequest).JSON(
			fiber.Map{"error": "Token inválido o asistencia ya procesada"},
		)
	}

	return c.JSON(fiber.Map{
		"success": true,
		"message": "Asistencia rechazada",
	})
}