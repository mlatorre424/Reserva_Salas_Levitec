package models

type Asistente struct {
	IdReservaAsistente uint   `json:"id_reserva_asistente"`
	IdReserva          uint   `json:"id_reserva"`
	IdUsuario          uint   `json:"id_usuario"`
	EstadoAsistencia   string `json:"estado_asistencia"`
	FechaInvitacion    string `json:"fecha_invitacion"`
	FechaRespuesta     string `json:"fecha_respuesta"`
	Token              string `json:"token,omitempty"` // NUEVO: Token para confirmación por email
	// Campos adicionales del usuario para el JOIN
	NombreApellido string `json:"nombre_apellido,omitempty"`
	Email          string `json:"email,omitempty"`
}

// AsistenteDetalle incluye también datos de la reserva (para la página de confirmación)
type AsistenteDetalle struct {
	Asistente
	// Datos de la reserva
	FechaReserva      string `json:"fecha_reserva"`
	HoraInicio        string `json:"hora_inicio"`
	HoraFin           string `json:"hora_fin"`
	Motivo            string `json:"motivo"`
	NombreSala        string `json:"nombre_sala"`
	NombreOrganizador string `json:"nombre_organizador"`
}