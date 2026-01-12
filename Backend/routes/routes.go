package routes

import (
	"reservas_salas/controllers"
	"reservas_salas/middlewares"

	"github.com/gofiber/fiber/v2"
)

// Setup registra las rutas relacionadas con sedes en la aplicación Fiber
func Setup(app *fiber.App) {

	// Rutas públicas
	// ------------------------------
	app.Post("/", controllers.AuthLogin) // login usuario


	// Rutas públicas para confirmación de asistencia (SIN JWT)
	app.Get("/api/asistentes/verificar/:token", controllers.VerificarToken)       // verificar token de asistente
	app.Post("/api/asistentes/confirmar/:token", controllers.ConfirmarPorToken)   // confirmar asistencia usando token
	app.Post("/api/asistentes/rechazar/:token", controllers.RechazarPorToken)     // rechazar asistencia usando token


	// Grupo de rutas privadas protegidas con JWTMiddleware
	// ------------------------------
	private := app.Group("/api", middlewares.JWTMiddleware) // todas estas rutas requieren token

	// Rutas sede
	private.Post("/createSedes", middlewares.RoleMiddleware("superAdmin"), controllers.CreateSede)      // crear sede
	private.Get("/getSedes", controllers.GetSedes)                                                       // obtener todas las sedes
	private.Get("/getSedesById/:id", controllers.GetSedeByID)                                            // obtener sede por ID
	private.Put("/updateSedesById/:id", middlewares.RoleMiddleware("superAdmin"), controllers.UpdateSede)    // actualizar sede por ID
	private.Delete("/deleteSedesById/:id", middlewares.RoleMiddleware("superAdmin"), controllers.DeleteSede) // eliminar sede por ID

	// Rutas sala
	// Solo el administrador de la sede puede crear, actualizar o eliminar salas
	private.Post("/createSalas", middlewares.SedeContextMiddleware("id_sede"), middlewares.RoleBySedeMiddleware("Administrador"), controllers.CreateSala) // crear sala
	private.Get("/getSalas", controllers.GetSalas)                                                                                                          // obtener todas las salas
	private.Get("/getSalasByIdSede/sede/:id_sede", controllers.GetSalasBySedeId)                                                                           // obtiene salas por ID de la sede
	private.Get("/getSalasById/:id", controllers.GetSalaByID)                                                                                               // obtener sala por ID
	private.Put("/updateSalasById/:id", middlewares.SedeContextMiddleware("id_sede"), middlewares.RoleBySedeMiddleware("Administrador"), controllers.UpdateSala)   // actualizar sala por ID
	private.Delete("/deleteSalasById/:id", middlewares.SedeContextMiddleware("id_sede"), middlewares.RoleBySedeMiddleware("Administrador"), controllers.DeleteSala) // eliminar sala por ID

	// Rutas usuario
	// Solo el administrador de la sede puede crear, actualizar o eliminar usuarios de su sede
	private.Post("/createUsuarios", middlewares.SedeContextMiddleware("id_sede"), middlewares.RoleBySedeMiddleware("Administrador"), controllers.CreateUsuario) // crear usuario
	private.Get("/getUsuarios", middlewares.RoleMiddleware("superAdmin"), controllers.GetUsuarios)                                                              // obtener todos los usuarios (solo superAdmin)
	private.Get("/getUsuariosById/:id", controllers.GetUsuarioByID)                                                                                              // obtener usuario por ID
	private.Get("/getUsuariosByIdSede/:id", controllers.GetUsuariosBySedeId)                                                                                     // obtener usuarios por ID de sede (sin restricción)
	private.Put("/updateUsuariosById/:id", middlewares.SedeContextMiddleware("id_sede"), middlewares.RoleBySedeMiddleware("Administrador"), controllers.UpdateUsuario)   // actualizar usuario por ID
	private.Delete("/deleteUsuariosById/:id", middlewares.SedeContextMiddleware("id_sede"), middlewares.RoleBySedeMiddleware("Administrador"), controllers.DeleteUsuario) // eliminar usuario por ID

	// Rutas rol
	private.Post("/createRoles",  middlewares.SedeContextMiddleware("id_sede"), middlewares.RoleBySedeMiddleware("Administrador"), controllers.CreateRol)          // crear rol
	private.Get("/getRoles", controllers.GetRoles)               // obtener todos los roles
	private.Get("/getRolesById/:id", controllers.GetRolByID)     // obtener rol por ID
	private.Put("/updateRolesById/:id",  middlewares.SedeContextMiddleware("id_sede"), middlewares.RoleBySedeMiddleware("Administrador"),controllers.UpdateRol)   // actualizar rol por ID
	private.Delete("/deleteRolesById/:id",middlewares.RoleMiddleware("superAdmin"), controllers.DeleteRol) // eliminar rol por ID

	// Rutas reserva
	private.Post("/createReservas", controllers.CreateReserva)                      // crear reserva
	private.Get("/getReservas", controllers.GetReservas)                            // obtener todas las reservas
	private.Get("/getReservasById/:id", controllers.GetReservaByID)                 // obtener reserva por ID
	private.Put("/updateReservasById/:id", controllers.UpdateReserva)               // actualizar reserva por ID (TODO: validar que sea admin de sede o creador)
	private.Delete("/deleteReservasById/:id", controllers.DeleteReserva)            // eliminar reserva por ID (TODO: validar que sea admin de sede o creador)
	private.Get("/getReservasByIdSede/sede/:idSede", controllers.GetReservasBySede) // obtener las reservas por IDsede

	// Rutas asistentes
	private.Get("/getAsistentesByReserva/:id", controllers.GetAsistentesByReserva)     // obtener asistentes de una reserva
	private.Put("/updateEstadoAsistente/:id", controllers.UpdateEstadoAsistente)        // actualizar estado de asistente



}