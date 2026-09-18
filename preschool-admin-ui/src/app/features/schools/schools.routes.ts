import { Routes } from '@angular/router';
import { roleGuard } from '../../core/guards/role.guard';
import { RoleName } from '../../core/enums/role-name.enum';

const ADMIN_ONLY = [RoleName.SuperAdmin, RoleName.PreschoolAdmin];

export const SCHOOLS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./schools-list/schools-list.component').then((m) => m.SchoolsListComponent),
    title: 'Schools | Preschool Admin Portal',
  },
  {
    path: 'new',
    canActivate: [roleGuard(ADMIN_ONLY)],
    loadComponent: () => import('./school-form/school-form.component').then((m) => m.SchoolFormComponent),
    title: 'Add School | Preschool Admin Portal',
  },
  {
    path: 'branches',
    loadComponent: () => import('./branches-list/branches-list.component').then((m) => m.BranchesListComponent),
    title: 'Branches | Preschool Admin Portal',
  },
  {
    path: 'branches/new',
    canActivate: [roleGuard(ADMIN_ONLY)],
    loadComponent: () => import('./branch-form/branch-form.component').then((m) => m.BranchFormComponent),
    title: 'Add Branch | Preschool Admin Portal',
  },
  {
    path: 'branches/:id/edit',
    canActivate: [roleGuard(ADMIN_ONLY)],
    loadComponent: () => import('./branch-form/branch-form.component').then((m) => m.BranchFormComponent),
    title: 'Edit Branch | Preschool Admin Portal',
  },
  {
    path: ':id/edit',
    canActivate: [roleGuard(ADMIN_ONLY)],
    loadComponent: () => import('./school-form/school-form.component').then((m) => m.SchoolFormComponent),
    title: 'Edit School | Preschool Admin Portal',
  },
];
