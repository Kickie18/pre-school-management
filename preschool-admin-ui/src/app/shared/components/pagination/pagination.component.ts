import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { APP_CONSTANTS } from '../../../core/constants/app.constants';

@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [MatPaginatorModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <mat-paginator
      [length]="totalCount()"
      [pageSize]="pageSize()"
      [pageIndex]="pageNumber() - 1"
      [pageSizeOptions]="pageSizeOptions"
      (page)="onPage($event)"
      aria-label="Select page"
    />
  `,
})
export class PaginationComponent {
  readonly totalCount = input(0);
  readonly pageSize = input<number>(APP_CONSTANTS.defaultPageSize);
  readonly pageNumber = input(1);
  readonly pageSizeOptions = [...APP_CONSTANTS.pageSizeOptions];

  readonly pageChange = output<{ pageNumber: number; pageSize: number }>();

  onPage(event: PageEvent): void {
    this.pageChange.emit({ pageNumber: event.pageIndex + 1, pageSize: event.pageSize });
  }
}
