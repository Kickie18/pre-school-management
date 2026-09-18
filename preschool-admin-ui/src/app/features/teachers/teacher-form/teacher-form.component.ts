import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { switchMap } from 'rxjs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatCardModule } from '@angular/material/card';
import { TeachersApiService } from '../teachers-api.service';
import { UsersApiService } from '../../../core/services/users-api.service';
import { RolesApiService } from '../../../core/services/roles-api.service';
import { SchoolBranchesApiService } from '../../schools/school-branches-api.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Gender } from '../../../core/enums/gender.enum';
import { RoleName } from '../../../core/enums/role-name.enum';
import { SchoolBranch } from '../../../core/models/school.model';
import { CustomValidators } from '../../../shared/validators/custom-validators';

@Component({
  selector: 'app-teacher-form',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatCardModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './teacher-form.component.html',
  styleUrl: './teacher-form.component.scss',
})
export class TeacherFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly teachersApi = inject(TeachersApiService);
  private readonly usersApi = inject(UsersApiService);
  private readonly rolesApi = inject(RolesApiService);
  private readonly schoolBranchesApi = inject(SchoolBranchesApiService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly genders = [
    { value: Gender.Male, label: 'Male' },
    { value: Gender.Female, label: 'Female' },
    { value: Gender.Other, label: 'Other' },
  ];

  protected readonly saving = signal(false);
  protected readonly teacherId = signal<string | null>(null);
  protected readonly existingUserId = signal<string | null>(null);
  protected readonly isEditMode = signal(false);
  protected readonly schoolBranches = signal<SchoolBranch[]>([]);

  private teacherRoleId = '';

  protected readonly form = this.fb.nonNullable.group({
    employeeCode: ['', Validators.required],
    firstName: ['', [Validators.required, CustomValidators.noWhitespace()]],
    lastName: ['', [Validators.required, CustomValidators.noWhitespace()]],
    gender: [Gender.Male, Validators.required],
    dob: ['', Validators.required],
    qualification: ['', Validators.required],
    experience: [0, [Validators.required, Validators.min(0)]],
    phoneNumber: ['', [Validators.required, CustomValidators.phoneNumber()]],
    email: ['', [Validators.required, Validators.email]],
    joiningDate: ['', Validators.required],
    profileImage: [''],
    schoolBranchId: ['', Validators.required],
    password: [''],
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
    this.rolesApi.getAll().subscribe((roles) => {
      this.teacherRoleId = roles.find((r) => r.roleName === RoleName.Teacher)?.id ?? '';
    });
    this.schoolBranchesApi.getAll({ pageSize: 100 }).subscribe((result) => this.schoolBranches.set(result.items));

    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.teacherId.set(id);
      this.isEditMode.set(true);
      this.form.controls.password.clearValidators();
      this.teachersApi.getById(id).subscribe((teacher) => {
        this.existingUserId.set(teacher.userId);
        this.form.patchValue({
          ...teacher,
          profileImage: teacher.profileImage ?? '',
          address: { ...teacher.address, addressLine2: teacher.address.addressLine2 ?? '' },
        });
      });
    } else {
      this.form.controls.password.addValidators(CustomValidators.strongPassword());
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    const { password, ...teacherPayload } = this.form.getRawValue();
    const id = this.teacherId();

    if (id) {
      this.teachersApi.update(id, { ...teacherPayload, userId: this.existingUserId() ?? '' }).subscribe({
        next: () => this.onSaved(),
        error: () => this.onSaveError(),
      });
      return;
    }

    // Create the Teacher-role login account first, then link its id as the teacher's userId.
    this.usersApi
      .create({
        firstName: teacherPayload.firstName,
        lastName: teacherPayload.lastName,
        email: teacherPayload.email,
        phoneNumber: teacherPayload.phoneNumber,
        password,
        roleId: this.teacherRoleId,
        schoolBranchId: teacherPayload.schoolBranchId,
        profilePicture: teacherPayload.profileImage,
      })
      .pipe(switchMap((user) => this.teachersApi.create({ ...teacherPayload, userId: user.id })))
      .subscribe({
        next: () => this.onSaved(),
        error: () => this.onSaveError(),
      });
  }

  private onSaved(): void {
    this.notifications.success(this.teacherId() ? 'Teacher updated.' : 'Teacher created.');
    this.router.navigate(['/teachers']);
  }

  private onSaveError(): void {
    this.saving.set(false);
    this.notifications.error('Unable to save teacher.');
  }

  cancel(): void {
    this.router.navigate(['/teachers']);
  }
}
