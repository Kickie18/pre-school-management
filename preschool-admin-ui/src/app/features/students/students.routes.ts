import { Routes } from '@angular/router';
import { roleGuard } from '../../core/guards/role.guard';
import { RoleName } from '../../core/enums/role-name.enum';

export const STUDENTS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./students-list/students-list.component').then((m) => m.StudentsListComponent),
    title: 'Students | Kridashala Pre school app',
  },
  {
    path: 'new',
    canActivate: [roleGuard([RoleName.SuperAdmin, RoleName.PreschoolAdmin, RoleName.Teacher])],
    loadComponent: () => import('./student-form/student-form.component').then((m) => m.StudentFormComponent),
    title: 'Add Student | Kridashala Pre school app',
  },
  {
    path: ':id/edit',
    canActivate: [roleGuard([RoleName.SuperAdmin, RoleName.PreschoolAdmin, RoleName.Teacher])],
    loadComponent: () => import('./student-form/student-form.component').then((m) => m.StudentFormComponent),
    title: 'Edit Student | Kridashala Pre school app',
  },
];
