package controllers

import (
	"database/sql"
	"reservas_salas/database"
	"reservas_salas/models"
	"strconv"

	"github.com/gofiber/fiber/v2"
)

// CreateSede sirve para crear una nueva sede. Y espera recibir un JSON con los datos (nombre y ubicación).
func CreateSede(c *fiber.Ctx) error { //c es el contexto de la petición HTTP que maneja Fiber body, parámetros, herramientas para enviar respuesta

	//1. Parsear el JSON recibido en el body de la petición. (lee el json que envía el cliente y lo mete en el struct sede)
	var sede models.Sede                        //en cada petición crea una variable de tipo sede definia en type models (IdSede, Nombre, Ubicacion)
	if err := c.BodyParser(&sede); err != nil { // BodyParser intenta convertir el JSON del body en la struct sede, BodyParser toma el JSON que envía el cliente y lo mete dentro del struct sede
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "JSON inválido"}) //si falla devuelve error 400 (StatusBadRequest)
	}

	//2. Insertar la nueva sede en la base de datos
	//ejecuta la consulta SQL, ? ? son valores dinamicos que se sustituyen por sede.Nombre y sede.Ubicacion, Fiber no toca la DB lo hace database.DB.Exec
	result, err := database.DB.Exec("INSERT INTO Sedes (nombre, ubicacion) VALUES (?, ?)", sede.Nombre, sede.Ubicacion)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "Error al insertar en la base de datos"}) //si falla devuelve error 500 (StatusInternalServerError)
	}

	//3. Obtiene el ID autogenerado y lo guarda en el struct sede
	lastID, _ := result.LastInsertId()
	sede.IdSede = uint(lastID)
	//4. Devolver respuesta con la sede creada en formato JSON
	return c.Status(fiber.StatusCreated).JSON(sede)

}

// GetSedes sirve para obtener todas las sedes almacenadas en la base de datos.
// No necesita recibir JSON ni parámetros. Simplemente devuelve un array de sedes.
func GetSedes(c *fiber.Ctx) error { // c es el contexto de la petición HTTP

	// 1. Ejecutar la consulta SQL para obtener todas las sedes.
	//    DB.Query devuelve múltiples filas (rows) con el resultado.
	rows, err := database.DB.Query("SELECT id_sede, nombre, ubicacion FROM Sedes")
	if err != nil {
		// Si falla la consulta, devolvemos error 500 (InternalServerError)
		return c.Status(fiber.StatusInternalServerError).JSON(
			fiber.Map{"error": "Error al obtener las sedes"},
		)
	}
	defer rows.Close() // Siempre cerrar rows después de leerlas

	// 2. Crear un slice (como un array dinamico) donde irán todas las sedes obtenidas
	var sedes []models.Sede

	// 3. Recorrer todas las filas una por una
	for rows.Next() {
		var s models.Sede // Struct temporal para cada fila

		// rows.Scan copia cada columna de la fila dentro del struct s
		if err := rows.Scan(&s.IdSede, &s.Nombre, &s.Ubicacion); err != nil {
			// Si falla el escaneo de una fila, devolvemos error 500
			return c.Status(fiber.StatusInternalServerError).JSON(
				fiber.Map{"error": "Error al leer los datos"},
			)
		}

		// Añadimos la sede al slice final
		sedes = append(sedes, s)
	}

	// 4. Devolver la lista completa de sedes en formato JSON
	//    Fiber automáticamente responde con status 200 OK
	return c.JSON(sedes)
}

// GetSedeByID sirve para obtener una única sede según su ID.
// El ID llega como un parámetro en la URL (por ejemplo: /sedes/3).
func GetSedeByID(c *fiber.Ctx) error { // c es el contexto de la petición HTTP

	// 1. Leer el parámetro "id" desde la URL.
	//    - Fiber usa c.Params("id") para obtener valores de la ruta.
	id := c.Params("id")

	// 2. Consultar la base de datos buscando la sede con ese ID.
	//    - QueryRow devuelve solo una fila (porque buscamos por ID).
	var sede models.Sede
	err := database.DB.QueryRow(
		"SELECT id_sede, nombre, ubicacion FROM Sedes WHERE id_sede = ?",
		id,
	).Scan(&sede.IdSede, &sede.Nombre, &sede.Ubicacion)

	// 3. Manejo de errores de la consulta
	if err != nil {
		// sql.ErrNoRows significa que no existe ninguna sede con ese ID
		if err == sql.ErrNoRows {
			return c.Status(fiber.StatusNotFound).JSON(
				fiber.Map{"error": "Sede no encontrada"},
			)
		}

		// Cualquier otro error es un problema del servidor o conexión
		return c.Status(fiber.StatusInternalServerError).JSON(
			fiber.Map{"error": "Error al obtener la sede"},
		)
	}

	// 4. Si llegó hasta aquí, la sede existe → devolverla en JSON
	return c.JSON(sede)
}

