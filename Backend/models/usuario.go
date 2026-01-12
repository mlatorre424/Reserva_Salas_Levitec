package models

type Usuario struct {
	IdUsuario     uint   `json:"id_usuario"`
	NombreUsuario string `json:"nombre_apellido"`
	Contraseña    string `json:"contraseña"`
	Email         string `json:"email"`
	Departamento  string `json:"departamento"`
}
