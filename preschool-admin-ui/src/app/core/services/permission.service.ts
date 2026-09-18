import { Injectable, inject } from '@angular/core';
import { AuthService } from './auth.service';

/** Authorization helper used by the PermissionDirective and route guards. */
@Injectable({ providedIn: 'root' })
export class PermissionService {
  private readonly auth = inject(AuthService);

  hasAnyRole(roles: string[]): boolean {
    if (!roles?.length) return true;
    return this.auth.hasRole(...roles);
  }
}
