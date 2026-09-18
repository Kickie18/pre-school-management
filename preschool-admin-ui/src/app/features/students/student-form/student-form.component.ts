import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatCardModule } from '@angular/material/card';
import { forkJoin } from 'rxjs';
import { StudentsApiService } from '../students-api.service';
import { ClassroomsApiService } from '../../classrooms/classrooms-api.service';
import { ParentsApiService } from '../../parents/parents-api.service';
import { SchoolBranchesApiService } from '../../schools/school-branches-api.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Gender } from '../../../core/enums/gender.enum';
import { StudentStatus, StudentStatusLabels } from '../../../core/enums/student-status.enum';
import { ClassRoom } from '../../../core/models/classroom.model';
import { Parent } from '../../../core/models/parent.model';
import { SchoolBranch } from '../../../core/models/school.model';
import { CustomValidators } from '../../../shared/validators/custom-validators';

@Component({
  selector: 'app-student-form',
  standalone: true,
  imports: [
    CommonModule,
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
  templateUrl: './student-form.component.html',
  styleUrl: './student-form.component.scss',
})
export class StudentFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly studentsApi = inject(StudentsApiService);
  private readonly classroomsApi = inject(ClassroomsApiService);
  private readonly parentsApi = inject(ParentsApiService);
  private readonly schoolBranchesApi = inject(SchoolBranchesApiService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly genders = [
    { value: Gender.Male, label: 'Male' },
    { value: Gender.Female, label: 'Female' },
    { value: Gender.Other, label: 'Other' },
  ];
  protected readonly statuses = Object.entries(StudentStatusLabels).map(([value, label]) => ({
    value: Number(value) as StudentStatus,
    label,
  }));

  protected readonly classrooms = signal<ClassRoom[]>([]);
  protected readonly parents = signal<Parent[]>([]);
  protected readonly schoolBranches = signal<SchoolBranch[]>([]);
  protected readonly saving = signal(false);
  protected readonly studentId = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    admissionNumber: ['', Validators.required],
    rollNumber: [''],
    firstName: ['', [Validators.required, CustomValidators.noWhitespace()]],
    lastName: ['', [Validators.required, CustomValidators.noWhitespace()]],
    gender: [Gender.Male, Validators.required],
    dob: ['', Validators.required],
    bloodGroup: ['', Validators.required],
    address: this.fb.nonNullable.group({
      addressLine1: ['', Validators.required],
      addressLine2: [''],
      city: ['', Validators.required],
      state: ['', Validators.required],
      postalCode: ['', Validators.required],
      country: ['', Validators.required],
    }),
    joiningDate: ['', Validators.required],
    classId: ['', Validators.required],
    parentId: ['', Validators.required],
    schoolBranchId: ['', Validators.required],
    profilePicture: [''],
    status: [StudentStatus.Active, Validators.required],
  });

  ngOnInit(): void {
    forkJoin({
      classrooms: this.classroomsApi.getAll({ pageSize: 100 }),
      parents: this.parentsApi.getAll({ pageSize: 100 }),
      schoolBranches: this.schoolBranchesApi.getAll({ pageSize: 100 }),
    }).subscribe(({ classrooms, parents, schoolBranches }) => {
      this.classrooms.set(classrooms.items);
      this.parents.set(parents.items);
      this.schoolBranches.set(schoolBranches.items);
    });

    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.studentId.set(id);
      this.studentsApi.getById(id).subscribe((student) =>
        this.form.patchValue({
          ...student,
          rollNumber: student.rollNumber ?? '',
          profilePicture: student.profilePicture ?? '',
          address: { ...student.address, addressLine2: student.address.addressLine2 ?? '' },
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
    const id = this.studentId();
    const request$ = id ? this.studentsApi.update(id, payload) : this.studentsApi.create(payload);

    request$.subscribe({
      next: () => {
        this.notifications.success(id ? 'Student updated.' : 'Student created.');
        this.router.navigate(['/students']);
      },
      error: () => {
        this.saving.set(false);
        this.notifications.error('Unable to save student.');
      },
    });
  }

  cancel(): void {
    this.router.navigate(['/students']);
  }
}
