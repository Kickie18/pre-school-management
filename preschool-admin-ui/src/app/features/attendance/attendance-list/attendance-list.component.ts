import { ChangeDetectionStrategy, Component, OnInit, inject, signal, computed } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AttendanceApiService } from '../attendance-api.service';
import { StudentsApiService } from '../../students/students-api.service';
import { DataTableComponent } from '../../../shared/components/data-table/data-table.component';
import { SearchBoxComponent } from '../../../shared/components/search-box/search-box.component';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { ConfirmDialogService } from '../../../shared/components/confirm-dialog/confirm-dialog.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Attendance } from '../../../core/models/attendance.model';
import { AttendanceStatusLabels } from '../../../core/enums/attendance-status.enum';
import { TableAction, TableColumn } from '../../../shared/types/table-column.type';
import { APP_CONSTANTS } from '../../../core/constants/app.constants';

interface AttendanceRow extends Attendance {
  studentName: string;
  statusLabel: string;
}

@Component({
  selector: 'app-attendance-list',
  standalone: true,
  imports: [RouterLink, MatButtonModule, MatIconModule, DataTableComponent, SearchBoxComponent, PaginationComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './attendance-list.component.html',
  styleUrl: './attendance-list.component.scss',
})
export class AttendanceListComponent implements OnInit {
  private readonly api = inject(AttendanceApiService);
  private readonly studentsApi = inject(StudentsApiService);
  private readonly router = inject(Router);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly notifications = inject(NotificationService);

  private readonly studentNames = signal<Map<string, string>>(new Map());
  private readonly rawItems = signal<Attendance[]>([]);
  protected readonly items = computed<AttendanceRow[]>(() =>
    this.rawItems().map((a) => ({
      ...a,
      studentName: this.studentNames().get(a.studentId) ?? a.studentId,
      statusLabel: AttendanceStatusLabels[a.status],
    })),
  );

  protected readonly totalCount = signal(0);
  protected readonly pageNumber = signal(1);
  protected readonly pageSize = signal<number>(APP_CONSTANTS.defaultPageSize);
  protected readonly loading = signal(false);
  private search = '';

  protected readonly columns: TableColumn<AttendanceRow>[] = [
    { key: 'date', label: 'Date', type: 'date', sortable: true },
    { key: 'studentName', label: 'Student' },
    { key: 'statusLabel', label: 'Status' },
    { key: 'remarks', label: 'Remarks' },
  ];

  protected readonly actions: TableAction<AttendanceRow>[] = [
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
    this.router.navigate(['/attendance/new']);
  }

  edit(row: AttendanceRow): void {
    this.router.navigate(['/attendance', row.id, 'edit']);
  }

  async remove(row: AttendanceRow): Promise<void> {
    const confirmed = await this.confirmDialog.confirm({
      title: 'Delete Attendance Record',
      message: `Remove the attendance record for ${row.studentName} on ${row.date}?`,
      destructive: true,
    });
    if (!confirmed) return;
    this.api.remove(row.id).subscribe(() => {
      this.notifications.success('Attendance record removed.');
      this.load(this.pageNumber());
    });
  }
}
