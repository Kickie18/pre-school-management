import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { LoaderService } from '../../../core/services/loader.service';

@Component({
  selector: 'app-loader',
  standalone: true,
  imports: [MatProgressBarModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (loader.isLoading()) {
      <mat-progress-bar mode="indeterminate" class="app-loader" aria-label="Loading content" />
    }
  `,
  styles: [
    `
      .app-loader {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        z-index: 2000;
      }
    `,
  ],
})
export class LoaderComponent {
  protected readonly loader = inject(LoaderService);
}
