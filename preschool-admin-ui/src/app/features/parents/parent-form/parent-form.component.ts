import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { switchMap } from 'rxjs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { ParentsApiService } from '../parents-api.service';
import { UsersApiService } from '../../../core/services/users-api.service';
import { RolesApiService } from '../../../core/services/roles-api.service';
import { SchoolBranchesApiService } from '../../schools/school-branches-api.service';
import { NotificationService } from '../../../core/services/notification.service';
import { RoleName } from '../../../core/enums/role-name.enum';
import { SchoolBranch } from '../../../core/models/school.model';
import { CustomValidators } from '../../../shared/validators/custom-validators';

@Component({
  selector: 'app-parent-form',
  standalone: true,
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule, MatCardModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './parent-form.component.html',
  styleUrl: './parent-form.component.scss',
})
export class ParentFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly parentsApi = inject(ParentsApiService);
  private readonly usersApi = inject(UsersApiService);
  private readonly rolesApi = inject(RolesApiService);
  private readonly schoolBranchesApi = inject(SchoolBranchesApiService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly saving = signal(false);
  protected readonly parentId = signal<string | null>(null);
  protected readonly existingUserId = signal<string | null>(null);
  protected readonly isEditMode = signal(false);
  protected readonly schoolBranches = signal<SchoolBranch[]>([]);

  private parentRoleId = '';

  protected readonly form = this.fb.nonNullable.group({
    fatherName: ['', [Validators.required, CustomValidators.noWhitespace()]],
    motherName: ['', [Validators.required, CustomValidators.noWhitespace()]],
    email: ['', [Validators.required, Validators.email]],
    phoneNumber: ['', [Validators.required, CustomValidators.phoneNumber()]],
    address: ['', Validators.required],
    occupation: ['', Validators.required],
    schoolBranchId: ['', Validators.required],
    loginFirstName: [''],
    loginLastName: [''],
    password: [''],
  });

  ngOnInit(): void {
    this.rolesApi.getAll().subscribe((roles) => {
      this.parentRoleId = roles.find((r) => r.roleName === RoleName.Parent)?.id ?? '';
    });
    this.schoolBranchesApi.getAll({ pageSize: 100 }).subscribe((result) => this.schoolBranches.set(result.items));

    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.parentId.set(id);
      this.isEditMode.set(true);
      this.parentsApi.getById(id).subscribe((parent) => {
        this.existingUserId.set(parent.userId);
        this.form.patchValue(parent);
      });
    } else {
      this.form.controls.loginFirstName.addValidators([Validators.required, CustomValidators.noWhitespace()]);
      this.form.controls.loginLastName.addValidators([Validators.required, CustomValidators.noWhitespace()]);
      this.form.controls.password.addValidators([Validators.required, CustomValidators.strongPassword()]);
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    const { loginFirstName, loginLastName, password, ...parentPayload } = this.form.getRawValue();
    const id = this.parentId();

    if (id) {
      this.parentsApi.update(id, { ...parentPayload, userId: this.existingUserId() ?? '' }).subscribe({
        next: () => this.onSaved(),
        error: () => this.onSaveError(),
      });
      return;
    }

    // Create the Parent-role login account first, then link its id as the parent's userId.
    this.usersApi
      .create({
        firstName: loginFirstName,
        lastName: loginLastName,
        email: parentPayload.email,
        phoneNumber: parentPayload.phoneNumber,
        password,
        roleId: this.parentRoleId,
        schoolBranchId: parentPayload.schoolBranchId,
      })
      .pipe(switchMap((user) => this.parentsApi.create({ ...parentPayload, userId: user.id })))
      .subscribe({
        next: () => this.onSaved(),
        error: () => this.onSaveError(),
      });
  }

  private onSaved(): void {
    this.notifications.success(this.parentId() ? 'Parent updated.' : 'Parent created.');
    this.router.navigate(['/parents']);
  }

  private onSaveError(): void {
    this.saving.set(false);
    this.notifications.error('Unable to save parent.');
  }

  cancel(): void {
    this.router.navigate(['/parents']);
  }
}
