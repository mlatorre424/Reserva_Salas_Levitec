package middlewares

import (
	"strconv"

	"github.com/gofiber/fiber/v2"
	"github.com/golang-jwt/jwt/v5"
)

// SedeContextMiddleware extrae el id de la sede del parámetro de ruta
// y lo guarda en c.Locals para que RoleBySedeMiddleware pueda usarlo
func SedeContextMiddleware(paramName string) fiber.Handler {
    return func(c *fiber.Ctx) error {
        // 1. Intentar obtener id_sede de la URL
        idSedeStr := c.Params(paramName)

        // 2. Si no está en URL, intentar body
        if idSedeStr == "" {
            var body struct {
                IdSede int `json:"id_sede"`
            }
            if err := c.BodyParser(&body); err != nil || body.IdSede <= 0 {
                // Solo lanzar error si es obligatorio, opcional si superAdmin
                raw := c.Locals("userClaims")
                claims := raw.(jwt.MapClaims)
                rolGlobal := claims["rol_global"].(string)
				println(rolGlobal)
                if rolGlobal != "superAdmin" {
                    return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
                        "error": "No tienes permisos de administrador en esta sede para crear usuarios",
                    })
                }
                // superAdmin puede pasar sin id_sede
                c.Locals("currentSedeId", 0)
                return c.Next()
            }
            idSedeStr = strconv.Itoa(body.IdSede)
        }

        // 3. Convertir string a int
        idSede, err := strconv.Atoi(idSedeStr)
        if err != nil || idSede <= 0 {
            return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
                "error": "id_sede debe ser un número válido",
            })
        }

        // 4. Guardar en c.Locals
        c.Locals("currentSedeId", idSede)


		// 5. Continuar con el siguiente middleware
		return c.Next()
	}
}