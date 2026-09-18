import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { SchoolBranchesApiService } from '../school-branches-api.service';
import { SchoolsApiService } from '../schools-api.service';
import { NotificationService } from '../../../core/services/notification.service';
import { School } from '../../../core/models/school.model';

@Component({
  selector: 'app-branch-form',
  standalone: true,
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule, MatCardModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './branch-form.component.html',
  styleUrl: './branch-form.component.scss',
})
export class BranchFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(SchoolBranchesApiService);
  private readonly schoolsApi = inject(SchoolsApiService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly saving = signal(false);
  protected readonly branchId = signal<string | null>(null);
  protected readonly schools = signal<School[]>([]);

  protected readonly form = this.fb.nonNullable.group({
    schoolId: ['', Validators.required],
    branchCode: ['', Validators.required],
    branchName: ['', Validators.required],
    address: ['', Validators.required],
    phoneNumber: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
  });

  ngOnInit(): void {
    this.schoolsApi.getAll({ pageSize: 100 }).subscribe((result) => this.schools.set(result.items));

    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.branchId.set(id);
      this.api.getById(id).subscribe((branch) => this.form.patchValue(branch));
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    const payload = this.form.getRawValue();
    const id = this.branchId();
    const request$ = id ? this.api.update(id, payload) : this.api.create(payload);

    request$.subscribe({
      next: () => {
        this.notifications.success(id ? 'Branch updated.' : 'Branch created.');
        this.router.navigate(['/schools/branches']);
      },
      error: () => {
        this.saving.set(false);
        this.notifications.error('Unable to save branch.');
      },
    });
  }

  cancel(): void {
    this.router.navigate(['/schools/branches']);
  }
}
