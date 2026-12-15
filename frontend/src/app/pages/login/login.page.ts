import { Component, inject, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login-page',
  imports: [FormField, RouterLink],
  templateUrl: './login.page.html',
  styleUrl: './login.page.css',
})
export class LoginPage {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly loading = signal(false);
  readonly errorMessage = signal('');

  readonly loginModel = signal({
    username: '',
    password: '',
  });

  readonly loginForm = form(this.loginModel, (p) => {
    required(p.username);
    required(p.password);
  });

  submit(): void {
    this.errorMessage.set('');

    if (this.loginForm().invalid()) {
      this.loginForm.username().markAsTouched();
      this.loginForm.password().markAsTouched();
      return;
    }

    this.loading.set(true);
    this.authService.login(this.loginModel()).subscribe({
      next: () => {
        this.loading.set(false);
        void this.router.navigate(['/personal']);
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
      if (status === 401) {
        return 'Usuario o contraseña incorrectos.';
      }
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

    return 'Ocurrió un error al iniciar sesión. Inténtalo nuevamente.';
  }
}
