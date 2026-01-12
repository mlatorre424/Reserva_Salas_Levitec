package controllers

import (
	"database/sql"
	"log"
	"os"
	"reservas_salas/database"
	"reservas_salas/models"
	"strconv"
	"strings"
	"time"

	"github.com/golang-jwt/jwt/v5"

	"github.com/gofiber/fiber/v2"
)

// CreateUsuario crea un nuevo usuario en la base de datos.
func CreateUsuario(c *fiber.Ctx) error {

	// 1. Parsear JSON enviado por el cliente
	var body struct {
		NombreApellido string `json:"nombre_apellido"`
		Contraseña     string `json:"contraseña"`
		Email          string `json:"email"`
		Departamento   string `json:"departamento"`
		IdSede         *uint  `json:"id_sede"` // Opcional, usado para crear rol
	}

	if err := c.BodyParser(&body); err != nil {
		log.Printf("❌ Error parseando JSON: %v", err)
		return c.Status(fiber.StatusBadRequest).JSON(
			fiber.Map{"error": "JSON inválido"},
		)
	}

	log.Printf("👤 Creando usuario: %s (%s)", body.NombreApellido, body.Email)

	// 2. Insertar en la base de datos
	result, err := database.DB.Exec(
		"INSERT INTO Usuarios (nombre_apellido, contraseña, email, departamento) VALUES (?, ?, ?, ?)",
		body.NombreApellido,
		body.Contraseña,
		body.Email,
		body.Departamento,
	)

	if err != nil {
		log.Printf("❌ Error al insertar usuario en BD: %v", err)
		// Verificar si es un error de email duplicado
		errorMsg := err.Error()
		if strings.Contains(errorMsg, "Duplicate entry") && strings.Contains(errorMsg, "email") {
			return c.Status(fiber.StatusConflict).JSON(
				fiber.Map{"error": "El email ya está registrado"},
			)
		}
		return c.Status(fiber.StatusInternalServerError).JSON(
			fiber.Map{"error": "Error al insertar el usuario"},
		)
	}

	// 3. Obtener el ID autogenerado
	lastID, _ := result.LastInsertId()
	
	// 4. Crear usuario para respuesta
	usuario := models.Usuario{
		IdUsuario:     uint(lastID),
		NombreUsuario: body.NombreApellido,
		Email:         body.Email,
		Departamento:  body.Departamento,
		Contraseña:    body.Contraseña,
	}

	// 5. Responder con el usuario creado
	return c.Status(fiber.StatusCreated).JSON(usuario)
}

// GetUsuarios devuelve todos los usuarios de la base de datos.
func GetUsuarios(c *fiber.Ctx) error {

	rows, err := database.DB.Query(`
		SELECT id_usuario, nombre_apellido, contraseña, email, departamento 
		FROM Usuarios`)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(
			fiber.Map{"error": "Error al obtener los usuarios"},
		)
	}
	defer rows.Close()

	var usuarios []models.Usuario

	for rows.Next() {
		var usuario models.Usuario
		err := rows.Scan(
			&usuario.IdUsuario,
			&usuario.NombreUsuario,
			&usuario.Contraseña,
			&usuario.Email,
			&usuario.Departamento,
		)
		if err != nil {
			return c.Status(fiber.StatusInternalServerError).JSON(
				fiber.Map{"error": "Error al leer datos del usuario"},
			)
		}

		usuarios = append(usuarios, usuario)
	}

	return c.JSON(usuarios)
}

// GetUsuarioByID devuelve un usuario según su ID.
func GetUsuarioByID(c *fiber.Ctx) error {

	id := c.Params("id")

	var usuario models.Usuario
	err := database.DB.QueryRow(`
		SELECT id_usuario, nombre_apellido, contraseña, email, departamento 
		FROM Usuarios WHERE id_usuario = ?`, id).
		Scan(
			&usuario.IdUsuario,
			&usuario.NombreUsuario,
			&usuario.Contraseña,
			&usuario.Email,
			&usuario.Departamento,
		)

	if err == sql.ErrNoRows {
		return c.Status(fiber.StatusNotFound).JSON(
			fiber.Map{"error": "Usuario no encontrado"},
		)
	} else if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(
			fiber.Map{"error": "Error al obtener el usuario"},
		)
	}

	return c.JSON(usuario)
}

// UpdateUsuario actualiza los datos de un usuario existente.
func UpdateUsuario(c *fiber.Ctx) error {

	id := c.Params("id")

	// 1. Parsear JSON recibido
	var body struct {
		NombreApellido string `json:"nombre_apellido"`
		Contraseña     string `json:"contraseña"`
		Email          string `json:"email"`
		Departamento   string `json:"departamento"`
	}

	if err := c.BodyParser(&body); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(
			fiber.Map{"error": "JSON inválido"},
		)
	}

	// 2. Ejecutar UPDATE
	result, err := database.DB.Exec(`
		UPDATE Usuarios SET 
			nombre_apellido = ?, contraseña = ?, email = ?, departamento = ?
		WHERE id_usuario = ?`,
		body.NombreApellido,
		body.Contraseña,
		body.Email,
		body.Departamento,
		id,
	)

	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(
			fiber.Map{"error": "Error al actualizar el usuario"},
		)
	}

	// 3. Validar si el usuario existía
	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		return c.Status(fiber.StatusNotFound).JSON(
			fiber.Map{"error": "Usuario no encontrado"},
		)
	}

	// 4. Convertir ID y crear respuesta
	idUint, _ := strconv.ParseUint(id, 10, 64)
	usuario := models.Usuario{
		IdUsuario:     uint(idUint),
		NombreUsuario: body.NombreApellido,
		Email:         body.Email,
		Departamento:  body.Departamento,
		Contraseña:    body.Contraseña,
	}

	// 5. Respuesta final
	return c.JSON(usuario)
}

