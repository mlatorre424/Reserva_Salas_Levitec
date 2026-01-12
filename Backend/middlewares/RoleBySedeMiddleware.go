package middlewares

import (
	"database/sql"
	"fmt"
	"reservas_salas/database"

	"github.com/gofiber/fiber/v2"
	"github.com/golang-jwt/jwt/v5"
)

// RoleBySedeMiddleware verifica que el usuario tenga un rol permitido en la sede indicada
// Los superAdmin pueden acceder a cualquier sede sin necesidad de tener un rol específico
func RoleBySedeMiddleware(allowedRoles ...string) fiber.Handler {
	return func(c *fiber.Ctx) error {
		// 1. Recuperar claims del contexto (validados por JWTMiddleware)
		raw := c.Locals("userClaims")
		if raw == nil {
			return c.Status(fiber.StatusForbidden).JSON(fiber.Map{
				"error": "No se encontró información del usuario. Token inválido.",
			})
		}

		claims, ok := raw.(jwt.MapClaims)
		if !ok {
			return c.Status(fiber.StatusForbidden).JSON(fiber.Map{
				"error": "Claims del token tienen formato inválido",
			})
		}

		// 2. Verificar si es superAdmin (bypass completo)
		// Los superAdmin tienen acceso total sin necesidad de roles por sede
		if rolGlobal, exists := claims["rol_global"]; exists {
			if rolGlobalStr, ok := rolGlobal.(string); ok && rolGlobalStr == "superAdmin" {
				return c.Next()
			}
		}

		// 3. Obtener id_usuario del JWT
		idUsuarioF, exists := claims["id_usuario"]
		if !exists {
			return c.Status(fiber.StatusForbidden).JSON(fiber.Map{
				"error": "Token no contiene id_usuario",
			})
		}
		
		// Los claims de JWT devuelven números como float64
		idUsuario, ok := idUsuarioF.(float64)
		if !ok {
			return c.Status(fiber.StatusForbidden).JSON(fiber.Map{
				"error": "id_usuario tiene formato inválido en el token",
			})
		}

		// 4. Obtener id_sede del contexto (colocado por SedeContextMiddleware)
		sedeRaw := c.Locals("currentSedeId")
		if sedeRaw == nil {
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
				"error": "No se pudo determinar la sede. Falta SedeContextMiddleware.",
			})
		}

		idSede, ok := sedeRaw.(int)
		if !ok {
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
				"error": "Formato de sede inválido en el contexto",
			})
		}

		// 5. Consultar la tabla Roles para verificar si el usuario tiene rol en esta sede
		var rol string
		err := database.DB.QueryRow(`
			SELECT nombre_rol 
			FROM Roles 
			WHERE id_usuario = ? AND id_sede = ?
			LIMIT 1
		`, int(idUsuario), idSede).Scan(&rol)

		if err != nil {
			if err == sql.ErrNoRows {
				// El usuario no tiene ningún rol en esta sede
				return c.Status(fiber.StatusForbidden).JSON(fiber.Map{
					"error": "No tienes permisos en esta sede",
				})
			}
			// Error de base de datos
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
				"error": "Error al verificar permisos en la base de datos",
			})
		}

		// 6. Verificar si el rol del usuario está en los roles permitidos
		for _, allowedRole := range allowedRoles {
			if rol == allowedRole {
				return c.Next()
			}
		}

		// El usuario tiene un rol en la sede, pero no es uno de los permitidos
		return c.Status(fiber.StatusForbidden).JSON(fiber.Map{
			"error": fmt.Sprintf("Tu rol '%s' no tiene permisos para esta acción", rol),
		})
	}
}