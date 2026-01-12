export interface Asistente {
  id_reserva_asistente?: number;
  id_reserva: number;
  id_usuario: number;
  estado_asistencia: "Pendiente" | "Confirmado" | "Rechazado";
  fecha_invitacion?: string;
  fecha_respuesta?: string;
  token?: string;
  nombre_apellido?: string;
  email?: string;
}

// NUEVO: Tipo para la página de confirmación
export interface AsistenteDetalle extends Asistente {
  fecha_reserva: string;
  hora_inicio: string;
  hora_fin: string;
  motivo: string;
  nombre_sala: string;
  nombre_organizador: string;
}
