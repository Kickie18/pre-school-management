import { ChangeDetectionStrategy, Component, OnInit, inject, signal, computed } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatCardModule } from '@angular/material/card';
import { AttendanceApiService } from '../attendance-api.service';
import { StudentsApiService } from '../../students/students-api.service';
import { ClassroomsApiService } from '../../classrooms/classrooms-api.service';
import { NotificationService } from '../../../core/services/notification.service';
import { AttendanceStatus, AttendanceStatusLabels } from '../../../core/enums/attendance-status.enum';
import { Attendance } from '../../../core/models/attendance.model';
import { Student } from '../../../core/models/student.model';
import { ClassRoom } from '../../../core/models/classroom.model';

interface AttendanceRow {
  student: Student;
  recordId: string | null;
  status: AttendanceStatus | null;
  remarks: string;
  saving: boolean;
}

@Component({
  selector: 'app-attendance-mark',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatSelectModule,
    MatInputModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatCardModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './attendance-mark.component.html',
  styleUrl: './attendance-mark.component.scss',
})
export class AttendanceMarkComponent implements OnInit {
  private readonly attendanceApi = inject(AttendanceApiService);
  private readonly studentsApi = inject(StudentsApiService);
  private readonly classroomsApi = inject(ClassroomsApiService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);

  protected readonly statuses = Object.entries(AttendanceStatusLabels).map(([value, label]) => ({
    value: Number(value) as AttendanceStatus,
    label,
  }));
  protected readonly attendanceStatus = AttendanceStatus;

  protected readonly classrooms = signal<ClassRoom[]>([]);
  protected readonly loading = signal(false);
  protected readonly classControl = new FormControl<string>('', { nonNullable: true });
  protected readonly dateControl = new FormControl<Date>(new Date(), { nonNullable: true });

  private readonly allStudents = signal<Student[]>([]);
  private readonly rowsState = signal<AttendanceRow[]>([]);
  protected readonly rows = computed(() => this.rowsState());

  ngOnInit(): void {
    forkJoin({
      classrooms: this.classroomsApi.getAll({ pageSize: 100 }),
      students: this.studentsApi.getAll({ pageSize: 100 }),
    }).subscribe(({ classrooms, students }) => {
      this.classrooms.set(classrooms.items);
      this.allStudents.set(students.items);
    });

    this.classControl.valueChanges.subscribe(() => this.loadRoster());
    this.dateControl.valueChanges.subscribe(() => this.loadRoster());
  }

  private loadRoster(): void {
    const classId = this.classControl.value;
    if (!classId) {
      this.rowsState.set([]);
      return;
    }

    this.loading.set(true);
    const dateStr = this.toDateOnlyString(this.dateControl.value);
    this.attendanceApi.getAll({ pageSize: 100 }).subscribe((result) => {
      const existingByStudent = new Map<string, Attendance>(
        result.items.filter((a) => a.classId === classId && a.date === dateStr).map((a) => [a.studentId, a]),
      );

      const roster = this.allStudents()
        .filter((s) => s.classId === classId)
        .map((student) => {
          const existing = existingByStudent.get(student.id);
          return {
            student,
            recordId: existing?.id ?? null,
            status: existing?.status ?? null,
            remarks: existing?.remarks ?? '',
            saving: false,
          } satisfies AttendanceRow;
        });

      this.rowsState.set(roster);
      this.loading.set(false);
    });
  }

  markStatus(row: AttendanceRow, status: AttendanceStatus): void {
    this.setRowSaving(row.student.id, true);
    const classId = this.classControl.value;
    const date = this.toDateOnlyString(this.dateControl.value);
    const payload = { studentId: row.student.id, classId, date, status, remarks: row.remarks };
    const request$ = row.recordId
      ? this.attendanceApi.update(row.recordId, payload)
      : this.attendanceApi.create(payload);

    request$.subscribe({
      next: (saved) => this.patchRow(row.student.id, { recordId: saved.id, status, saving: false }),
      error: () => {
        this.setRowSaving(row.student.id, false);
        this.notifications.error(`Unable to save attendance for ${row.student.firstName}.`);
      },
    });
  }

  saveRemarks(row: AttendanceRow, remarks: string): void {
    if (!row.recordId || row.status === null) return;
    this.setRowSaving(row.student.id, true);
    const classId = this.classControl.value;
    const date = this.toDateOnlyString(this.dateControl.value);
    this.attendanceApi
      .update(row.recordId, { studentId: row.student.id, classId, date, status: row.status, remarks })
      .subscribe({
        next: () => this.patchRow(row.student.id, { remarks, saving: false }),
        error: () => {
          this.setRowSaving(row.student.id, false);
          this.notifications.error(`Unable to save remarks for ${row.student.firstName}.`);
        },
      });
  }

  goToDetailedEdit(row: AttendanceRow): void {
    if (row.recordId) this.router.navigate(['/attendance', row.recordId, 'edit']);
  }

  private setRowSaving(studentId: string, saving: boolean): void {
    this.patchRow(studentId, { saving });
  }

  private patchRow(studentId: string, patch: Partial<AttendanceRow>): void {
    this.rowsState.update((rows) => rows.map((r) => (r.student.id === studentId ? { ...r, ...patch } : r)));
  }

  private toDateOnlyString(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}
