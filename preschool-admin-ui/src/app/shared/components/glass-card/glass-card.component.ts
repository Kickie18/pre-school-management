import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Frosted-glass surface primitive. Wrap any content in `<app-glass-card>` to get the
 * standard glass background/border/blur/hover-lift without duplicating the CSS per feature.
 */
@Component({
  selector: 'app-glass-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="glass-card" [class.glass-card--flat]="flat()" [class.anim-slide-up]="animate()">
      <ng-content />
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .glass-card--flat {
        padding: 0;
      }
    `,
  ],
})
export class GlassCardComponent {
  /** Removes the default padding, e.g. when the card hosts a table that needs edge-to-edge content. */
  readonly flat = input(false);
  /** Plays the shared slide-up entrance animation when the card mounts. */
  readonly animate = input(true);
}
