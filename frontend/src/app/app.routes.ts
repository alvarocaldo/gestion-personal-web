import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'personal',
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./pages/login/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'register',
    loadComponent: () =>
      import('./pages/register/register.page').then((m) => m.RegisterPage),
  },
  {
    path: 'personal',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/personal/personal.page').then((m) => m.PersonalPage),
  },
  {
    path: '**',
    redirectTo: 'personal',
  },
];
