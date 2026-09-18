import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { SchoolsApiService } from '../schools-api.service';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-school-form',
  standalone: true,
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatCardModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './school-form.component.html',
  styleUrl: './school-form.component.scss',
})
export class SchoolFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(SchoolsApiService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly saving = signal(false);
  protected readonly schoolId = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    schoolName: ['', Validators.required],
    contactNumber: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    logo: [''],
    address: this.fb.nonNullable.group({
      addressLine1: ['', Validators.required],
      addressLine2: [''],
      city: ['', Validators.required],
      state: ['', Validators.required],
      postalCode: ['', Validators.required],
      country: ['', Validators.required],
    }),
  });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.schoolId.set(id);
      this.api.getById(id).subscribe((school) =>
        this.form.patchValue({
          ...school,
          logo: school.logo ?? '',
          address: { ...school.address, addressLine2: school.address.addressLine2 ?? '' },
        }),
      );
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    const payload = this.form.getRawValue();
    const id = this.schoolId();
    const request$ = id ? this.api.update(id, payload) : this.api.create(payload);

    request$.subscribe({
      next: () => {
        this.notifications.success(id ? 'School updated.' : 'School created.');
        this.router.navigate(['/schools']);
      },
      error: () => {
        this.saving.set(false);
        this.notifications.error('Unable to save school.');
      },
    });
  }

  cancel(): void {
    this.router.navigate(['/schools']);
  }
}
