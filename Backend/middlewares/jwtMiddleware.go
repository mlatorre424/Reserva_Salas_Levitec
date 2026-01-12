package middlewares

import (
	"os"      // Para leer variables de entorno (JWT_SECRET)
	"strings" // Para manipular strings, en este caso el header Authorization

	"github.com/gofiber/fiber/v2"  // Framework web
	"github.com/golang-jwt/jwt/v5" // Librería para trabajar con JWT
)

//----------------------------------------------------------------------------
// JWTMiddleware protege rutas verificando el token JWT enviado en la petición
func JWTMiddleware(c *fiber.Ctx) error {
	// 1 Leer token del header Authorization
	// El cliente debe enviar: Authorization: Bearer <token>
	authHeader := c.Get("Authorization")// Obtiene el contenido del header Authorization de la petición HTTP.
	if authHeader == "" {
		// Si no se envía el header, devolvemos 401 Unauthorized
		return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
			"error": "Falta token",
		})
	}

	// 2️ Separar el header en dos partes: "Bearer" y "<token>" **Bearer indica que lo que sigue es un token de acceso
	parts := strings.Split(authHeader, " ")
	// Validamos que tenga exactamente 2 partes y que la primera sea "Bearer"
	if len(parts) != 2 || parts[0] != "Bearer" {
		return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
			"error": "Token malformado",
		})
	}

	// 3️ Guardamos el token real en una variable
	tokenString := parts[1]

	// 4️ Validar token usando la clave secreta
	// La clave secreta debe estar en tu .env como JWT_SECRET
	secret := os.Getenv("JWT_SECRET")
	// jwt.Parse valida el token
	token, err := jwt.Parse(tokenString, func(token *jwt.Token) (interface{}, error) {
		// Retorna la clave secreta como byte array
		return []byte(secret), nil
	})

	// 5️ Si hay error o token inválido → 401
	if err != nil || !token.Valid {
		return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
			"error": "Token inválido",
		})
	}

	// 6️ Token válido → extraer claims y guardarlos en el contexto para otros middlewares
	// Intentamos convertir los claims a jwt.MapClaims
	claims, ok := token.Claims.(jwt.MapClaims)
	if !ok {
		return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{"error": "Claims inválidos"})
	}

	// Guardar los claims en c.Locals para que middlewares posteriores (p.ej. RoleMiddleware)
	// puedan acceder a la información del usuario.
	c.Locals("userClaims", claims)

	return c.Next()
}

