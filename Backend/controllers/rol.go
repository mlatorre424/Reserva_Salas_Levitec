package controllers

import (
	"database/sql"
	"reservas_salas/database"
	"reservas_salas/models"
	"strconv"

	"github.com/gofiber/fiber/v2"
)

// CreateRol crea un nuevo rol para un usuario y sede.
func CreateRol(c *fiber.Ctx) error {

	// 1. Parsear JSON recibido en el body
	var rol models.Rol
	if err := c.BodyParser(&rol); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": "JSON inválido",
		})
	}

	// 2. Insertar el rol en la base de datos
	result, err := database.DB.Exec(`
		INSERT INTO Roles (nombre_rol, id_usuario, id_sede)
		VALUES (?, ?, ?)`,
		rol.Nombrerol,
		rol.IdUsuario,
		rol.IdSede,
	)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "Error al insertar el rol",
		})
	}

	// 3. Obtener ID autogenerado
	lastID, _ := result.LastInsertId()
	rol.IdRol = uint(lastID)

	// 4. Respuesta con el rol creado
	return c.Status(fiber.StatusCreated).JSON(rol)
}

// GetRoles obtiene todos los roles registrados
func GetRoles(c *fiber.Ctx) error {

	// 1. Ejecutar SELECT
	rows, err := database.DB.Query(`
		SELECT id_rol, nombre_rol, id_usuario, id_sede
		FROM Roles`)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "Error al obtener los roles",
		})
	}
	defer rows.Close()

	var roles []models.Rol

	// 2. Leer filas y mapearlas al struct Rol
	for rows.Next() {
		var rol models.Rol
		err := rows.Scan(
			&rol.IdRol,
			&rol.Nombrerol,
			&rol.IdUsuario,
			&rol.IdSede,
		)
		if err != nil {
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
				"error": "Error al leer los datos de rol",
			})
		}
		roles = append(roles, rol)
	}

	// 3. Devolver roles
	return c.JSON(roles)
}

// GetRolByID obtiene un rol por su ID
func GetRolByID(c *fiber.Ctx) error {

	id := c.Params("id")

	// 1. Query para obtener un rol
	var rol models.Rol
	err := database.DB.QueryRow(`
		SELECT id_rol, nombre_rol, id_usuario, id_sede
		FROM Roles WHERE id_rol = ?`, id).
		Scan(
			&rol.IdRol,
			&rol.Nombrerol,
			&rol.IdUsuario,
			&rol.IdSede,
		)

	// 2. Manejo de errores
	if err == sql.ErrNoRows {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
			"error": "Rol no encontrado",
		})
	} else if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "Error al obtener el rol",
		})
	}

	// 3. Respuesta con el rol
	return c.JSON(rol)
}

// UpdateRol actualiza un rol existente
func UpdateRol(c *fiber.Ctx) error {

	id := c.Params("id")

	// 1. Parsear JSON
	var rol models.Rol
	if err := c.BodyParser(&rol); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": "JSON inválido",
		})
	}

	// 2. Ejecutar UPDATE
	result, err := database.DB.Exec(`
		UPDATE Roles SET 
			nombre_rol = ?, id_usuario = ?, id_sede = ?
		WHERE id_rol = ?`,
		rol.Nombrerol,
		rol.IdUsuario,
		rol.IdSede,
		id,
	)

	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "Error al actualizar el rol",
		})
	}

	// 3. Comprobar si se actualizó algo
	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
			"error": "Rol no encontrado",
		})
	}

	// 4. Convertir ID y adjuntarlo al struct
	idUint, _ := strconv.ParseUint(id, 10, 64)
	rol.IdRol = uint(idUint)

	// 5. Devolver el rol actualizado
	return c.JSON(rol)
}

// DeleteRol elimina un rol por ID
func DeleteRol(c *fiber.Ctx) error {

	id := c.Params("id")

	// 1. Ejecutar DELETE
	result, err := database.DB.Exec(`
		DELETE FROM Roles WHERE id_rol = ?`, id)

	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "Error al eliminar el rol",
		})
	}

	// 2. Verificar eliminación
	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
			"error": "Rol no encontrado",
		})
	}

	// 3. Respuesta final
	return c.JSON(fiber.Map{
		"message": "Rol eliminado correctamente",
	})
}
