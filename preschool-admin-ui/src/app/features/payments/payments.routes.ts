import { Routes } from '@angular/router';
import { roleGuard } from '../../core/guards/role.guard';
import { RoleName } from '../../core/enums/role-name.enum';

const CAN_EDIT = [RoleName.SuperAdmin, RoleName.PreschoolAdmin];

export const PAYMENTS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./payments-list/payments-list.component').then((m) => m.PaymentsListComponent),
    title: 'Payments | Kridashala Pre school app',
  },
  {
    path: 'new',
    canActivate: [roleGuard(CAN_EDIT)],
    loadComponent: () =>
      import('./payment-form/payment-form.component').then((m) => m.PaymentFormComponent),
    title: 'Record Payment | Kridashala Pre school app',
  },
  {
    path: ':id/edit',
    canActivate: [roleGuard(CAN_EDIT)],
    loadComponent: () =>
      import('./payment-form/payment-form.component').then((m) => m.PaymentFormComponent),
    title: 'Edit Payment | Kridashala Pre school app',
  },
];
