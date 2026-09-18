import { ChangeDetectionStrategy, Component, OnInit, inject, signal, computed } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { CheckInOutApiService } from '../checkinout-api.service';
import { StudentsApiService } from '../../students/students-api.service';
import { ClassroomsApiService } from '../../classrooms/classrooms-api.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Student } from '../../../core/models/student.model';
import { ClassRoom } from '../../../core/models/classroom.model';

@Component({
  selector: 'app-checkinout-form',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatSelectModule,
    MatInputModule,
    MatButtonModule,
    MatCardModule,
    MatDatepickerModule,
    MatNativeDateModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './checkinout-form.component.html',
  styleUrl: './checkinout-form.component.scss',
})
export class CheckInOutFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(CheckInOutApiService);
  private readonly studentsApi = inject(StudentsApiService);
  private readonly classroomsApi = inject(ClassroomsApiService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly saving = signal(false);
  protected readonly recordId = signal<string | null>(null);
  protected readonly students = signal<Student[]>([]);
  protected readonly classrooms = signal<ClassRoom[]>([]);

  // Check-in/out are captured as separate date (calendar) + time (native time picker) controls
  // and recombined into a single ISO datetime string on submit — no manual datetime typing.
  protected readonly form = this.fb.nonNullable.group({
    classId: ['', Validators.required],
    studentId: ['', Validators.required],
    checkInDate: this.fb.control<Date | null>(null, Validators.required),
    checkInTimeOfDay: ['', Validators.required],
    checkOutDate: this.fb.control<Date | null>(null),
    checkOutTimeOfDay: [''],
    pickupPerson: ['', Validators.required],
    pickupRelationship: ['', Validators.required],
    notes: [''],
  });

  private readonly selectedClassId = toSignal(this.form.controls.classId.valueChanges, {
    initialValue: this.form.controls.classId.value,
  });

  protected readonly filteredStudents = computed(() => {
    const classId = this.selectedClassId();
    return classId ? this.students().filter((s) => s.classId === classId) : [];
  });

  ngOnInit(): void {
    this.classroomsApi.getAll({ pageSize: 100 }).subscribe((result) => this.classrooms.set(result.items));

    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.recordId.set(id);
      forkJoin({
        record: this.api.getById(id),
        students: this.studentsApi.getAll({ pageSize: 100 }),
      }).subscribe(({ record, students }) => {
        this.students.set(students.items);
        const [checkInDate, checkInTimeOfDay] = this.splitDateTime(record.checkInTime);
        const [checkOutDate, checkOutTimeOfDay] = this.splitDateTime(record.checkOutTime);
        const student = students.items.find((s) => s.id === record.studentId);
        this.form.patchValue({
          classId: student?.classId ?? '',
          studentId: record.studentId,
          checkInDate,
          checkInTimeOfDay,
          checkOutDate,
          checkOutTimeOfDay,
          pickupPerson: record.pickupPerson,
          pickupRelationship: record.pickupRelationship,
          notes: record.notes ?? '',
        });
      });
    } else {
      this.studentsApi.getAll({ pageSize: 100 }).subscribe((result) => this.students.set(result.items));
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
    const payload = {
      studentId: raw.studentId,
      checkInTime: this.combineDateTime(raw.checkInDate, raw.checkInTimeOfDay)!,
      checkOutTime: this.combineDateTime(raw.checkOutDate, raw.checkOutTimeOfDay),
      pickupPerson: raw.pickupPerson,
      pickupRelationship: raw.pickupRelationship,
      notes: raw.notes,
    };
    const id = this.recordId();
    const request$ = id ? this.api.update(id, payload) : this.api.create(payload);

    request$.subscribe({
      next: () => {
        this.notifications.success(id ? 'Record updated.' : 'Record created.');
        this.router.navigate(['/checkinout']);
      },
      error: () => {
        this.saving.set(false);
        this.notifications.error('Unable to save check-in/out record.');
      },
    });
  }

  cancel(): void {
    this.router.navigate(['/checkinout']);
  }

  /** Combines a calendar date with an "HH:mm" time string into a "yyyy-MM-ddTHH:mm:00" local datetime. */
  private combineDateTime(date: Date | null, timeOfDay: string | null): string | null {
    if (!date || !timeOfDay) return null;
    const [hours, minutes] = timeOfDay.split(':').map(Number);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hh = String(hours).padStart(2, '0');
    const mm = String(minutes).padStart(2, '0');
    return `${year}-${month}-${day}T${hh}:${mm}:00`;
  }

  /** Splits an ISO datetime string into [date, "HH:mm"] for the separate date/time pickers. */
  private splitDateTime(value: string | null | undefined): [Date | null, string] {
    if (!value) return [null, ''];
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return [null, ''];
    const hh = String(date.getHours()).padStart(2, '0');
    const mm = String(date.getMinutes()).padStart(2, '0');
    return [date, `${hh}:${mm}`];
  }
}
