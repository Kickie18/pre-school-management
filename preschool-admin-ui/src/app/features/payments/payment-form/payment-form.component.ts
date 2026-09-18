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
import { PaymentsApiService } from '../payments-api.service';
import { StudentsApiService } from '../../students/students-api.service';
import { ClassroomsApiService } from '../../classrooms/classrooms-api.service';
import { FeeStructuresApiService } from '../../fee-structures/fee-structures-api.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PaymentStatus, PaymentStatusLabels } from '../../../core/enums/payment-status.enum';
import { PaymentMethod, PaymentMethodLabels } from '../../../core/enums/payment-method.enum';
import { Student } from '../../../core/models/student.model';
import { ClassRoom } from '../../../core/models/classroom.model';
import { FeeStructure } from '../../../core/models/fee-structure.model';

@Component({
  selector: 'app-payment-form',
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
  templateUrl: './payment-form.component.html',
  styleUrl: './payment-form.component.scss',
})
export class PaymentFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(PaymentsApiService);
  private readonly studentsApi = inject(StudentsApiService);
  private readonly classroomsApi = inject(ClassroomsApiService);
  private readonly feeStructuresApi = inject(FeeStructuresApiService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly saving = signal(false);
  protected readonly paymentId = signal<string | null>(null);
  protected readonly students = signal<Student[]>([]);
  protected readonly classrooms = signal<ClassRoom[]>([]);
  protected readonly feeStructures = signal<FeeStructure[]>([]);
  protected readonly statuses = Object.entries(PaymentStatusLabels).map(([value, label]) => ({
    value: Number(value) as PaymentStatus,
    label,
  }));
  protected readonly methods = Object.entries(PaymentMethodLabels).map(([value, label]) => ({
    value: Number(value) as PaymentMethod,
    label,
  }));

  // classId is a UI-only filter control, not sent to the API — Payment has no classId of its own.
  protected readonly form = this.fb.nonNullable.group({
    classId: ['', Validators.required],
    studentId: ['', Validators.required],
    feeStructureId: ['', Validators.required],
    amountPaid: [0, [Validators.required, Validators.min(0.01)]],
    paymentDate: this.fb.control<Date | null>(null, Validators.required),
    paymentMethod: [PaymentMethod.Cash, Validators.required],
    transactionReference: ['', Validators.required],
    status: [PaymentStatus.Paid, Validators.required],
  });

  private readonly selectedClassId = toSignal(this.form.controls.classId.valueChanges, {
    initialValue: this.form.controls.classId.value,
  });

  protected readonly filteredStudents = computed(() => {
    const classId = this.selectedClassId();
    return classId ? this.students().filter((s) => s.classId === classId) : [];
  });

  protected readonly filteredFeeStructures = computed(() => {
    const classId = this.selectedClassId();
    return classId ? this.feeStructures().filter((f) => f.classId === classId) : [];
  });

  ngOnInit(): void {
    forkJoin({
      students: this.studentsApi.getAll({ pageSize: 100 }),
      classrooms: this.classroomsApi.getAll({ pageSize: 100 }),
      feeStructures: this.feeStructuresApi.getAll({ pageSize: 100 }),
    }).subscribe(({ students, classrooms, feeStructures }) => {
      this.students.set(students.items);
      this.classrooms.set(classrooms.items);
      this.feeStructures.set(feeStructures.items);

      const id = this.route.snapshot.paramMap.get('id');
      if (id) {
        this.paymentId.set(id);
        this.api.getById(id).subscribe((payment) => {
          const student = students.items.find((s) => s.id === payment.studentId);
          this.form.patchValue({
            classId: student?.classId ?? '',
            studentId: payment.studentId,
            feeStructureId: payment.feeStructureId,
            amountPaid: payment.amountPaid,
            paymentDate: new Date(payment.paymentDate),
            paymentMethod: payment.paymentMethod,
            transactionReference: payment.transactionReference,
            status: payment.status,
          });
        });
      } else {
        // Reset dependent selections whenever the classroom changes so stale cross-class picks can't be submitted.
        this.form.controls.classId.valueChanges.subscribe(() => {
          this.form.controls.studentId.setValue('');
          this.form.controls.feeStructureId.setValue('');
        });
      }
    });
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
      feeStructureId: raw.feeStructureId,
      amountPaid: raw.amountPaid,
      paymentDate: this.toDateTimeString(raw.paymentDate),
      paymentMethod: raw.paymentMethod,
      transactionReference: raw.transactionReference,
      status: raw.status,
    };
    const id = this.paymentId();
    const request$ = id ? this.api.update(id, payload) : this.api.create(payload);

    request$.subscribe({
      next: () => {
        this.notifications.success(id ? 'Payment updated.' : 'Payment recorded.');
        this.router.navigate(['/payments']);
      },
      error: () => {
        this.saving.set(false);
        this.notifications.error('Unable to save payment.');
      },
    });
  }

  cancel(): void {
    this.router.navigate(['/payments']);
  }

  private toDateTimeString(value: Date | null): string {
    const date = value ?? new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}T00:00:00`;
  }
}
