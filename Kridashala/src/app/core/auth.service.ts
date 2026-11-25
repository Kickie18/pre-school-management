import { Injectable, computed, inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

export interface SessionUser { name: string; mobile: string; role: 'school' | 'family'; }

const KEY = 'kriyo.session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly user = signal<SessionUser | null>(this.restore());
  readonly isLoggedIn = computed(() => !!this.user());

  /** Demo auth: any 10-digit mobile + password of 4+ chars, or OTP 1234. */
  login(mobile: string, secret: string, role: SessionUser['role'], viaOtp = false): string | null {
    if (!/^\d{10}$/.test(mobile)) return 'Please enter a valid 10-digit mobile number';
    if (viaOtp ? secret !== '1234' : secret.length < 4) return viaOtp ? 'Invalid OTP. Use 1234 for the demo.' : 'Password must be at least 4 characters';
    const registered = this.registered()[mobile];
    const u: SessionUser = { name: registered ?? 'Anitha', mobile, role };
    localStorage.setItem(KEY, JSON.stringify(u));
    this.user.set(u);
    return null;
  }

  register(name: string, mobile: string) {
    const all = this.registered();
    all[mobile] = name;
    localStorage.setItem(KEY + '.registered', JSON.stringify(all));
  }

  logout() {
    localStorage.removeItem(KEY);
    this.user.set(null);
  }

  private registered(): Record<string, string> {
    try { return JSON.parse(localStorage.getItem(KEY + '.registered') ?? '{}'); } catch { return {}; }
  }
  private restore(): SessionUser | null {
    try { return JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { return null; }
  }
}

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.isLoggedIn() ? true : inject(Router).createUrlTree(['/school-login']);
};

export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.isLoggedIn() ? inject(Router).createUrlTree(['/home']) : true;
};
