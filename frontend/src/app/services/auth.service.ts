import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, of, tap } from 'rxjs';
import { AuthResponse, LoginRequest, RegisterRequest, Usuario } from '../models/auth.model';

const TOKEN_KEY = 'gp_token';
const USER_KEY = 'gp_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly apiUrl = 'http://localhost:8000';

  readonly currentUser = signal<Usuario | null>(this.readUserFromStorage());
  readonly isAuthenticated = computed(() => !!this.currentUser() && !!this.getToken());

  private isBrowser(): boolean {
    return isPlatformBrowser(this.platformId);
  }

  private readUserFromStorage(): Usuario | null {
    if (!this.isBrowser()) {
      return null;
    }

    const raw = localStorage.getItem(USER_KEY);
    if (!raw) {
      return null;
    }

    try {
      return JSON.parse(raw) as Usuario;
    } catch {
      return null;
    }
  }

  getToken(): string | null {
    if (!this.isBrowser()) {
      return null;
    }
    return localStorage.getItem(TOKEN_KEY);
  }

  getUser(): Usuario | null {
    return this.currentUser();
  }

  isLoggedIn(): boolean {
    return this.isBrowser() && !!localStorage.getItem(TOKEN_KEY);
  }

  login(payload: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/auth/login`, payload).pipe(
      tap((response) => this.setSession(response))
    );
  }

  register(payload: RegisterRequest): Observable<Usuario> {
    return this.http.post<Usuario>(`${this.apiUrl}/auth/register`, payload);
  }

  logout(): void {
    const token = this.getToken();
    const clearAndRedirect = () => {
      this.clearSession();
      void this.router.navigate(['/login']);
    };

    if (!token) {
      clearAndRedirect();
      return;
    }

    this.http
      .post(`${this.apiUrl}/auth/logout`, {})
      .pipe(
        catchError(() => of(null)),
        finalize(() => clearAndRedirect())
      )
      .subscribe();
  }

  private setSession(response: AuthResponse): void {
    if (this.isBrowser()) {
      localStorage.setItem(TOKEN_KEY, response.access_token);
      localStorage.setItem(USER_KEY, JSON.stringify(response.user));
    }
    this.currentUser.set(response.user);
  }

  private clearSession(): void {
    if (this.isBrowser()) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    }
    this.currentUser.set(null);
  }
}
