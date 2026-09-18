import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Sticky, translucent nav bar primitive. Provides the glass surface + blur + hover-safe layout;
 * consumers project their own brand/actions via content slots.
 */
@Component({
  selector: 'app-glass-navbar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav class="glass-navbar" [class.glass-navbar--elevated]="elevated()">
      <div class="glass-navbar__start"><ng-content select="[navbar-start]" /></div>
      <div class="glass-navbar__center"><ng-content select="[navbar-center]" /></div>
      <div class="glass-navbar__end"><ng-content select="[navbar-end]" /></div>
    </nav>
  `,
  styles: [
    `
      .glass-navbar {
        position: sticky;
        top: 0;
        z-index: 100;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        padding: 12px 20px;
        background: var(--glass-bg);
        border: 1px solid var(--glass-border);
        border-radius: var(--glass-radius);
        backdrop-filter: blur(var(--glass-blur));
        -webkit-backdrop-filter: blur(var(--glass-blur));
        transition: box-shadow var(--duration-base) var(--ease-glass);
      }

      .glass-navbar--elevated {
        box-shadow: var(--glass-shadow), var(--glass-glow);
      }

      .glass-navbar__start,
      .glass-navbar__end {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .glass-navbar__center {
        flex: 1 1 auto;
      }
    `,
  ],
})
export class GlassNavbarComponent {
  /** Adds the glow shadow, typically toggled once the page has scrolled past the top. */
  readonly elevated = input(false);
}
