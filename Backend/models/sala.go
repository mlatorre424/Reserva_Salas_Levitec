package models

type Sala struct {
	IdSala     uint   `json:"id_sala"`
	NombreSala string `json:"nombre_sala"`
	Capacidad  uint   `json:"capacidad"`
	Sede       uint   `json:"id_sede"`
	Ubicacion  string `json:"ubicacion"`
}
