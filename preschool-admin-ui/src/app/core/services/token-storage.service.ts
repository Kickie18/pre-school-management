import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { STORAGE_KEYS } from '../constants/storage-keys.constant';
import { deobfuscate, obfuscate } from '../utilities/secure-storage.util';
import { AuthUser } from '../models/auth.model';

/** Wraps localStorage with SSR-safety and light obfuscation for JWTs. */
@Injectable({ providedIn: 'root' })
export class TokenStorageService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  getAccessToken(): string | null {
    return this.read(STORAGE_KEYS.accessToken);
  }

  getRefreshToken(): string | null {
    return this.read(STORAGE_KEYS.refreshToken);
  }

  setTokens(accessToken: string, refreshToken: string): void {
    this.write(STORAGE_KEYS.accessToken, accessToken);
    this.write(STORAGE_KEYS.refreshToken, refreshToken);
  }

  getCurrentUser(): AuthUser | null {
    const raw = this.read(STORAGE_KEYS.currentUser);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as AuthUser;
    } catch {
      return null;
    }
  }

  setCurrentUser(user: AuthUser): void {
    this.write(STORAGE_KEYS.currentUser, JSON.stringify(user));
  }

  clear(): void {
    if (!this.isBrowser) return;
    localStorage.removeItem(STORAGE_KEYS.accessToken);
    localStorage.removeItem(STORAGE_KEYS.refreshToken);
    localStorage.removeItem(STORAGE_KEYS.currentUser);
  }

  private read(key: string): string | null {
    if (!this.isBrowser) return null;
    const value = localStorage.getItem(key);
    if (!value) return null;
    try {
      return deobfuscate(value);
    } catch {
      return null;
    }
  }

  private write(key: string, value: string): void {
    if (!this.isBrowser) return;
    localStorage.setItem(key, obfuscate(value));
  }
}
