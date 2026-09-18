import { ChangeDetectionStrategy, Component, forwardRef, input, signal } from '@angular/core';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';

let nextId = 0;

/**
 * Glass-styled text input with a floating label, implemented as a ControlValueAccessor so it
 * drops straight into reactive forms: `<app-glass-input formControlName="email" label="Email" />`.
 */
@Component({
  selector: 'app-glass-input',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="glass-input" [class.glass-input--focused]="focused()" [class.glass-input--filled]="!!value()">
      <input
        [id]="inputId"
        [type]="type()"
        [attr.aria-label]="label()"
        [disabled]="disabled()"
        [ngModel]="value()"
        (ngModelChange)="onChange($event)"
        (focus)="focused.set(true)"
        (blur)="onBlur()"
      />
      <label [for]="inputId">{{ label() }}</label>
    </div>
  `,
  styles: [
    `
      .glass-input {
        position: relative;
        border: 1px solid var(--glass-border);
        background: var(--glass-bg);
        border-radius: var(--glass-radius-sm);
        backdrop-filter: blur(var(--glass-blur-sm));
        -webkit-backdrop-filter: blur(var(--glass-blur-sm));
        padding: 18px 14px 6px;
        transition: box-shadow var(--duration-base) var(--ease-glass), border-color var(--duration-base) var(--ease-glass);
      }

      .glass-input--focused {
        border-color: var(--color-accent);
        box-shadow: 0 0 0 3px rgba(6, 182, 212, 0.25);
      }

      input {
        width: 100%;
        border: none;
        outline: none;
        background: transparent;
        color: var(--text-color);
        font-size: 1rem;
        padding: 0;
      }

      label {
        position: absolute;
        left: 14px;
        top: 16px;
        color: var(--text-muted);
        font-size: 1rem;
        pointer-events: none;
        transition: transform var(--duration-fast) var(--ease-glass), font-size var(--duration-fast) var(--ease-glass),
          color var(--duration-fast) var(--ease-glass);
        transform-origin: left top;
      }

      .glass-input--focused label,
      .glass-input--filled label {
        transform: translateY(-10px) scale(0.82);
        color: var(--color-accent);
      }
    `,
  ],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => GlassInputComponent),
      multi: true,
    },
  ],
})
export class GlassInputComponent implements ControlValueAccessor {
  readonly label = input('Label');
  readonly type = input<'text' | 'email' | 'password' | 'number'>('text');
  readonly disabled = signal(false);

  protected readonly value = signal<string>('');
  protected readonly focused = signal(false);
  protected readonly inputId = `glass-input-${nextId++}`;

  private onTouched: () => void = () => {};
  private onChangeFn: (value: string) => void = () => {};

  onChange(value: string): void {
    this.value.set(value);
    this.onChangeFn(value);
  }

  onBlur(): void {
    this.focused.set(false);
    this.onTouched();
  }

  writeValue(value: string): void {
    this.value.set(value ?? '');
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChangeFn = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }
}
