import { Routes } from '@angular/router';
import { roleGuard } from '../../core/guards/role.guard';
import { RoleName } from '../../core/enums/role-name.enum';

const ADMIN_ONLY = [RoleName.SuperAdmin, RoleName.PreschoolAdmin];

export const PARENTS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./parents-list/parents-list.component').then((m) => m.ParentsListComponent),
    title: 'Parents | Preschool Admin Portal',
  },
  {
    path: 'new',
    canActivate: [roleGuard(ADMIN_ONLY)],
    loadComponent: () => import('./parent-form/parent-form.component').then((m) => m.ParentFormComponent),
    title: 'Add Parent | Preschool Admin Portal',
  },
  {
    path: ':id/edit',
    canActivate: [roleGuard(ADMIN_ONLY)],
    loadComponent: () => import('./parent-form/parent-form.component').then((m) => m.ParentFormComponent),
    title: 'Edit Parent | Preschool Admin Portal',
  },
];
