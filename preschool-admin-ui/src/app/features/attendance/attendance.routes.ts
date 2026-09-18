import { Routes } from '@angular/router';
import { roleGuard } from '../../core/guards/role.guard';
import { RoleName } from '../../core/enums/role-name.enum';

const CAN_EDIT = [RoleName.SuperAdmin, RoleName.PreschoolAdmin, RoleName.Teacher];

export const ATTENDANCE_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./attendance-list/attendance-list.component').then((m) => m.AttendanceListComponent),
    title: 'Attendance | Preschool Admin Portal',
  },
  {
    path: 'new',
    canActivate: [roleGuard(CAN_EDIT)],
    loadComponent: () => import('./attendance-form/attendance-form.component').then((m) => m.AttendanceFormComponent),
    title: 'Add Attendance | Preschool Admin Portal',
  },
  {
    path: 'mark',
    canActivate: [roleGuard(CAN_EDIT)],
    loadComponent: () => import('./attendance-mark/attendance-mark.component').then((m) => m.AttendanceMarkComponent),
    title: 'Take Attendance | Preschool Admin Portal',
  },
  {
    path: ':id/edit',
    canActivate: [roleGuard(CAN_EDIT)],
    loadComponent: () => import('./attendance-form/attendance-form.component').then((m) => m.AttendanceFormComponent),
    title: 'Edit Attendance | Preschool Admin Portal',
  },
];
