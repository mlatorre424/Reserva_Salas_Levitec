package main

import (
	"log"
	"os"
	"reservas_salas/database"
	"reservas_salas/routes"
	"reservas_salas/websocket" // Importamos nuestro paquete de WebSocket

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/cors"
	"github.com/joho/godotenv"
)

// main inicia la aplicación usando Fiber y registra las rutas.
// Comentarios sencillos para entender cada paso.
func main() {

	// ---------------------------------------------------------
	// CARGAR VARIABLES DE ENTORNO
	// ---------------------------------------------------------
	// Usamos godotenv para leer el archivo .env y poder acceder a variables como JWT_SECRET
	if err := godotenv.Load(); err != nil {
		log.Println("No se pudo cargar el archivo .env, usando variables de entorno del sistema")
	}

	// Guardamos la clave secreta para JWT en una variable
	jwtSecret := os.Getenv("JWT_SECRET")
	if jwtSecret == "" {
		log.Fatal("JWT_SECRET no está definida en el archivo .env o en las variables de entorno")
	}
	log.Println("Clave JWT cargada correctamente") // solo para depuración, no mostrar en producción



	// 1) Conectar a la base de datos
	//    - Si la conexión falla, terminamos la aplicación con un error.
	if err := database.ConnectDB(); err != nil {
		log.Fatal("Error al conectar con la base de datos:", err)
	}
	// Garantizar cierre cuando termine la aplicación
	defer database.CloseDB()

	// 2) Crear la aplicación Fiber
	//    Fiber es el framework web, similar a Express en Node.js.
	app := fiber.New()

	// Habilitamos CORS para permitir que el frontend (Vite en http://localhost:5173)
	// pueda comunicarse con este backend durante el desarrollo.
	app.Use(cors.New(cors.Config{
		AllowOrigins: "http://localhost:5173, http://localhost:5174", 
		AllowMethods: "GET,POST,PUT,DELETE,OPTIONS",
		AllowHeaders: "Origin, Content-Type, Accept, Authorization",
	}))

	// 3) Registrar rutas
	//    Aquí llamamos a `routes.Setup` que añade los endpoints (por ejemplo /sedes)
	//   Cuando el cliente llama al endpoint, Fiber ejecuta la función del controller.
	routes.Setup(app)

	// 4) Configurar WebSocket para actualizaciones en tiempo real
	//    Esto permite que cuando un usuario haga una reserva, los demás usuarios
	//    conectados a la misma sede vean la actualización automáticamente
	//    Endpoint: ws://localhost:3000/ws/sede/:idSede
	websocket.SetupWebSocket(app)

	// 5) Arrancar el servidor
	//    Escucha en el puerto 3000.
	log.Println("Servidor escuchando en http://localhost:3000")
	if err := app.Listen(":3000"); err != nil {
		log.Fatal(err)
	}

}
