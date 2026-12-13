import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Animated picture-book landscape (sky, sun, drifting clouds, hills, kite or school bus).
 * Purely decorative: it fills its positioned parent and is hidden from assistive tech.
 * Styles live in styles.scss ("Storybook scene") so the home banner and the auth pages share them.
 */
@Component({
  selector: 'app-scene',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'scene', '[class.scene-auth]': "variant() === 'auth'", 'aria-hidden': 'true' },
  template: `
    <svg class="sc-sun" viewBox="0 0 120 120">
      <g class="sc-rays" stroke="#FFB300" stroke-width="6" stroke-linecap="round">
        <path d="M60 6v14M60 100v14M6 60h14M100 60h14M22 22l10 10M88 88l10 10M22 98l10-10M88 32l10-10" />
      </g>
      <circle cx="60" cy="60" r="27" fill="#FFD54F" />
      <circle cx="51" cy="56" r="3" fill="#7A4F00" /><circle cx="69" cy="56" r="3" fill="#7A4F00" />
      <path d="M50 66c5 6 15 6 20 0" fill="none" stroke="#7A4F00" stroke-width="3" stroke-linecap="round" />
      <circle cx="45" cy="64" r="4" fill="#FF8A65" opacity=".55" /><circle cx="75" cy="64" r="4" fill="#FF8A65" opacity=".55" />
    </svg>

    @for (c of clouds; track c) {
      <svg class="sc-cloud" [class]="'sc-cloud c' + c" viewBox="0 0 120 60">
        <path d="M18 50c-12 0-16-15-6-21 0-14 18-20 27-10 6-14 30-14 34 3 14-2 23 10 17 21 10 3 8 7-2 7z" fill="#fff" />
      </svg>
    }

    <svg class="sc-stars" viewBox="0 0 300 120">
      <path class="tw t1" d="m40 30 3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z" fill="#B39DDB" />
      <path class="tw t2" d="m250 82 2 5 6 1-4 4 1 6-5-3-5 3 1-6-4-4 6-1z" fill="#FF8A65" />
      <circle class="tw t3" cx="160" cy="18" r="4" fill="#4FC3F7" />
      <circle class="tw t1" cx="110" cy="96" r="3" fill="#FFD54F" />
      <circle class="tw t2" cx="205" cy="40" r="3.5" fill="#81C784" />
    </svg>

    @if (variant() === 'hero') {
      <svg class="sc-kite" viewBox="0 0 90 150">
        <g class="sc-kite-body">
          <path d="M45 6 72 38 45 76 18 38z" fill="#FF8A65" />
          <path d="M45 6v70M18 38h54" stroke="#fff" stroke-width="3" />
          <path d="M45 6 72 38H45z" fill="#FFD54F" /><path d="M45 76 18 38h27z" fill="#B39DDB" />
          <path class="sc-tail" d="M45 76c-8 12 8 20 0 32s8 20 0 34" fill="none" stroke="#0277BD" stroke-width="2.5" stroke-linecap="round" />
          <path d="m40 96 10-5m-10 19 10-5m-10 19 10-5" stroke="#4FC3F7" stroke-width="5" stroke-linecap="round" />
        </g>
      </svg>
      <svg class="sc-book" viewBox="0 0 160 100">
        <path d="M8 26c25-14 48-10 72 5v62c-24-15-47-19-72-5z" fill="#fff" stroke="#0277BD" stroke-width="4" stroke-linejoin="round" />
        <path d="M80 31c24-15 47-19 72-5v62c-25-14-48-10-72 5z" fill="#FFF8DF" stroke="#0277BD" stroke-width="4" stroke-linejoin="round" />
        <path d="M22 44h40M22 57h44M22 70h32M96 44h38M96 57h30" stroke="#B39DDB" stroke-width="4" stroke-linecap="round" />
        <path class="sc-sprout" d="M116 26c4-12 12-17 20-18m-12 18c0-10-3-16-9-21" fill="none" stroke="#2E7D32" stroke-width="4" stroke-linecap="round" />
      </svg>
    }

    <svg class="sc-hills" viewBox="0 0 800 120" preserveAspectRatio="none">
      <path d="M0 70C120 30 220 30 330 62s210 40 320 6 150-20 150-20v72H0z" fill="#A5D6A7" />
      <path d="M0 92c140-34 260-30 400-4s260 22 400-6v38H0z" fill="#81C784" />
      @if (variant() === 'auth') {
        <path d="M0 108c200-10 600-10 800 0v12H0z" fill="#E7C98B" />
        <path d="M30 112h40M130 112h40M230 112h40M330 112h40M430 112h40M530 112h40M630 112h40M730 112h40" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".8" />
      }
    </svg>

    @if (variant() === 'auth') {
      <svg class="sc-bus" viewBox="0 0 150 80">
        <rect x="6" y="10" width="132" height="50" rx="14" fill="#FFD54F" stroke="#0277BD" stroke-width="3" />
        <rect x="18" y="20" width="24" height="18" rx="5" fill="#E1F5FE" stroke="#0277BD" stroke-width="2.5" />
        <rect x="48" y="20" width="24" height="18" rx="5" fill="#E1F5FE" stroke="#0277BD" stroke-width="2.5" />
        <rect x="78" y="20" width="24" height="18" rx="5" fill="#E1F5FE" stroke="#0277BD" stroke-width="2.5" />
        <path d="M110 20h16a6 6 0 0 1 6 6v12h-22z" fill="#E1F5FE" stroke="#0277BD" stroke-width="2.5" stroke-linejoin="round" />
        <path d="M6 46h132" stroke="#FF8A65" stroke-width="5" />
        <circle cx="140" cy="48" r="4" fill="#FF8A65" />
        <g class="sc-wheel" style="transform-origin: 38px 62px"><circle cx="38" cy="62" r="11" fill="#26364A" /><circle cx="38" cy="62" r="4" fill="#fff" /><path d="M38 53v18M29 62h18" stroke="#fff" stroke-width="2" /></g>
        <g class="sc-wheel" style="transform-origin: 108px 62px"><circle cx="108" cy="62" r="11" fill="#26364A" /><circle cx="108" cy="62" r="4" fill="#fff" /><path d="M108 53v18M99 62h18" stroke="#fff" stroke-width="2" /></g>
      </svg>
    }
  `,
})
export class Scene {
  readonly variant = input<'hero' | 'auth'>('hero');
  protected readonly clouds = [1, 2, 3];
}
