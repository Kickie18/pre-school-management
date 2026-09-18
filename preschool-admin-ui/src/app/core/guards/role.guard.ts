import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { NotificationService } from '../services/notification.service';

/** Factory guard: `roleGuard(['SuperAdmin', 'PreschoolAdmin'])` restricts a route to given roles. */
export function roleGuard(allowedRoles: string[]): CanActivateFn {
  return () => {
    const auth = inject(AuthService);
    const router = inject(Router);
    const notifications = inject(NotificationService);

    if (auth.hasRole(...allowedRoles)) return true;

    notifications.warning('You do not have access to that section.');
    return router.createUrlTree(['/dashboard']);
  };
}
