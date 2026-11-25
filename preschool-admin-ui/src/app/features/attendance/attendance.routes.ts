import { Routes } from '@angular/router';
import { roleGuard } from '../../core/guards/role.guard';
import { RoleName } from '../../core/enums/role-name.enum';

const CAN_EDIT = [RoleName.SuperAdmin, RoleName.PreschoolAdmin, RoleName.Teacher];

export const ATTENDANCE_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./attendance-list/attendance-list.component').then((m) => m.AttendanceListComponent),
    title: 'Attendance | Kridashala Pre school app',
  },
  {
    path: 'new',
    canActivate: [roleGuard(CAN_EDIT)],
    loadComponent: () => import('./attendance-form/attendance-form.component').then((m) => m.AttendanceFormComponent),
    title: 'Add Attendance | Kridashala Pre school app',
  },
  {
    path: 'mark',
    canActivate: [roleGuard(CAN_EDIT)],
    loadComponent: () => import('./attendance-mark/attendance-mark.component').then((m) => m.AttendanceMarkComponent),
    title: 'Take Attendance | Kridashala Pre school app',
  },
  {
    path: ':id/edit',
    canActivate: [roleGuard(CAN_EDIT)],
    loadComponent: () => import('./attendance-form/attendance-form.component').then((m) => m.AttendanceFormComponent),
    title: 'Edit Attendance | Kridashala Pre school app',
  },
];
