import { Routes } from '@angular/router';
import { roleGuard } from '../../core/guards/role.guard';
import { RoleName } from '../../core/enums/role-name.enum';

export const STUDENTS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./students-list/students-list.component').then((m) => m.StudentsListComponent),
    title: 'Students | Preschool Admin Portal',
  },
  {
    path: 'new',
    canActivate: [roleGuard([RoleName.SuperAdmin, RoleName.PreschoolAdmin, RoleName.Teacher])],
    loadComponent: () => import('./student-form/student-form.component').then((m) => m.StudentFormComponent),
    title: 'Add Student | Preschool Admin Portal',
  },
  {
    path: ':id/edit',
    canActivate: [roleGuard([RoleName.SuperAdmin, RoleName.PreschoolAdmin, RoleName.Teacher])],
    loadComponent: () => import('./student-form/student-form.component').then((m) => m.StudentFormComponent),
    title: 'Edit Student | Preschool Admin Portal',
  },
];
