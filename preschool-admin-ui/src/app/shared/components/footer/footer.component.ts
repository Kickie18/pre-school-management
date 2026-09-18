import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-footer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <footer class="app-footer">
      <span>&copy; {{ year }} Preschool Management. All rights reserved.</span>
    </footer>
  `,
  styles: [
    `
      .app-footer {
        padding: 12px 24px;
        text-align: center;
        font-size: 0.8rem;
        opacity: 0.7;
      }
    `,
  ],
})
export class FooterComponent {
  readonly year = new Date().getFullYear();
}
