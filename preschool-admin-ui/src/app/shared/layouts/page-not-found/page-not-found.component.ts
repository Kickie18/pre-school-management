import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-page-not-found',
  standalone: true,
  imports: [RouterLink, MatButtonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="not-found" role="alert">
      <mat-icon class="not-found-icon">error_outline</mat-icon>
      <h1>404</h1>
      <p>The page you are looking for could not be found.</p>
      <a mat-raised-button color="primary" routerLink="/dashboard">Go to Dashboard</a>
    </section>
  `,
  styles: [
    `
      .not-found {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        min-height: 60vh;
        text-align: center;
        gap: 12px;
      }
      .not-found-icon {
        font-size: 64px;
        width: 64px;
        height: 64px;
        opacity: 0.6;
      }
    `,
  ],
})
export class PageNotFoundComponent {}
