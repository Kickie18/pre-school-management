import { ChangeDetectionStrategy, Component, OnInit, inject, signal, computed } from '@angular/core';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { FeeStructuresApiService } from '../fee-structures-api.service';
import { ClassroomsApiService } from '../../classrooms/classrooms-api.service';
import { DataTableComponent } from '../../../shared/components/data-table/data-table.component';
import { SearchBoxComponent } from '../../../shared/components/search-box/search-box.component';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { ConfirmDialogService } from '../../../shared/components/confirm-dialog/confirm-dialog.service';
import { NotificationService } from '../../../core/services/notification.service';
import { FeeStructure } from '../../../core/models/fee-structure.model';
import { TableAction, TableColumn } from '../../../shared/types/table-column.type';
import { APP_CONSTANTS } from '../../../core/constants/app.constants';

interface FeeStructureRow extends FeeStructure {
  className: string;
  amountDisplay: string;
}

@Component({
  selector: 'app-fee-structures-list',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, DataTableComponent, SearchBoxComponent, PaginationComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './fee-structures-list.component.html',
  styleUrl: './fee-structures-list.component.scss',
})
export class FeeStructuresListComponent implements OnInit {
  private readonly api = inject(FeeStructuresApiService);
  private readonly classroomsApi = inject(ClassroomsApiService);
  private readonly router = inject(Router);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly notifications = inject(NotificationService);

  private readonly classNames = signal<Map<string, string>>(new Map());
  private readonly rawItems = signal<FeeStructure[]>([]);
  protected readonly items = computed<FeeStructureRow[]>(() =>
    this.rawItems().map((f) => ({
      ...f,
      className: this.classNames().get(f.classId) ?? f.classId,
      amountDisplay: new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(f.amount),
    })),
  );

  protected readonly totalCount = signal(0);
  protected readonly pageNumber = signal(1);
  protected readonly pageSize = signal<number>(APP_CONSTANTS.defaultPageSize);
  protected readonly loading = signal(false);
  private search = '';

  protected readonly columns: TableColumn<FeeStructureRow>[] = [
    { key: 'className', label: 'Classroom', sortable: true },
    { key: 'feeType', label: 'Fee Type', sortable: true },
    { key: 'amountDisplay', label: 'Amount' },
    { key: 'dueDate', label: 'Due Date', type: 'date', sortable: true },
  ];

  protected readonly actions: TableAction<FeeStructureRow>[] = [
    { icon: 'edit', label: 'Edit', handler: (row) => this.edit(row) },
    { icon: 'delete', label: 'Delete', color: 'warn', handler: (row) => this.remove(row) },
  ];

  ngOnInit(): void {
    this.classroomsApi.getAll({ pageSize: 100 }).subscribe((result) => {
      this.classNames.set(new Map(result.items.map((c) => [c.id, c.className])));
    });
    this.load();
  }

  load(pageNumber = 1, pageSize = this.pageSize()): void {
    this.loading.set(true);
    this.api.getAll({ pageNumber, pageSize, search: this.search }).subscribe((result) => {
      this.rawItems.set(result.items);
      this.totalCount.set(result.totalCount);
      this.pageNumber.set(result.pageNumber);
      this.pageSize.set(result.pageSize);
      this.loading.set(false);
    });
  }

  onSearch(value: string): void {
    this.search = value;
    this.load(1);
  }

  onPageChange(event: { pageNumber: number; pageSize: number }): void {
    this.load(event.pageNumber, event.pageSize);
  }

  create(): void {
    this.router.navigate(['/fee-structures/new']);
  }

  edit(row: FeeStructureRow): void {
    this.router.navigate(['/fee-structures', row.id, 'edit']);
  }

  async remove(row: FeeStructureRow): Promise<void> {
    const confirmed = await this.confirmDialog.confirm({
      title: 'Delete Fee Structure',
      message: `Remove the ${row.feeType} fee for ${row.className}?`,
      destructive: true,
    });
    if (!confirmed) return;
    this.api.remove(row.id).subscribe(() => {
      this.notifications.success('Fee structure removed.');
      this.load(this.pageNumber());
    });
  }
}
