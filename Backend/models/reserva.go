package models

type Reserva struct {
	IdReserva        uint   `json:"id_reserva"`
	IdUsuario        uint   `json:"id_usuario"`
	IdSala           uint   `json:"id_sala"`
	FechaReserva     string `json:"fecha_reserva"`
	HoraInicio       string `json:"hora_inicio"`
	HoraFin          string `json:"hora_fin"`
	Duracion         string `json:"duracion"`
	NumeroAsistentes uint   `json:"numero_asistentes"`
	Motivo           string `json:"motivo"`
	Estado           string `json:"estado"`
}
