import { Routes } from '@angular/router';
import { roleGuard } from '../../core/guards/role.guard';
import { RoleName } from '../../core/enums/role-name.enum';

const CAN_EDIT = [RoleName.SuperAdmin, RoleName.PreschoolAdmin, RoleName.Teacher];

export const CLASSROOMS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./classrooms-list/classrooms-list.component').then((m) => m.ClassroomsListComponent),
    title: 'Classrooms | Kridashala Pre school app',
  },
  {
    path: 'new',
    canActivate: [roleGuard(CAN_EDIT)],
    loadComponent: () => import('./classroom-form/classroom-form.component').then((m) => m.ClassroomFormComponent),
    title: 'Add Classroom | Kridashala Pre school app',
  },
  {
    path: ':id/edit',
    canActivate: [roleGuard(CAN_EDIT)],
    loadComponent: () => import('./classroom-form/classroom-form.component').then((m) => m.ClassroomFormComponent),
    title: 'Edit Classroom | Kridashala Pre school app',
  },
];
