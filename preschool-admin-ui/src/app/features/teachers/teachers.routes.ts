import { Routes } from '@angular/router';
import { roleGuard } from '../../core/guards/role.guard';
import { RoleName } from '../../core/enums/role-name.enum';

const ADMIN_ONLY = [RoleName.SuperAdmin, RoleName.PreschoolAdmin];

export const TEACHERS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./teachers-list/teachers-list.component').then((m) => m.TeachersListComponent),
    title: 'Teachers | Preschool Admin Portal',
  },
  {
    path: 'new',
    canActivate: [roleGuard(ADMIN_ONLY)],
    loadComponent: () => import('./teacher-form/teacher-form.component').then((m) => m.TeacherFormComponent),
    title: 'Add Teacher | Preschool Admin Portal',
  },
  {
    path: ':id/edit',
    canActivate: [roleGuard(ADMIN_ONLY)],
    loadComponent: () => import('./teacher-form/teacher-form.component').then((m) => m.TeacherFormComponent),
    title: 'Edit Teacher | Preschool Admin Portal',
  },
];
