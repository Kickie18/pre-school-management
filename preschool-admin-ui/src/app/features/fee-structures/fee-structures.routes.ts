import { Routes } from '@angular/router';
import { roleGuard } from '../../core/guards/role.guard';
import { RoleName } from '../../core/enums/role-name.enum';

const CAN_EDIT = [RoleName.SuperAdmin, RoleName.PreschoolAdmin];

export const FEE_STRUCTURES_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./fee-structures-list/fee-structures-list.component').then((m) => m.FeeStructuresListComponent),
    title: 'Fee Structures | Kridashala Pre school app',
  },
  {
    path: 'new',
    canActivate: [roleGuard(CAN_EDIT)],
    loadComponent: () =>
      import('./fee-structure-form/fee-structure-form.component').then((m) => m.FeeStructureFormComponent),
    title: 'Add Fee Structure | Kridashala Pre school app',
  },
  {
    path: ':id/edit',
    canActivate: [roleGuard(CAN_EDIT)],
    loadComponent: () =>
      import('./fee-structure-form/fee-structure-form.component').then((m) => m.FeeStructureFormComponent),
    title: 'Edit Fee Structure | Kridashala Pre school app',
  },
];
