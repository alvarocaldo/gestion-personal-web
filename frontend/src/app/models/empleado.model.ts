export interface Departamento {
  id: number;
  nombre: string;
  descripcion?: string | null;
}

export interface Cargo {
  id: number;
  nombre: string;
  salario_base: number | string;
}

export interface Empleado {
  id: number;
  dni: string;
  nombres: string;
  apellidos: string;
  email: string;
  telefono?: string | null;
  fecha_ingreso: string;
  departamento_id: number;
  cargo_id: number;
  activo: boolean;
  departamento_nombre?: string | null;
  cargo_nombre?: string | null;
}

export interface EmpleadoPayload {
  dni: string;
  nombres: string;
  apellidos: string;
  email: string;
  telefono?: string | null;
  fecha_ingreso: string;
  departamento_id: number;
  cargo_id: number;
  activo: boolean;
}
