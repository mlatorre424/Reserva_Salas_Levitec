package controllers

import (
	"database/sql"
	"reservas_salas/database"
	"reservas_salas/models"
	"strconv"

	"github.com/gofiber/fiber/v2"
)

// CreateSala crea una nueva sala a partir de un JSON enviado por el cliente.
func CreateSala(c *fiber.Ctx) error {
    // 1. Parsear JSON recibido en el body
    var sala models.Sala
    if err := c.BodyParser(&sala); err != nil {
        return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "JSON inválido"})
    }

    // 2. Obtener id_sede del contexto, garantizando que no pueda manipularse desde el body
    sedeRaw := c.Locals("currentSedeId")
    if sedeRaw == nil {
        return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "No se pudo determinar la sede"})
    }
    idSede, ok := sedeRaw.(int)
    if !ok {
        return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "Formato de id_sede inválido"})
    }
    sala.Sede = uint(idSede) // sobreescribimos cualquier valor que viniera en el body

    // 3. Insertar la sala en la base de datos
    result, err := database.DB.Exec(
        "INSERT INTO Salas (nombre_sala, capacidad, id_sede, ubicacion) VALUES (?, ?, ?, ?)",
        sala.NombreSala, sala.Capacidad, sala.Sede, sala.Ubicacion,
    )
    if err != nil {
        return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "Error al insertar la sala"})
    }

    // 4. Obtener ID autogenerado
    lastID, _ := result.LastInsertId()
    sala.IdSala = uint(lastID)

    // 5. Devolver sala creada
    return c.Status(fiber.StatusCreated).JSON(sala)
}


// GetSalas obtiene todas las salas registradas en la base de datos.
func GetSalas(c *fiber.Ctx) error {

	// 1. Ejecutar SELECT para obtener todas las salas
	rows, err := database.DB.Query(`
		SELECT id_sala, nombre_sala, capacidad, id_sede, ubicacion
		FROM Salas`)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(
			fiber.Map{"error": "Error al obtener las salas"},
		)
	}
	defer rows.Close()

	// 2. Recorrer resultados y mapearlos al struct Sala
	var salas []models.Sala

	for rows.Next() {
		var sala models.Sala
		err := rows.Scan(
			&sala.IdSala,
			&sala.NombreSala,
			&sala.Capacidad,
			&sala.Sede,
			&sala.Ubicacion,
		)
		if err != nil {
			return c.Status(fiber.StatusInternalServerError).JSON(
				fiber.Map{"error": "Error al leer los datos de sala"},
			)
		}

		salas = append(salas, sala)
	}

	// 3. Devolver el array de salas
	return c.JSON(salas)
}

// GetSalaByID obtiene una sala según su ID recibido por parámetro en la URL.
func GetSalaByID(c *fiber.Ctx) error {

	// 1. Obtener ID desde la URL
	id := c.Params("id")

	// 2. Ejecutar consulta para obtener una sala
	var sala models.Sala
	err := database.DB.QueryRow(`
		SELECT id_sala, nombre_sala, capacidad, id_sede, ubicacion
		FROM Salas WHERE id_sala = ?`, id).
		Scan(
			&sala.IdSala,
			&sala.NombreSala,
			&sala.Capacidad,
			&sala.Sede,
			&sala.Ubicacion,
		)

	if err == sql.ErrNoRows {
		return c.Status(fiber.StatusNotFound).JSON(
			fiber.Map{"error": "Sala no encontrada"},
		)
	} else if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(
			fiber.Map{"error": "Error al obtener la sala"},
		)
	}

	// 3. Devolver sala encontrada
	return c.JSON(sala)
}

// UpdateSala actualiza los datos de una sala existente.
func UpdateSala(c *fiber.Ctx) error {

	// 1. Obtener ID desde la URL
	id := c.Params("id")

	// 2. Leer JSON enviado por el cliente
	var sala models.Sala
	if err := c.BodyParser(&sala); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(
			fiber.Map{"error": "JSON inválido"},
		)
	}

	// 3. Ejecutar UPDATE
	result, err := database.DB.Exec(`
		UPDATE Salas SET 
			nombre_sala = ?, capacidad = ?, id_sede = ?, ubicacion = ?
		WHERE id_sala = ?`,
		sala.NombreSala,
		sala.Capacidad,
		sala.Sede,
		sala.Ubicacion,
		id,
	)

	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(
			fiber.Map{"error": "Error al actualizar la sala"},
		)
	}

	// 4. Verificar si realmente se modificó algo
	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		return c.Status(fiber.StatusNotFound).JSON(
			fiber.Map{"error": "Sala no encontrada"},
		)
	}

	// 5. Convertir el id de string a uint para devolverlo correctamente
	idUint, _ := strconv.ParseUint(id, 10, 64)
	sala.IdSala = uint(idUint)

	// 6. Respuesta con todos los datos actualizados, incluido id_sala
	return c.JSON(sala)
}

// DeleteSala elimina una sala según su ID.
func DeleteSala(c *fiber.Ctx) error {

	// 1. Obtener ID desde la URL
	id := c.Params("id")

	// 2. Ejecutar DELETE
	result, err := database.DB.Exec(
		"DELETE FROM Salas WHERE id_sala = ?", id,
	)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(
			fiber.Map{"error": "Error al eliminar la sala"},
		)
	}

	// 3. Revisar si alguna fila fue eliminada
	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		return c.Status(fiber.StatusNotFound).JSON(
			fiber.Map{"error": "Sala no encontrada"},
		)
	}

	// 4. Respuesta final
	return c.JSON(fiber.Map{
		"message": "Sala eliminada correctamente",
	})
}

// GetSalasBySedeId obtiene todas las salas pertenecientes a una sede
func GetSalasBySedeId(c *fiber.Ctx) error {

	idSede := c.Params("id_sede")

	rows, err := database.DB.Query(`
		SELECT id_sala, nombre_sala, capacidad, id_sede, ubicacion
		FROM Salas
		WHERE id_sede = ?`, idSede)

	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(
			fiber.Map{"error": "Error al obtener salas por sede"},
		)
	}

	defer rows.Close()

	var salas []models.Sala

	for rows.Next() {
		var sala models.Sala
		err := rows.Scan(
			&sala.IdSala,
			&sala.NombreSala,
			&sala.Capacidad,
			&sala.Sede,
			&sala.Ubicacion,
		)

		if err != nil {
			return c.Status(fiber.StatusInternalServerError).JSON(
				fiber.Map{"error": "Error leyendo datos de sala"},
			)
		}

		salas = append(salas, sala)
	}

	return c.JSON(salas)
}
