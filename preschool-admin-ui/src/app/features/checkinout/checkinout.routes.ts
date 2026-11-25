import { Routes } from '@angular/router';
import { roleGuard } from '../../core/guards/role.guard';
import { RoleName } from '../../core/enums/role-name.enum';

const CAN_EDIT = [RoleName.SuperAdmin, RoleName.PreschoolAdmin, RoleName.Teacher];

export const CHECKINOUT_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./checkinout-list/checkinout-list.component').then((m) => m.CheckInOutListComponent),
    title: 'Check-In/Out | Kridashala Pre school app',
  },
  {
    path: 'new',
    canActivate: [roleGuard(CAN_EDIT)],
    loadComponent: () => import('./checkinout-form/checkinout-form.component').then((m) => m.CheckInOutFormComponent),
    title: 'Add Check-In/Out | Kridashala Pre school app',
  },
  {
    path: ':id/edit',
    canActivate: [roleGuard(CAN_EDIT)],
    loadComponent: () => import('./checkinout-form/checkinout-form.component').then((m) => m.CheckInOutFormComponent),
    title: 'Edit Check-In/Out | Kridashala Pre school app',
  },
];
