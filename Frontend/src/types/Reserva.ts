import type { Asistente } from "./Asistente";

export interface Reserva {
  id_reserva: number;
  id_usuario: number;
  id_sala: number;
  fecha_reserva: string;
  hora_inicio: string;
  hora_fin: string;
  duracion?: string; // Opcional - generada automáticamente en la BD
  numero_asistentes: number;
  motivo: string;
  estado: string;
}

export interface ReservaConAsistentes extends Reserva {
  asistentes: Asistente[];
}
