export interface Usuario {
  id_usuario: number;
  nombre_apellido: string;
  contraseña: string;
  email: string;
  departamento: string;
  rol?: string;
  id_rol?: number;
  rolGlobal?: string;
  rolesPorSede?: RolPorSede[];
}
// Interface para los roles por sede que vienen del backend
export interface RolPorSede {
  id_sede: number;
  nombre_rol: string;
}
