import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BreadcrumbItem } from '../../types/breadcrumb.type';

@Component({
  selector: 'app-breadcrumb',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav class="breadcrumb" aria-label="Breadcrumb">
      <ol>
        @for (item of items(); track item.label; let last = $last) {
          <li>
            @if (item.url && !last) {
              <a [routerLink]="item.url">{{ item.label }}</a>
            } @else {
              <span aria-current="page">{{ item.label }}</span>
            }
            @if (!last) {
              <span class="separator" aria-hidden="true">/</span>
            }
          </li>
        }
      </ol>
    </nav>
  `,
  styles: [
    `
      .breadcrumb ol { display: flex; list-style: none; padding: 0; margin: 0; flex-wrap: wrap; }
      .breadcrumb li { display: flex; align-items: center; gap: 6px; font-size: 0.85rem; }
      .breadcrumb a { color: var(--color-primary, #4f46e5); text-decoration: none; }
      .breadcrumb a:hover { text-decoration: underline; }
      .breadcrumb .separator { margin: 0 6px; opacity: 0.6; }
    `,
  ],
})
export class BreadcrumbComponent {
  readonly items = input<BreadcrumbItem[]>([]);
}