// UpdateSede sirve para actualizar una sede existente según su ID.
// El ID llega como parámetro en la URL (por ejemplo: /sedes/3)
// y el cliente debe enviar un JSON con los nuevos datos (nombre y ubicación).
func UpdateSede(c *fiber.Ctx) error { // c es el contexto de la petición HTTP

	// 1. Obtener el ID desde la URL.
	//    Esto identifica qué sede queremos actualizar.
	id := c.Params("id")

	// 2. Parsear el JSON que envía el cliente.
	//    El JSON debe contener los nuevos valores de nombre y ubicación.
	var sede models.Sede
	if err := c.BodyParser(&sede); err != nil {
		// ampersand & es para modificar la variable sede, es decir, pasar la referencia (puntero)
		// Si el JSON está mal formado, devolvemos error 400 (Bad Request)
		return c.Status(fiber.StatusBadRequest).JSON(
			fiber.Map{"error": "JSON inválido"},
		)
	}

	// 3. Ejecutar la consulta SQL para actualizar la sede.
	//    UPDATE modifica la fila cuyo id coincida.
	//    Solo actualizamos nombre y ubicación.
	result, err := database.DB.Exec(
		"UPDATE Sedes SET nombre = ?, ubicacion = ? WHERE id_sede = ?",
		sede.Nombre, sede.Ubicacion, id,
	)
	if err != nil {
		// Si falla la consulta, devolvemos error 500
		return c.Status(fiber.StatusInternalServerError).JSON(
			fiber.Map{"error": "Error al actualizar la sede"},
		)
	}

	// 4. Verificar si realmente se modificó alguna fila.
	//    RowsAffected indica cuántas filas fueron modificadas por el UPDATE.
	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		// Si es 0, significa que no existe una sede con ese ID
		return c.Status(fiber.StatusNotFound).JSON(
			fiber.Map{"error": "Sede no encontrada"},
		)
	}

	// 5. Actualizar el ID dentro del struct para enviarlo completo en la respuesta.
	//    Convertimos el ID (string de la URL) a int y luego a uint para guardarlo en el struct.
	idInt, _ := strconv.Atoi(id) // Atoi convierte string → int
	sede.IdSede = uint(idInt)    // guardamos el ID correcto dentro de sede

	// 6. Devolver la sede actualizada al cliente.
	//    Fiber responde automáticamente con status 200 OK.
	return c.JSON(sede)
}

// DeleteSede sirve para eliminar una sede según su ID.
// El ID llega como parámetro en la URL (por ejemplo: /sedes/3)
// No necesita body ni JSON, solo el ID para identificar qué sede borrar.
func DeleteSede(c *fiber.Ctx) error { // c es el contexto de la petición HTTP

	// 1. Obtener el ID desde la URL.
	//    Este ID identifica qué sede queremos eliminar.
	id := c.Params("id")

	// 2. Ejecutar la consulta SQL DELETE.
	//    - Eliminamos la sede cuyo id_sede coincida con el ID recibido.
	result, err := database.DB.Exec(
		"DELETE FROM Sedes WHERE id_sede = ?",
		id,
	)
	if err != nil {
		// Si falla la consulta, devolvemos error 500 (Internal Server Error)
		return c.Status(fiber.StatusInternalServerError).JSON(
			fiber.Map{"error": "Error al eliminar la sede"},
		)
	}

	// 3. Verificar si realmente se eliminó alguna fila.
	//    RowsAffected indica cuántas filas fueron eliminadas por el DELETE.
	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		// Si es 0, significa que no existe una sede con ese ID
		return c.Status(fiber.StatusNotFound).JSON(
			fiber.Map{"error": "Sede no encontrada"},
		)
	}

	// 4. Devolver una respuesta indicando que la sede fue eliminada.
	//    Puedes devolver un mensaje o un estado 204 (sin contenido).
	return c.JSON(
		fiber.Map{"message": "Sede eliminada correctamente"},
	)
}
