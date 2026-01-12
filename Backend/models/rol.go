package models

type Rol struct {
	IdRol     uint   `json:"id_rol"`
	Nombrerol string `json:"nombre_rol"`
	IdUsuario uint   `json:"id_usuario"`
	IdSede    uint   `json:"id_sede"`
}
