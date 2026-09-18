import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatCardModule } from '@angular/material/card';
import { FeeStructuresApiService } from '../fee-structures-api.service';
import { ClassroomsApiService } from '../../classrooms/classrooms-api.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ClassRoom } from '../../../core/models/classroom.model';

@Component({
  selector: 'app-fee-structure-form',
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
  templateUrl: './fee-structure-form.component.html',
  styleUrl: './fee-structure-form.component.scss',
})
export class FeeStructureFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(FeeStructuresApiService);
  private readonly classroomsApi = inject(ClassroomsApiService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly saving = signal(false);
  protected readonly feeStructureId = signal<string | null>(null);
  protected readonly classrooms = signal<ClassRoom[]>([]);

  protected readonly form = this.fb.nonNullable.group({
    classId: ['', Validators.required],
    feeType: ['', Validators.required],
    amount: [0, [Validators.required, Validators.min(0.01)]],
    dueDate: ['', Validators.required],
  });

  ngOnInit(): void {
    this.classroomsApi.getAll({ pageSize: 100 }).subscribe((result) => this.classrooms.set(result.items));

    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.feeStructureId.set(id);
      this.api.getById(id).subscribe((feeStructure) => this.form.patchValue(feeStructure));
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    const raw = this.form.getRawValue();
    // The datepicker emits a Date object; the API's DueDate field is DateOnly and only accepts "yyyy-MM-dd".
    const payload = { ...raw, dueDate: this.toDateOnlyString(raw.dueDate) };
    const id = this.feeStructureId();
    const request$ = id ? this.api.update(id, payload) : this.api.create(payload);

    request$.subscribe({
      next: () => {
        this.notifications.success(id ? 'Fee structure updated.' : 'Fee structure created.');
        this.router.navigate(['/fee-structures']);
      },
      error: () => {
        this.saving.set(false);
        this.notifications.error('Unable to save fee structure.');
      },
    });
  }

  cancel(): void {
    this.router.navigate(['/fee-structures']);
  }

  private toDateOnlyString(value: string | Date): string {
    const date = value instanceof Date ? value : new Date(value);
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}
