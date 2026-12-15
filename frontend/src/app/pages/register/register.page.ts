import { Component, inject, signal } from '@angular/core';
import { form, FormField, required, email, minLength } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-register-page',
  imports: [FormField, RouterLink],
  templateUrl: './register.page.html',
  styleUrl: './register.page.css',
})
export class RegisterPage {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly loading = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');

  readonly registerModel = signal({
    username: '',
    email: '',
    password: '',
  });

  readonly registerForm = form(this.registerModel, (p) => {
    required(p.username);
    minLength(p.username, 3);
    required(p.email);
    email(p.email);
    required(p.password);
    minLength(p.password, 6);
  });

  submit(): void {
    this.errorMessage.set('');
    this.successMessage.set('');

    if (this.registerForm().invalid()) {
      this.registerForm.username().markAsTouched();
      this.registerForm.email().markAsTouched();
      this.registerForm.password().markAsTouched();
      return;
    }

    this.loading.set(true);
    this.authService.register(this.registerModel()).subscribe({
      next: () => {
        this.loading.set(false);
        this.successMessage.set('Cuenta creada correctamente. Redirigiendo al inicio de sesión...');
        setTimeout(() => {
          void this.router.navigate(['/login']);
        }, 1200);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.errorMessage.set(this.getErrorMessage(error));
      },
    });
  }

  private getErrorMessage(error: unknown): string {
    if (typeof error === 'object' && error !== null && 'status' in error) {
      const status = (error as { status?: number }).status;
      if (status === 0) {
        return 'No se pudo conectar con el servidor. Verifica que el backend esté en ejecución.';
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

    return 'No se pudo completar el registro. Inténtalo nuevamente.';
  }
}
