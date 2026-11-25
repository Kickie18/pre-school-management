import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  computed,
  input,
  output,
  signal,
} from '@angular/core';
import { MatTableModule } from '@angular/material/table';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TableAction, TableColumn } from '../../types/table-column.type';

/**
 * Generic, reusable data table driven purely by column/action metadata so every
 * feature (students, teachers, parents, classrooms...) can reuse the same markup.
 */
@Component({
  selector: 'app-data-table',
  standalone: true,
  imports: [MatTableModule, MatSortModule, MatIconModule, MatButtonModule, MatProgressSpinnerModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './data-table.component.html',
  styleUrl: './data-table.component.scss',
})
export class DataTableComponent<T extends object> implements AfterViewInit, OnDestroy {
  readonly columns = input.required<TableColumn<T>[]>();
  readonly rows = input<T[]>([]);
  readonly actions = input<TableAction<T>[]>([]);
  readonly loading = input(false);
  readonly trackByKey = input<keyof T & string>('id' as keyof T & string);

  readonly sortChange = output<Sort>();
  readonly hasHorizontalOverflow = signal(false);

  @ViewChild('tableWrapper') private tableWrapper?: ElementRef<HTMLDivElement>;

  private resizeObserver?: ResizeObserver;
  private mutationObserver?: MutationObserver;

  readonly displayedColumns = computed<string[]>(() => {
    const columns = this.columns().map((column) => column.key);
    return this.actions().length ? [...columns, 'actions'] : columns;
  });

  trackRow = (_: number, row: T): unknown => row[this.trackByKey()];

  ngAfterViewInit(): void {
    const wrapper = this.tableWrapper?.nativeElement;
    if (!wrapper) return;

    this.updateHorizontalOverflow();

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.updateHorizontalOverflow());
      this.resizeObserver.observe(wrapper);
    }

    if (typeof MutationObserver !== 'undefined') {
      this.mutationObserver = new MutationObserver(() => this.updateHorizontalOverflow());
      this.mutationObserver.observe(wrapper, {
        attributes: true,
        attributeFilter: ['style'],
        childList: true,
        characterData: true,
        subtree: true,
      });
    }
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
    this.mutationObserver?.disconnect();
  }

  getActionAriaLabel(action: TableAction<T>, row: T): string {
    let label = action.label;
    let contextCount = 0;

    for (const column of this.columns()) {
      if (contextCount === 2) break;

      const value = row[column.key];
      if (value === null || value === undefined) continue;

      const text = String(value).trim();
      if (!text) continue;

      label += contextCount === 0
        ? ` record, ${column.label}: ${text}`
        : `, ${column.label}: ${text}`;
      contextCount++;
    }

    return label;
  }

  onSortChange(sort: Sort): void {
    this.sortChange.emit(sort);
  }

  private updateHorizontalOverflow(): void {
    const wrapper = this.tableWrapper?.nativeElement;
    if (!wrapper) return;

    const hasOverflow = wrapper.scrollWidth > wrapper.clientWidth + 1;
    if (hasOverflow !== this.hasHorizontalOverflow()) {
      this.hasHorizontalOverflow.set(hasOverflow);
    }
  }
}
