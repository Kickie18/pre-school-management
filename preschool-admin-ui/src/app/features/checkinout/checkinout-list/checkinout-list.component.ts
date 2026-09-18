import { ChangeDetectionStrategy, Component, OnInit, inject, signal, computed } from '@angular/core';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { CheckInOutApiService } from '../checkinout-api.service';
import { StudentsApiService } from '../../students/students-api.service';
import { DataTableComponent } from '../../../shared/components/data-table/data-table.component';
import { SearchBoxComponent } from '../../../shared/components/search-box/search-box.component';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { ConfirmDialogService } from '../../../shared/components/confirm-dialog/confirm-dialog.service';
import { NotificationService } from '../../../core/services/notification.service';
import { StudentCheckInOut } from '../../../core/models/checkinout.model';
import { TableAction, TableColumn } from '../../../shared/types/table-column.type';
import { APP_CONSTANTS } from '../../../core/constants/app.constants';

interface CheckInOutRow extends StudentCheckInOut {
  studentName: string;
  checkInDisplay: string;
  checkOutDisplay: string;
}

@Component({
  selector: 'app-checkinout-list',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, DataTableComponent, SearchBoxComponent, PaginationComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './checkinout-list.component.html',
  styleUrl: './checkinout-list.component.scss',
})
export class CheckInOutListComponent implements OnInit {
  private readonly api = inject(CheckInOutApiService);
  private readonly studentsApi = inject(StudentsApiService);
  private readonly router = inject(Router);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly notifications = inject(NotificationService);

  private readonly studentNames = signal<Map<string, string>>(new Map());
  private readonly rawItems = signal<StudentCheckInOut[]>([]);
  protected readonly items = computed<CheckInOutRow[]>(() =>
    this.rawItems().map((c) => ({
      ...c,
      studentName: this.studentNames().get(c.studentId) ?? c.studentId,
      checkInDisplay: this.formatDateTime(c.checkInTime),
      checkOutDisplay: this.formatDateTime(c.checkOutTime),
    })),
  );

  protected readonly totalCount = signal(0);
  protected readonly pageNumber = signal(1);
  protected readonly pageSize = signal<number>(APP_CONSTANTS.defaultPageSize);
  protected readonly loading = signal(false);
  private search = '';

  protected readonly columns: TableColumn<CheckInOutRow>[] = [
    { key: 'studentName', label: 'Student' },
    { key: 'checkInDisplay', label: 'Check-In', sortable: true },
    { key: 'checkOutDisplay', label: 'Check-Out' },
    { key: 'pickupPerson', label: 'Pickup Person' },
    { key: 'pickupRelationship', label: 'Relationship' },
  ];

  protected readonly actions: TableAction<CheckInOutRow>[] = [
    { icon: 'edit', label: 'Edit', handler: (row) => this.edit(row) },
    { icon: 'delete', label: 'Delete', color: 'warn', handler: (row) => this.remove(row) },
  ];

  ngOnInit(): void {
    this.studentsApi.getAll({ pageSize: 100 }).subscribe((result) => {
      this.studentNames.set(new Map(result.items.map((s) => [s.id, `${s.firstName} ${s.lastName}`])));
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
    this.router.navigate(['/checkinout/new']);
  }

  edit(row: CheckInOutRow): void {
    this.router.navigate(['/checkinout', row.id, 'edit']);
  }

  async remove(row: CheckInOutRow): Promise<void> {
    const confirmed = await this.confirmDialog.confirm({
      title: 'Delete Check-In/Out Record',
      message: `Remove the check-in/out record for ${row.studentName}?`,
      destructive: true,
    });
    if (!confirmed) return;
    this.api.remove(row.id).subscribe(() => {
      this.notifications.success('Check-in/out record removed.');
      this.load(this.pageNumber());
    });
  }

  private formatDateTime(value: string | null | undefined): string {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date);
  }
}
