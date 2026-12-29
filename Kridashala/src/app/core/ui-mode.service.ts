import { Injectable, computed, effect, signal } from '@angular/core';
import { Capacitor } from '@capacitor/core';

export type UiPreference = 'auto' | 'mobile' | 'desktop';

const KEY = 'kd-ui';
const PHONE = '(max-width: 767px)';
const TABLET = '(max-width: 1023px)';

/**
 * Chooses between the desktop console and the mobile app UI.
 * Phones always get the app UI; inside the Capacitor app, small tablets get it too.
 * A saved preference ("Use desktop layout") overrides the automatic choice.
 */
@Injectable({ providedIn: 'root' })
export class UiModeService {
  private readonly native = Capacitor.isNativePlatform();
  private readonly query = matchMedia(this.native ? TABLET : PHONE);
  private readonly narrow = signal(this.query.matches);

  readonly preference = signal<UiPreference>(readPreference());
  /** The device would get the app UI automatically (used to offer switching back). */
  readonly eligible = computed(() => this.narrow());
  readonly mobile = computed(() => {
    const p = this.preference();
    return p === 'auto' ? this.narrow() : p === 'mobile';
  });

  constructor() {
    this.query.addEventListener('change', (e) => this.narrow.set(e.matches));
    effect(() => document.documentElement.classList.toggle('m-ui', this.mobile()));
    if (this.native) document.documentElement.classList.add('native');
  }

  use(p: UiPreference) {
    this.preference.set(p);
    try { if (p === 'auto') localStorage.removeItem(KEY); else localStorage.setItem(KEY, p); } catch { /* storage unavailable */ }
  }
}

function readPreference(): UiPreference {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'mobile' || v === 'desktop' ? v : 'auto';
  } catch { return 'auto'; }
}
