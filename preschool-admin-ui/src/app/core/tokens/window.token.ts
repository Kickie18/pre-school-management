import { InjectionToken } from '@angular/core';

/** Injectable wrapper around the global `window` object; `null` during SSR. */
export const WINDOW = new InjectionToken<Window | null>('WINDOW', {
  providedIn: 'root',
  factory: () => (typeof window !== 'undefined' ? window : null),
});
