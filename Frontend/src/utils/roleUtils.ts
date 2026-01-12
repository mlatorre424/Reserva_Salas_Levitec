// utils/roleUtils.ts
// Utilidades para verificar permisos del usuario

import type { Usuario } from "../types/Usuario";

/**
 * Verifica si el usuario es administrador de una sede específica
 * @param usuario - Usuario logueado
 * @param idSede - ID de la sede a verificar
 * @returns true si es superAdmin o tiene rol "Administrador" en esa sede
 */
export const isAdminOfSede = (
  usuario: Usuario | null,
  idSede: number
): boolean => {
  if (!usuario) return false;

  // SuperAdmin tiene acceso total a todas las sedes
  if (usuario.rolGlobal === "superAdmin") {
    return true;
  }

  // Verificar si tiene rol "Administrador" en esta sede específica
  if (usuario.rolesPorSede && Array.isArray(usuario.rolesPorSede)) {
    return usuario.rolesPorSede.some(
      (rol) => rol.id_sede === idSede && rol.nombre_rol === "Administrador"
    );
  }

  return false;
};

/**
 * Verifica si el usuario tiene un rol específico en una sede
 * @param usuario - Usuario logueado
 * @param idSede - ID de la sede
 * @param rolNombre - Nombre del rol a verificar
 * @returns true si tiene ese rol en la sede
 */
export const hasRoleInSede = (
  usuario: Usuario | null,
  idSede: number,
  rolNombre: string
): boolean => {
  if (!usuario) return false;

  // SuperAdmin siempre tiene acceso
  if (usuario.rolGlobal === "superAdmin") {
    return true;
  }

  if (usuario.rolesPorSede && Array.isArray(usuario.rolesPorSede)) {
    return usuario.rolesPorSede.some(
      (rol) => rol.id_sede === idSede && rol.nombre_rol === rolNombre
    );
  }

  return false;
};

/**
 * Verifica si el usuario puede editar/eliminar una reserva
 * Puede hacerlo si es admin de la sede O si es el creador de la reserva
 * @param usuario - Usuario logueado
 * @param idSede - ID de la sede
 * @param idUsuarioReserva - ID del usuario que creó la reserva
 * @returns true si puede modificar la reserva
 */
export const canModifyReserva = (
  usuario: Usuario | null,
  idSede: number,
  idUsuarioReserva: number
): boolean => {
  if (!usuario) return false;

  // 1. Es admin de la sede → puede modificar cualquier reserva
  if (isAdminOfSede(usuario, idSede)) {
    return true;
  }

  // 2. Es el creador de la reserva → puede modificar su propia reserva
  if (usuario.id_usuario === idUsuarioReserva) {
    return true;
  }

  // No cumple ninguna condición
  return false;
};
