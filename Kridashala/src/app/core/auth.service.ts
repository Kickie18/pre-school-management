import { Injectable, computed, inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { ApiService, SESSION_KEY, TOKEN_KEY, apiErrorMessage } from './api';
import { DataService } from './data.service';
import { ToastService } from './toast.service';
import { Capacitor } from '@capacitor/core';

export interface SchoolOption { id: string; name: string; role: string; }
export interface SessionUser {
  id: string; name: string; mobile: string; role: 'school' | 'family'; apiRole: string;
  schoolId: string; schoolName: string; schools: SchoolOption[]; expiresAt: string;
}

interface AuthResponse {
  accessToken: string; expiresAt: string;
  user: { id: string; name: string; mobile: string; role: string; portal: 'school' | 'family'; schoolId: string; schoolName: string };
  schools: SchoolOption[];
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiService);
  private readonly data = inject(DataService);
  readonly user = signal<SessionUser | null>(this.restore());
  readonly isLoggedIn = computed(() => !!this.user());

  /** Login with password or OTP. Returns an error message, or null on success. */
  async login(mobile: string, secret: string, role: SessionUser['role'], viaOtp = false): Promise<string | null> {
    if (!/^\d{10}$/.test(mobile)) return 'Please enter a valid 10-digit mobile number';
    if (!viaOtp && secret.length < 4) return 'Password must be at least 4 characters';
    if (viaOtp && !secret.trim()) return 'Please enter the OTP';
    try {
      const res = await this.api.post<AuthResponse>('/auth/login', { mobile, portal: role, password: viaOtp ? null : secret, otp: viaOtp ? secret : null });
      if (res.user.portal === 'family' && !Capacitor.isNativePlatform()) return 'Family accounts use the Kridaverse parent app. Please log in on the Schools tab to manage your school.';
      this.store(res);
      return null;
    } catch (e) { return apiErrorMessage(e); }
  }

  /** Returns the demo code when the API exposes it (Development), or an error message. */
  async sendOtp(mobile: string): Promise<{ error?: string; devCode?: string }> {
    try {
      const res = await this.api.post<{ devCode?: string }>('/auth/otp', { mobile });
      return { devCode: res.devCode ?? undefined };
    } catch (e) { return { error: apiErrorMessage(e) }; }
  }

  async register(name: string, schoolName: string, mobile: string, password: string): Promise<string | null> {
    try {
      await this.api.post<AuthResponse>('/auth/register', { name, schoolName, mobile, password });
      return null;
    } catch (e) { return apiErrorMessage(e); }
  }

  async switchSchool(schoolId: string): Promise<string | null> {
    try {
      this.store(await this.api.post<AuthResponse>('/auth/switch-school', { schoolId }));
      return null;
    } catch (e) { return apiErrorMessage(e); }
  }

  logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(SESSION_KEY);
    this.user.set(null);
    this.data.invalidate();
  }

  private store(res: AuthResponse) {
    const u: SessionUser = {
      id: res.user.id, name: res.user.name, mobile: res.user.mobile, role: res.user.portal, apiRole: res.user.role,
      schoolId: res.user.schoolId, schoolName: res.user.schoolName, schools: res.schools, expiresAt: res.expiresAt,
    };
    localStorage.setItem(TOKEN_KEY, res.accessToken);
    localStorage.setItem(SESSION_KEY, JSON.stringify(u));
    this.user.set(u);
    this.data.invalidate();
  }

  private restore(): SessionUser | null {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw || !localStorage.getItem(TOKEN_KEY)) return null;
      const u = JSON.parse(raw) as SessionUser;
      return new Date(u.expiresAt) > new Date() ? u : null;
    } catch { return null; }
  }
}

/** Requires a session and waits until the school's data has been loaded from the API. */
export const authGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const data = inject(DataService);
  const toast = inject(ToastService);
  if (!auth.isLoggedIn()) return router.createUrlTree(['/school-login']);
  if (auth.user()?.role === 'family') return router.createUrlTree(['/family']);
  if (await data.ensureLoaded()) return true;
  toast.error('Could not load your school data. Please log in again.');
  auth.logout();
  return router.createUrlTree(['/school-login']);
};

export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.isLoggedIn() ? inject(Router).createUrlTree([auth.user()?.role === 'family' ? '/family' : '/home']) : true;
};

export const familyGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.isLoggedIn()) return router.createUrlTree(['/school-login']);
  return Capacitor.isNativePlatform() && auth.user()?.role === 'family' ? true : router.createUrlTree(['/home']);
};
