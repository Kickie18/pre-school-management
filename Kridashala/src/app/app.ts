import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Icon } from './shared/icon';
import { ToastService } from './core/toast.service';
import { UiModeService } from './core/ui-mode.service';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, Icon],
  template: `
    <router-outlet />
    <div class="toasts" role="status" aria-live="polite">
      @for (t of toast.toasts(); track t.id) {
        <div class="toast" [class]="t.kind" (click)="toast.dismiss(t.id)">
          <app-icon [name]="t.kind === 'error' ? 'info' : 'checkCircle'" />{{ t.text }}
        </div>
      }
    </div>`,
})
export class App {
  protected readonly toast = inject(ToastService);
  // Instantiated at startup so the html.m-ui class is set before any page renders.
  private readonly ui = inject(UiModeService);
}
