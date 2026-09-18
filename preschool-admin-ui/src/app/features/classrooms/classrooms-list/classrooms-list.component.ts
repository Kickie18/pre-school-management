import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ClassroomsApiService } from '../classrooms-api.service';
import { DataTableComponent } from '../../../shared/components/data-table/data-table.component';
import { SearchBoxComponent } from '../../../shared/components/search-box/search-box.component';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { ConfirmDialogService } from '../../../shared/components/confirm-dialog/confirm-dialog.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ClassRoom } from '../../../core/models/classroom.model';
import { TableAction, TableColumn } from '../../../shared/types/table-column.type';
import { APP_CONSTANTS } from '../../../core/constants/app.constants';

@Component({
  selector: 'app-classrooms-list',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, DataTableComponent, SearchBoxComponent, PaginationComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './classrooms-list.component.html',
  styleUrl: './classrooms-list.component.scss',
})
export class ClassroomsListComponent implements OnInit {
  private readonly api = inject(ClassroomsApiService);
  private readonly router = inject(Router);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly notifications = inject(NotificationService);

  protected readonly items = signal<ClassRoom[]>([]);
  protected readonly totalCount = signal(0);
  protected readonly pageNumber = signal(1);
  protected readonly pageSize = signal<number>(APP_CONSTANTS.defaultPageSize);
  protected readonly loading = signal(false);
  private search = '';

  protected readonly columns: TableColumn<ClassRoom>[] = [
    { key: 'className', label: 'Class Name', sortable: true },
    { key: 'ageGroup', label: 'Age Group' },
    { key: 'capacity', label: 'Capacity' },
  ];

  protected readonly actions: TableAction<ClassRoom>[] = [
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
    this.router.navigate(['/classrooms/new']);
  }

  edit(classroom: ClassRoom): void {
    this.router.navigate(['/classrooms', classroom.id, 'edit']);
  }

  async remove(classroom: ClassRoom): Promise<void> {
    const confirmed = await this.confirmDialog.confirm({
      title: 'Delete Classroom',
      message: `Remove ${classroom.className}?`,
      destructive: true,
    });
    if (!confirmed) return;
    this.api.remove(classroom.id).subscribe(() => {
      this.notifications.success('Classroom removed.');
      this.load(this.pageNumber());
    });
  }
}
