import { ChangeDetectionStrategy, Component, OnInit, inject, signal, computed } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatCardModule } from '@angular/material/card';
import { AttendanceApiService } from '../attendance-api.service';
import { StudentsApiService } from '../../students/students-api.service';
import { ClassroomsApiService } from '../../classrooms/classrooms-api.service';
import { NotificationService } from '../../../core/services/notification.service';
import { AttendanceStatus, AttendanceStatusLabels } from '../../../core/enums/attendance-status.enum';
import { Student } from '../../../core/models/student.model';
import { ClassRoom } from '../../../core/models/classroom.model';

@Component({
  selector: 'app-attendance-form',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatSelectModule,
    MatInputModule,
    MatButtonModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatCardModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './attendance-form.component.html',
  styleUrl: './attendance-form.component.scss',
})
export class AttendanceFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(AttendanceApiService);
  private readonly studentsApi = inject(StudentsApiService);
  private readonly classroomsApi = inject(ClassroomsApiService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly saving = signal(false);
  protected readonly attendanceId = signal<string | null>(null);
  protected readonly students = signal<Student[]>([]);
  protected readonly classrooms = signal<ClassRoom[]>([]);
  protected readonly statuses = Object.entries(AttendanceStatusLabels).map(([value, label]) => ({
    value: Number(value) as AttendanceStatus,
    label,
  }));

  protected readonly form = this.fb.nonNullable.group({
    studentId: ['', Validators.required],
    classId: ['', Validators.required],
    date: ['', Validators.required],
    status: [AttendanceStatus.Present, Validators.required],
    remarks: [''],
  });

  private readonly selectedClassId = toSignal(this.form.controls.classId.valueChanges, {
    initialValue: this.form.controls.classId.value,
  });

  protected readonly filteredStudents = computed(() => {
    const classId = this.selectedClassId();
    return classId ? this.students().filter((s) => s.classId === classId) : [];
  });

  ngOnInit(): void {
    forkJoin({
      students: this.studentsApi.getAll({ pageSize: 100 }),
      classrooms: this.classroomsApi.getAll({ pageSize: 100 }),
    }).subscribe(({ students, classrooms }) => {
      this.students.set(students.items);
      this.classrooms.set(classrooms.items);
    });

    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.attendanceId.set(id);
      this.api.getById(id).subscribe((attendance) =>
        this.form.patchValue({ ...attendance, remarks: attendance.remarks ?? '' }),
      );
    } else {
      // Reset the chosen student whenever the classroom changes so stale cross-class selections can't be submitted.
      this.form.controls.classId.valueChanges.subscribe(() => this.form.controls.studentId.setValue(''));
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    const raw = this.form.getRawValue();
    // The datepicker emits a Date object; the API's Date field is DateOnly and only accepts "yyyy-MM-dd".
    const payload = { ...raw, date: this.toDateOnlyString(raw.date) };
    const id = this.attendanceId();
    const request$ = id ? this.api.update(id, payload) : this.api.create(payload);

    request$.subscribe({
      next: () => {
        this.notifications.success(id ? 'Attendance updated.' : 'Attendance recorded.');
        this.router.navigate(['/attendance']);
      },
      error: () => {
        this.saving.set(false);
        this.notifications.error('Unable to save attendance record.');
      },
    });
  }

  cancel(): void {
    this.router.navigate(['/attendance']);
  }

  private toDateOnlyString(value: unknown): string {
    if (typeof value === 'string') return value.slice(0, 10);
    const date = value as Date;
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
