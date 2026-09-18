import { Injectable, computed, inject } from '@angular/core';
import { AuthService } from '../../core/services/auth.service';

/** Thin facade exposing auth state/actions to components (keeps components decoupled from AuthService internals). */
@Injectable({ providedIn: 'root' })
export class AuthFacade {
  private readonly auth = inject(AuthService);

  readonly currentUser = this.auth.currentUser;
  readonly isAuthenticated = this.auth.isAuthenticated;
  readonly roleName = computed(() => this.auth.roleName());

  login = this.auth.login.bind(this.auth);
  logout = this.auth.logout.bind(this.auth);
  hasRole = this.auth.hasRole.bind(this.auth);
}
