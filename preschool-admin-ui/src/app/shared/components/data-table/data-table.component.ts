import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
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
export class DataTableComponent<T extends object> {
  readonly columns = input.required<TableColumn<T>[]>();
  readonly rows = input<T[]>([]);
  readonly actions = input<TableAction<T>[]>([]);
  readonly loading = input(false);
  readonly trackByKey = input<keyof T & string>('id' as keyof T & string);

  readonly sortChange = output<Sort>();
  readonly rowClick = output<T>();

  get displayedColumns(): string[] {
    const cols = this.columns().map((c) => c.key);
    return this.actions().length ? [...cols, 'actions'] : cols;
  }

  trackRow = (_: number, row: T): unknown => row[this.trackByKey()];

  onSortChange(sort: Sort): void {
    this.sortChange.emit(sort);
  }
}
