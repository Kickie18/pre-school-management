import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { SchoolBranchesApiService } from '../school-branches-api.service';
import { DataTableComponent } from '../../../shared/components/data-table/data-table.component';
import { SearchBoxComponent } from '../../../shared/components/search-box/search-box.component';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { ConfirmDialogService } from '../../../shared/components/confirm-dialog/confirm-dialog.service';
import { NotificationService } from '../../../core/services/notification.service';
import { SchoolBranch } from '../../../core/models/school.model';
import { TableAction, TableColumn } from '../../../shared/types/table-column.type';
import { APP_CONSTANTS } from '../../../core/constants/app.constants';

@Component({
  selector: 'app-branches-list',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, DataTableComponent, SearchBoxComponent, PaginationComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './branches-list.component.html',
  styleUrl: './branches-list.component.scss',
})
export class BranchesListComponent implements OnInit {
  private readonly api = inject(SchoolBranchesApiService);
  private readonly router = inject(Router);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly notifications = inject(NotificationService);

  protected readonly items = signal<SchoolBranch[]>([]);
  protected readonly totalCount = signal(0);
  protected readonly pageNumber = signal(1);
  protected readonly pageSize = signal<number>(APP_CONSTANTS.defaultPageSize);
  protected readonly loading = signal(false);
  private search = '';

  protected readonly columns: TableColumn<SchoolBranch>[] = [
    { key: 'branchCode', label: 'Branch Code', sortable: true },
    { key: 'branchName', label: 'Branch Name', sortable: true },
    { key: 'phoneNumber', label: 'Phone' },
    { key: 'email', label: 'Email' },
  ];

  protected readonly actions: TableAction<SchoolBranch>[] = [
    { icon: 'edit', label: 'Edit', handler: (row) => this.edit(row) },
    { icon: 'delete', label: 'Delete', color: 'warn', handler: (row) => this.remove(row) },
  ];

  ngOnInit(): void {
    this.load();
  }

  load(pageNumber = 1, pageSize = this.pageSize()): void {
    this.loading.set(true);
    this.api.getAll({ pageNumber, pageSize, search: this.search }).subscribe((result) => {
      this.items.set(result.items);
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
    this.router.navigate(['/schools/branches/new']);
  }

  edit(branch: SchoolBranch): void {
    this.router.navigate(['/schools/branches', branch.id, 'edit']);
  }

  async remove(branch: SchoolBranch): Promise<void> {
    const confirmed = await this.confirmDialog.confirm({
      title: 'Delete Branch',
      message: `Remove ${branch.branchName}?`,
      destructive: true,
    });
    if (!confirmed) return;
    this.api.remove(branch.id).subscribe(() => {
      this.notifications.success('Branch removed.');
      this.load(this.pageNumber());
    });
  }
}
