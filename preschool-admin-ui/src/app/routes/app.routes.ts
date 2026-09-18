import { Routes } from '@angular/router';
import { authGuard } from '../core/guards/auth.guard';
import { roleGuard } from '../core/guards/role.guard';
import { RoleName } from '../core/enums/role-name.enum';

export const routes: Routes = [
  {
    path: 'auth',
    loadChildren: () => import('../features/auth/auth.routes').then((m) => m.AUTH_ROUTES),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('../shared/layouts/shell-layout/shell-layout.component').then((m) => m.ShellLayoutComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        data: { preload: true },
        loadChildren: () => import('../features/dashboard/dashboard.routes').then((m) => m.DASHBOARD_ROUTES),
      },
      {
        path: 'schools',
        canActivate: [roleGuard([RoleName.SuperAdmin, RoleName.PreschoolAdmin])],
        loadChildren: () => import('../features/schools/schools.routes').then((m) => m.SCHOOLS_ROUTES),
      },
      {
        path: 'teachers',
        canActivate: [roleGuard([RoleName.SuperAdmin, RoleName.PreschoolAdmin])],
        loadChildren: () => import('../features/teachers/teachers.routes').then((m) => m.TEACHERS_ROUTES),
      },
      {
        path: 'parents',
        canActivate: [roleGuard([RoleName.SuperAdmin, RoleName.PreschoolAdmin])],
        loadChildren: () => import('../features/parents/parents.routes').then((m) => m.PARENTS_ROUTES),
      },
      {
        path: 'classrooms',
        data: { preload: true },
        loadChildren: () => import('../features/classrooms/classrooms.routes').then((m) => m.CLASSROOMS_ROUTES),
      },
      {
        path: 'students',
        data: { preload: true },
        loadChildren: () => import('../features/students/students.routes').then((m) => m.STUDENTS_ROUTES),
      },
      {
        path: 'attendance',
        loadChildren: () => import('../features/attendance/attendance.routes').then((m) => m.ATTENDANCE_ROUTES),
      },
      {
        path: 'checkinout',
        loadChildren: () => import('../features/checkinout/checkinout.routes').then((m) => m.CHECKINOUT_ROUTES),
      },
      {
        path: 'fee-structures',
        canActivate: [roleGuard([RoleName.SuperAdmin, RoleName.PreschoolAdmin])],
        loadChildren: () =>
          import('../features/fee-structures/fee-structures.routes').then((m) => m.FEE_STRUCTURES_ROUTES),
      },
      {
        path: 'payments',
        canActivate: [roleGuard([RoleName.SuperAdmin, RoleName.PreschoolAdmin])],
        loadChildren: () =>
          import('../features/payments/payments.routes').then((m) => m.PAYMENTS_ROUTES),
      },
      {
        path: 'settings',
        loadChildren: () => import('../features/settings/settings.routes').then((m) => m.SETTINGS_ROUTES),
      },
    ],
  },
  {
    path: '404',
    loadComponent: () =>
      import('../shared/layouts/page-not-found/page-not-found.component').then((m) => m.PageNotFoundComponent),
    title: 'Page Not Found',
  },
  { path: '**', redirectTo: '404' },
];
