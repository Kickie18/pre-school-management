import { Injectable, PLATFORM_ID, effect, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { STORAGE_KEYS } from '../constants/storage-keys.constant';

export type ThemeMode = 'light' | 'dark';

/** Signal-based theme switcher; persists preference and toggles a body class consumed by SCSS themes. */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly modeSignal = signal<ThemeMode>(this.readInitialMode());
  readonly mode = this.modeSignal.asReadonly();

  constructor() {
    effect(() => {
      const mode = this.modeSignal();
      if (!this.isBrowser) return;
      document.body.classList.toggle('theme-dark', mode === 'dark');
      document.body.classList.toggle('theme-light', mode === 'light');
      localStorage.setItem(STORAGE_KEYS.themeMode, mode);
    });
  }

  toggle(): void {
    this.modeSignal.update((mode) => (mode === 'dark' ? 'light' : 'dark'));
  }

  setMode(mode: ThemeMode): void {
    this.modeSignal.set(mode);
  }

  private readInitialMode(): ThemeMode {
    if (!this.isBrowser) return 'dark';
    const stored = localStorage.getItem(STORAGE_KEYS.themeMode) as ThemeMode | null;
    // Keep the bright preschool palette as the default while honoring saved preferences.
    return stored === 'dark' ? 'dark' : 'light';
  }
}
