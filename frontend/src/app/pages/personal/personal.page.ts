import { isPlatformBrowser } from '@angular/common';
import { Component, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { form, FormField, required, email, minLength, maxLength } from '@angular/forms/signals';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { EmpleadoService } from '../../services/empleado.service';
import { Cargo, Departamento, Empleado, EmpleadoPayload } from '../../models/empleado.model';

interface EmpleadoFormModel {
  dni: string;
  nombres: string;
  apellidos: string;
  email: string;
  telefono: string;
  fecha_ingreso: string;
  departamento_id: string;
  cargo_id: string;
  activo: string;
}

function createEmptyEmpleadoModel(): EmpleadoFormModel {
  return {
    dni: '',
    nombres: '',
    apellidos: '',
    email: '',
    telefono: '',
    fecha_ingreso: '',
    departamento_id: '',
    cargo_id: '',
    activo: 'true',
  };
}

@Component({
  selector: 'app-personal-page',
  imports: [FormField],
  templateUrl: './personal.page.html',
  styleUrl: './personal.page.css',
})
export class PersonalPage {
  private readonly empleadoService = inject(EmpleadoService);
  private readonly platformId = inject(PLATFORM_ID);
  readonly authService = inject(AuthService);

  readonly empleados = signal<Empleado[]>([]);
  readonly departamentos = signal<Departamento[]>([]);
  readonly cargos = signal<Cargo[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');

  readonly searchTerm = signal('');
  readonly showModal = signal(false);
  readonly editingEmpleado = signal<Empleado | null>(null);

  readonly filteredEmpleados = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    const items = this.empleados();
    if (!term) {
      return items;
    }

    return items.filter((empleado) => {
      const fullName = `${empleado.nombres} ${empleado.apellidos}`.toLowerCase();
      return (
        fullName.includes(term) ||
        empleado.nombres.toLowerCase().includes(term) ||
        empleado.apellidos.toLowerCase().includes(term) ||
        empleado.dni.toLowerCase().includes(term)
      );
    });
  });

  readonly empleadoModel = signal<EmpleadoFormModel>(createEmptyEmpleadoModel());

  readonly empleadoForm = form(this.empleadoModel, (p) => {
    required(p.dni);
    minLength(p.dni, 8);
    maxLength(p.dni, 8);
    required(p.nombres);
    required(p.apellidos);
    required(p.email);
    email(p.email);
    required(p.fecha_ingreso);
    required(p.departamento_id);
    required(p.cargo_id);
  });

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      this.loadData();
    } else {
      this.loading.set(false);
    }
  }

  loadData(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    forkJoin({
      empleados: this.empleadoService.getEmpleados(),
      departamentos: this.empleadoService.getDepartamentos(),
      cargos: this.empleadoService.getCargos(),
    }).subscribe({
      next: ({ empleados, departamentos, cargos }) => {
        this.empleados.set(empleados);
        this.departamentos.set(departamentos);
        this.cargos.set(cargos);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.errorMessage.set(this.getErrorMessage(error, 'No se pudieron cargar los datos.'));
      },
    });
  }

  onSearch(value: string): void {
    this.searchTerm.set(value);
  }

  openCreateModal(): void {
    this.editingEmpleado.set(null);
    this.successMessage.set('');
    this.errorMessage.set('');
    this.empleadoModel.set(createEmptyEmpleadoModel());
    this.markEmpleadoFormUntouched();
    this.showModal.set(true);
  }

  openEditModal(empleado: Empleado): void {
    this.editingEmpleado.set(empleado);
    this.successMessage.set('');
    this.errorMessage.set('');
    this.empleadoModel.set({
      dni: empleado.dni,
      nombres: empleado.nombres,
      apellidos: empleado.apellidos,
      email: empleado.email,
      telefono: empleado.telefono ?? '',
      fecha_ingreso: this.toDateInputValue(empleado.fecha_ingreso),
      departamento_id: String(empleado.departamento_id),
      cargo_id: String(empleado.cargo_id),
      activo: String(empleado.activo),
    });
    this.markEmpleadoFormUntouched();
    this.showModal.set(true);
  }

  closeModal(): void {
    if (this.saving()) {
      return;
    }
    this.showModal.set(false);
    this.editingEmpleado.set(null);
  }

  saveEmpleado(): void {
    this.errorMessage.set('');
    this.successMessage.set('');

    if (this.empleadoForm().invalid()) {
      this.markEmpleadoFormTouched();
      return;
    }

    const payload = this.buildPayload();
    const current = this.editingEmpleado();
    this.saving.set(true);

    const request$ = current
      ? this.empleadoService.updateEmpleado(current.id, payload)
      : this.empleadoService.createEmpleado(payload);

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.showModal.set(false);
        this.editingEmpleado.set(null);
        this.successMessage.set(current ? 'Empleado actualizado correctamente.' : 'Empleado creado correctamente.');
        this.refreshEmpleados();
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.errorMessage.set(this.getErrorMessage(error, 'No se pudo guardar el empleado.'));
      },
    });
  }

  deleteEmpleado(empleado: Empleado): void {
    const confirmed = window.confirm(
      `¿Seguro que deseas eliminar a ${empleado.nombres} ${empleado.apellidos} (DNI: ${empleado.dni})? Esta acción no se puede deshacer.`
    );

    if (!confirmed) {
      return;
    }

    this.errorMessage.set('');
    this.successMessage.set('');

    this.empleadoService.deleteEmpleado(empleado.id).subscribe({
      next: () => {
        this.successMessage.set('Empleado eliminado correctamente.');
        this.refreshEmpleados();
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.getErrorMessage(error, 'No se pudo eliminar el empleado.'));
      },
    });
  }

  logout(): void {
    this.authService.logout();
  }

  private markEmpleadoFormTouched(): void {
    this.empleadoForm.dni().markAsTouched();
    this.empleadoForm.nombres().markAsTouched();
    this.empleadoForm.apellidos().markAsTouched();
    this.empleadoForm.email().markAsTouched();
    this.empleadoForm.telefono().markAsTouched();
    this.empleadoForm.fecha_ingreso().markAsTouched();
    this.empleadoForm.departamento_id().markAsTouched();
    this.empleadoForm.cargo_id().markAsTouched();
    this.empleadoForm.activo().markAsTouched();
  }

  private markEmpleadoFormUntouched(): void {
    const fields = [
      this.empleadoForm.dni,
      this.empleadoForm.nombres,
      this.empleadoForm.apellidos,
      this.empleadoForm.email,
      this.empleadoForm.telefono,
      this.empleadoForm.fecha_ingreso,
      this.empleadoForm.departamento_id,
      this.empleadoForm.cargo_id,
      this.empleadoForm.activo,
    ] as const;

    for (const field of fields) {
      const state = field() as unknown as { markAsUntouched?: () => void };
      if (typeof state.markAsUntouched === 'function') {
        state.markAsUntouched();
      }
    }
  }

  get modalTitle(): string {
    return this.editingEmpleado() ? 'Editar empleado' : 'Nuevo empleado';
  }

  private refreshEmpleados(): void {
    this.empleadoService.getEmpleados().subscribe({
      next: (empleados) => this.empleados.set(empleados),
      error: (error: unknown) => {
        this.errorMessage.set(this.getErrorMessage(error, 'No se pudo actualizar la lista de empleados.'));
      },
    });
  }

  private buildPayload(): EmpleadoPayload {
    const value = this.empleadoModel();
    const telefono = value.telefono.trim();
    return {
      dni: value.dni.trim(),
      nombres: value.nombres.trim(),
      apellidos: value.apellidos.trim(),
      email: value.email.trim(),
      telefono: telefono ? telefono : null,
      fecha_ingreso: value.fecha_ingreso,
      departamento_id: Number(value.departamento_id),
      cargo_id: Number(value.cargo_id),
      activo: value.activo === 'true',
    };
  }

  private toDateInputValue(value: string): string {
    if (!value) {
      return '';
    }
    return value.slice(0, 10);
  }

  private getErrorMessage(error: unknown, fallback: string): string {
    if (typeof error === 'object' && error !== null && 'status' in error) {
      const status = (error as { status?: number }).status;
      if (status === 0) {
        return 'No se pudo conectar con el servidor. Verifica que el backend esté en ejecución.';
      }
      if (status === 401) {
        return 'Tu sesión expiró. Inicia sesión nuevamente.';
      }
    }

    if (
      typeof error === 'object' &&
      error !== null &&
      'error' in error &&
      typeof (error as { error?: { detail?: string } }).error?.detail === 'string'
    ) {
      return (error as { error: { detail: string } }).error.detail;
    }

    return fallback;
  }
}
