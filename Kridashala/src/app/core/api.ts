import { HttpClient, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Injectable, Pipe, PipeTransform, inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, firstValueFrom, throwError } from 'rxjs';
import { Capacitor } from '@capacitor/core';
import { MOBILE_API_ORIGIN } from './mobile-api';

export function mobileApiBase(origin: string): string {
  try {
    const url = new URL(origin);
    if (url.protocol === 'https:' && url.origin === origin && !url.username && !url.password) return `${url.origin}/api`;
  } catch {
    // The configuration is reported to the user on the first API request.
  }
  return '';
}

export const API_BASE = Capacitor.isNativePlatform() ? mobileApiBase(MOBILE_API_ORIGIN) : '/api';
export const TOKEN_KEY = 'kridaverse.token';
export const SESSION_KEY = 'kridaverse.session';

@Pipe({ name: 'mediaUrl' })
export class MediaUrlPipe implements PipeTransform {
  transform(url: string): string {
    return Capacitor.isNativePlatform() && API_BASE && url.startsWith('/uploads/')
      ? `${API_BASE.slice(0, -4)}${url}` : url;
  }
}

function apiUrl(path: string): string {
  if (!API_BASE) throw new Error('The mobile HTTPS API is not configured. Contact your administrator.');
  return API_BASE + path;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  get<T>(path: string, params?: Record<string, string | number | boolean | null | undefined>) {
    const clean: Record<string, string> = {};
    for (const [k, v] of Object.entries(params ?? {})) if (v !== null && v !== undefined && v !== '') clean[k] = String(v);
    return firstValueFrom(this.http.get<T>(apiUrl(path), { params: clean }));
  }
  post<T>(path: string, body: unknown = {}) { return firstValueFrom(this.http.post<T>(apiUrl(path), body)); }
  put<T>(path: string, body: unknown = {}) { return firstValueFrom(this.http.put<T>(apiUrl(path), body)); }
  patch<T>(path: string, body: unknown) { return firstValueFrom(this.http.patch<T>(apiUrl(path), body)); }
  delete<T>(path: string) { return firstValueFrom(this.http.delete<T>(apiUrl(path))); }
}

/** Turns an API error (ProblemDetails / validation problem) into one readable sentence. */
export function apiErrorMessage(err: unknown): string {
  if (!(err instanceof HttpErrorResponse)) return err instanceof Error ? err.message : 'Something went wrong';
  if (err.status === 0) return 'Cannot reach the server. Is the API running?';
  const body = err.error as { title?: string; errors?: Record<string, string[]> } | null;
  const firstValidation = body?.errors ? Object.values(body.errors).flat()[0] : undefined;
  return firstValidation ?? body?.title ?? `Request failed (${err.status})`;
}

/** Adds the JWT and sends the user back to the login page when the session has expired. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const token = localStorage.getItem(TOKEN_KEY);
  const isApiRequest = !!API_BASE && (req.url === API_BASE || req.url.startsWith(`${API_BASE}/`));
  const authed = token && isApiRequest ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
  return next(authed).pipe(catchError((err: unknown) => {
    if (err instanceof HttpErrorResponse && err.status === 401 && isApiRequest && !req.url.startsWith(`${API_BASE}/auth/`)) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(SESSION_KEY);
      router.navigateByUrl('/school-login').then(() => location.reload());
    }
    return throwError(() => err);
  }));
};
