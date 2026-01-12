export interface UsuarioCreate {
  nombre_apellido: string;
  contraseña: string;
  email: string;
  departamento: string;
  id_sede?: number; // ← SOLO para el backend / middleware
}
