package middlewares

import (
	"github.com/gofiber/fiber/v2"
	"github.com/golang-jwt/jwt/v5"
)

//------------------------------------------------------------------------
//RoleMiddleware verifica que el usuario tenga uno de los roles permitidos
func RoleMiddleware(allowedRoles ...string) fiber.Handler {
	return func(c *fiber.Ctx) error {
		// Recuperar claims del contexto de la petición
		raw := c.Locals("userClaims")
		if raw == nil {
			return c.Status(fiber.StatusForbidden).JSON(fiber.Map{"error": "Claims no encontrados"})
		}

		claims, ok := raw.(jwt.MapClaims)
		if !ok {
			return c.Status(fiber.StatusForbidden).JSON(fiber.Map{"error": "Claims inválidos"})
		}

		// Obtener rol desde los claims
		rawRol, exists := claims["rol_global"]
		if !exists {
			return c.Status(fiber.StatusForbidden).JSON(fiber.Map{"error": "Rol no encontrado"})
		}

		rol, ok := rawRol.(string)
		if !ok {
			return c.Status(fiber.StatusForbidden).JSON(fiber.Map{"error": "Rol con formato inválido"})
		}

		for _, r := range allowedRoles {
			if rol == r {
				return c.Next()
			}
		}

		return c.Status(fiber.StatusForbidden).JSON(fiber.Map{"error": "No tiene permisos para acceder a este recurso"})
	}
}