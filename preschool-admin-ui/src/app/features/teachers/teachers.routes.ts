import { Routes } from '@angular/router';
import { roleGuard } from '../../core/guards/role.guard';
import { RoleName } from '../../core/enums/role-name.enum';

const ADMIN_ONLY = [RoleName.SuperAdmin, RoleName.PreschoolAdmin];

export const TEACHERS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./teachers-list/teachers-list.component').then((m) => m.TeachersListComponent),
    title: 'Teachers | Kridashala Pre school app',
  },
  {
    path: 'new',
    canActivate: [roleGuard(ADMIN_ONLY)],
    loadComponent: () => import('./teacher-form/teacher-form.component').then((m) => m.TeacherFormComponent),
    title: 'Add Teacher | Kridashala Pre school app',
  },
  {
    path: ':id/edit',
    canActivate: [roleGuard(ADMIN_ONLY)],
    loadComponent: () => import('./teacher-form/teacher-form.component').then((m) => m.TeacherFormComponent),
    title: 'Edit Teacher | Kridashala Pre school app',
  },
];
