import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { SchoolsApiService } from '../schools-api.service';
import { DataTableComponent } from '../../../shared/components/data-table/data-table.component';
import { SearchBoxComponent } from '../../../shared/components/search-box/search-box.component';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { ConfirmDialogService } from '../../../shared/components/confirm-dialog/confirm-dialog.service';
import { NotificationService } from '../../../core/services/notification.service';
import { School } from '../../../core/models/school.model';
import { TableAction, TableColumn } from '../../../shared/types/table-column.type';
import { APP_CONSTANTS } from '../../../core/constants/app.constants';

@Component({
  selector: 'app-schools-list',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, DataTableComponent, SearchBoxComponent, PaginationComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './schools-list.component.html',
  styleUrl: './schools-list.component.scss',
})
export class SchoolsListComponent implements OnInit {
  private readonly api = inject(SchoolsApiService);
  private readonly router = inject(Router);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly notifications = inject(NotificationService);

  protected readonly items = signal<School[]>([]);
  protected readonly totalCount = signal(0);
  protected readonly pageNumber = signal(1);
  protected readonly pageSize = signal<number>(APP_CONSTANTS.defaultPageSize);
  protected readonly loading = signal(false);
  private search = '';

  protected readonly columns: TableColumn<School>[] = [
    { key: 'schoolName', label: 'School Name', sortable: true },
    { key: 'contactNumber', label: 'Contact' },
    { key: 'email', label: 'Email' },
  ];

  protected readonly actions: TableAction<School>[] = [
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
    this.router.navigate(['/schools/new']);
  }

  edit(school: School): void {
    this.router.navigate(['/schools', school.id, 'edit']);
  }

  viewBranches(): void {
    this.router.navigate(['/schools/branches']);
  }

  async remove(school: School): Promise<void> {
    const confirmed = await this.confirmDialog.confirm({
      title: 'Delete School',
      message: `Remove ${school.schoolName}?`,
      destructive: true,
    });
    if (!confirmed) return;
    this.api.remove(school.id).subscribe(() => {
      this.notifications.success('School removed.');
      this.load(this.pageNumber());
    });
  }
}
