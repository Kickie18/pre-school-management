import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap, catchError, throwError, of, map } from 'rxjs';
import { environment } from '@env/environment';
import { API_ENDPOINTS } from '../constants/api-endpoints.constant';
import { ApiResponse } from '../models/api-response.model';
import { AuthUser, LoginRequest, LoginResponseData, RefreshTokenRequest } from '../models/auth.model';
import { TokenStorageService } from './token-storage.service';

/** Central auth state (signals) + API calls. Acts as the "signal store" for authentication. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly tokenStorage = inject(TokenStorageService);

  private readonly currentUserSignal = signal<AuthUser | null>(this.tokenStorage.getCurrentUser());
  private readonly accessTokenSignal = signal<string | null>(this.tokenStorage.getAccessToken());

  readonly currentUser = this.currentUserSignal.asReadonly();
  readonly isAuthenticated = computed(() => !!this.accessTokenSignal());
  readonly roleName = computed(() => this.currentUserSignal()?.roleName ?? null);

  login(request: LoginRequest): Observable<LoginResponseData> {
    return this.http.post<ApiResponse<LoginResponseData>>(`${environment.apiBaseUrl}${API_ENDPOINTS.auth.login}`, request).pipe(
      map((res) => res.data),
      tap((data) => this.persistSession(data)),
      catchError((err) => throwError(() => err)),
    );
  }

  refreshToken(): Observable<LoginResponseData | null> {
    const accessToken = this.tokenStorage.getAccessToken();
    const refreshToken = this.tokenStorage.getRefreshToken();
    if (!accessToken || !refreshToken) return of(null);

    const payload: RefreshTokenRequest = { accessToken, refreshToken };
    return this.http.post<ApiResponse<LoginResponseData>>(`${environment.apiBaseUrl}${API_ENDPOINTS.auth.refresh}`, payload).pipe(
      map((res) => res.data),
      tap((data) => this.persistSession(data)),
      catchError((err) => {
        this.logout();
        return throwError(() => err);
      }),
    );
  }

  logout(): void {
    this.tokenStorage.clear();
    this.currentUserSignal.set(null);
    this.accessTokenSignal.set(null);
    this.router.navigate(['/auth/login']);
  }

  getAccessToken(): string | null {
    return this.accessTokenSignal();
  }

  hasRole(...roles: string[]): boolean {
    const role = this.roleName();
    return !!role && roles.includes(role);
  }

  private persistSession(data: LoginResponseData): void {
    this.tokenStorage.setTokens(data.accessToken, data.refreshToken);
    this.tokenStorage.setCurrentUser(data.user);
    this.currentUserSignal.set(data.user);
    this.accessTokenSignal.set(data.accessToken);
  }
}
