import { HttpClient, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, firstValueFrom, throwError } from 'rxjs';

/** All calls go through the dev-server proxy (proxy.conf.json) to the .NET API. */
export const API_BASE = '/api';
export const TOKEN_KEY = 'kridaverse.token';
export const SESSION_KEY = 'kridaverse.session';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  get<T>(path: string, params?: Record<string, string | number | boolean | null | undefined>) {
    const clean: Record<string, string> = {};
    for (const [k, v] of Object.entries(params ?? {})) if (v !== null && v !== undefined && v !== '') clean[k] = String(v);
    return firstValueFrom(this.http.get<T>(API_BASE + path, { params: clean }));
  }
  post<T>(path: string, body: unknown = {}) { return firstValueFrom(this.http.post<T>(API_BASE + path, body)); }
  put<T>(path: string, body: unknown = {}) { return firstValueFrom(this.http.put<T>(API_BASE + path, body)); }
  patch<T>(path: string, body: unknown) { return firstValueFrom(this.http.patch<T>(API_BASE + path, body)); }
  delete<T>(path: string) { return firstValueFrom(this.http.delete<T>(API_BASE + path)); }
}

/** Turns an API error (ProblemDetails / validation problem) into one readable sentence. */
export function apiErrorMessage(err: unknown): string {
  if (!(err instanceof HttpErrorResponse)) return 'Something went wrong';
  if (err.status === 0) return 'Cannot reach the server. Is the API running?';
  const body = err.error as { title?: string; errors?: Record<string, string[]> } | null;
  const firstValidation = body?.errors ? Object.values(body.errors).flat()[0] : undefined;
  return firstValidation ?? body?.title ?? `Request failed (${err.status})`;
}

/** Adds the JWT and sends the user back to the login page when the session has expired. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const token = localStorage.getItem(TOKEN_KEY);
  const authed = token && req.url.startsWith(API_BASE) ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
  return next(authed).pipe(catchError((err: unknown) => {
    if (err instanceof HttpErrorResponse && err.status === 401 && !req.url.startsWith(`${API_BASE}/auth/`)) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(SESSION_KEY);
      router.navigateByUrl('/school-login').then(() => location.reload());
    }
    return throwError(() => err);
  }));
};
