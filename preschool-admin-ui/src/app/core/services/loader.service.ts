import { Injectable, signal, computed } from '@angular/core';

/** Tracks in-flight HTTP requests to drive a global loading indicator. */
@Injectable({ providedIn: 'root' })
export class LoaderService {
  private readonly activeRequests = signal(0);
  readonly isLoading = computed(() => this.activeRequests() > 0);

  show(): void {
    this.activeRequests.update((count) => count + 1);
  }

  hide(): void {
    this.activeRequests.update((count) => Math.max(0, count - 1));
  }
}
