import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

export type GlassButtonVariant = 'primary' | 'secondary' | 'ghost';

/**
 * Glass button primitive with a ripple + glow interaction. Prefer this for marketing/dashboard
 * surfaces; continue using `mat-button`/`mat-raised-button` inside dense Material forms, which
 * already inherit the glass retrofit from `global.scss`.
 */
@Component({
  selector: 'app-glass-button',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      class="glass-btn"
      [class.glass-btn--primary]="variant() === 'primary'"
      [class.glass-btn--ghost]="variant() === 'ghost'"
      [type]="type()"
      [disabled]="disabled()"
      [attr.aria-disabled]="disabled()"
      (click)="pressed.emit($event)"
    >
      <ng-content />
    </button>
  `,
  styles: [
    `
      :host {
        display: inline-block;
      }
      .glass-btn--ghost {
        background: transparent;
        box-shadow: none;
      }
    `,
  ],
})
export class GlassButtonComponent {
  readonly variant = input<GlassButtonVariant>('secondary');
  readonly type = input<'button' | 'submit'>('button');
  readonly disabled = input(false);
  readonly pressed = output<MouseEvent>();
}
