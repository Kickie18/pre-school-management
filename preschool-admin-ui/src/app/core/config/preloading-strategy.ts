import { Injectable } from '@angular/core';
import { PreloadAllModules, PreloadingStrategy, Route } from '@angular/router';
import { Observable, of } from 'rxjs';

/**
 * Preloads lazy feature routes flagged with `data.preload`, otherwise falls back
 * to no preloading for rarely visited routes (keeps initial bundle lean).
 */
@Injectable({ providedIn: 'root' })
export class AppPreloadingStrategy implements PreloadingStrategy {
  preload(route: Route, load: () => Observable<unknown>): Observable<unknown> {
    return route.data?.['preload'] ? load() : of(null);
  }
}

export const preloadAllStrategy = PreloadAllModules;