// DeleteUsuario elimina un usuario según su ID.
func DeleteUsuario(c *fiber.Ctx) error {

	id := c.Params("id")

	result, err := database.DB.Exec(
		"DELETE FROM Usuarios WHERE id_usuario = ?", id,
	)

	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(
			fiber.Map{"error": "Error al eliminar el usuario"},
		)
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		return c.Status(fiber.StatusNotFound).JSON(
			fiber.Map{"error": "Usuario no encontrado"},
		)
	}

	return c.JSON(fiber.Map{
		"message": "Usuario eliminado correctamente",
	})
}

// AuthLogin verifica si el login es correcto: existe usuario + contraseña
func AuthLogin(c *fiber.Ctx) error {
	// 1. Parsear JSON enviado por el cliente
	var body struct {
		Email      string `json:"email"`
		Contraseña string `json:"contraseña"`
	}
	if err := c.BodyParser(&body); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(
			fiber.Map{"error": "JSON inválido"},
		)
	}

	// 2. Buscar usuario por email en la base de datos
	var usuario models.Usuario
	var rolGlobal string
	err := database.DB.QueryRow(
		`SELECT id_usuario, nombre_apellido, contraseña, departamento, rol_global FROM Usuarios WHERE email = ?`,
		body.Email,
	).Scan(
		&usuario.IdUsuario,
		&usuario.NombreUsuario,
		&usuario.Contraseña,
		&usuario.Departamento,
		&rolGlobal,
	)

	// 3. Validar si el email existe
	if err == sql.ErrNoRows {
		return c.Status(fiber.StatusNotFound).JSON(
			fiber.Map{"error": "Email no encontrado"},
		)
	} else if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(
			fiber.Map{"error": "Error al obtener el usuario"},
		)
	}

	// 4. Comparar la contraseña enviada con la de la base de datos
	if usuario.Contraseña != body.Contraseña {
		return c.Status(fiber.StatusUnauthorized).JSON(
			fiber.Map{"error": "Contraseña incorrecta"},
		)
	}

	// 5. Obtener roles por sede del usuario
	rolesPorSede := []map[string]interface{}{}
	rolesRows, err := database.DB.Query(`
		SELECT id_sede, nombre_rol
		FROM Roles
		WHERE id_usuario = ?
	`, usuario.IdUsuario)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(
			fiber.Map{"error": "Error al obtener roles por sede"},
		)
	}
	defer rolesRows.Close()

	for rolesRows.Next() {
		var idSede uint
		var nombreRol string
		err := rolesRows.Scan(&idSede, &nombreRol)
		if err != nil {
			return c.Status(fiber.StatusInternalServerError).JSON(
				fiber.Map{"error": "Error al leer roles"},
			)
		}
		rolesPorSede = append(rolesPorSede, map[string]interface{}{
			"id_sede":    idSede,
			"nombre_rol": nombreRol,
		})
	}

	// 6. Crear payload del token
	claims := jwt.MapClaims{
		"id_usuario": usuario.IdUsuario,
		"email":      body.Email,
		"rol_global": rolGlobal,
		"exp":        time.Now().Add(time.Minute * 90).Unix(),
	}
	// 7. Firmar el token con clave secreta
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	tokenString, err := token.SignedString([]byte(os.Getenv("JWT_SECRET")))
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "No se pudo generar token"})
	}

	// 8. Responder con información segura del usuario
	return c.JSON(fiber.Map{
		"usuario": map[string]interface{}{
			"id_usuario":      usuario.IdUsuario,
			"nombre_apellido": usuario.NombreUsuario,
			"email":           body.Email,
			"departamento":    usuario.Departamento,
			"rolGlobal":       rolGlobal,
			"rolesPorSede":    rolesPorSede,
		},
		"token": tokenString,
	})
}

// GetUsuariosBySedeId devuelve los usuarios según el ID de la sede.
func GetUsuariosBySedeId(c *fiber.Ctx) error {

	id := c.Params("id")
	rows, err := database.DB.Query(`
SELECT DISTINCT u.id_usuario,
	u.nombre_apellido,
	u.contraseña,
	u.email,
	u.departamento,
	r.id_rol,
	r.nombre_rol
FROM Usuarios u
JOIN Roles r ON r.id_usuario = u.id_usuario
WHERE r.id_sede = ?
`, id)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(
			fiber.Map{"error": "Error al obtener los usuarios por sede"},
		)
	}
	defer rows.Close()

	// Devolver una estructura que incluya el nombre del rol sin modificar el modelo Usuario
	type UsuarioConRol struct {
		IdUsuario     uint   `json:"id_usuario"`
		NombreUsuario string `json:"nombre_apellido"`
		Contraseña    string `json:"contraseña"`
		Email         string `json:"email"`
		Departamento  string `json:"departamento"`
		IdRol         uint   `json:"id_rol"`
		Rol           string `json:"rol"`
	}

	var usuarios []UsuarioConRol
	for rows.Next() {
		var usuario UsuarioConRol
		err := rows.Scan(
			&usuario.IdUsuario,
			&usuario.NombreUsuario,
			&usuario.Contraseña,
			&usuario.Email,
			&usuario.Departamento,
			&usuario.IdRol,
			&usuario.Rol,
		)
		if err != nil {
			return c.Status(fiber.StatusInternalServerError).JSON(
				fiber.Map{"error": "Error al leer datos del usuario"},
			)
		}
		usuarios = append(usuarios, usuario)
	}
	return c.JSON(usuarios)
}