package models // Package models contiene todas las estructuras de datos (entidades)
// que representan las tablas de la base de datos

// Sede representa la tabla "Sedes" de la base de datos
// En Go, los structs son como las clases/POJOs en Java

type Sede struct {
	IdSede uint `json:"id_sede"` //mayuscula para que sea exportada/publico (visible fuera del paquete) para json por ejemplo
	// el tag json:"id_sede" indica cómo se llamará este campo en formato JSON ,es decir, en la bd
	// es decir, indica el nombre del campo cuando se convierte a JSON o se recibe desde JSON (convertir struc a JSON)

	Nombre    string `json:"nombre"`
	Ubicacion string `json:"ubicacion"`
}
