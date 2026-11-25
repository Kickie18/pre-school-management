import { Routes } from '@angular/router';
import { guestGuard } from '../../core/guards/guest.guard';

export const AUTH_ROUTES: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./login/login.component').then((m) => m.LoginComponent),
    title: 'Sign In | Kridashala Pre school app',
  },
  { path: '', pathMatch: 'full', redirectTo: 'login' },
];
