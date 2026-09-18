import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { ClassroomsApiService } from '../classrooms-api.service';
import { SchoolBranchesApiService } from '../../schools/school-branches-api.service';
import { TeachersApiService } from '../../teachers/teachers-api.service';
import { NotificationService } from '../../../core/services/notification.service';
import { SchoolBranch } from '../../../core/models/school.model';
import { Teacher } from '../../../core/models/teacher.model';

@Component({
  selector: 'app-classroom-form',
  standalone: true,
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule, MatCardModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './classroom-form.component.html',
  styleUrl: './classroom-form.component.scss',
})
export class ClassroomFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(ClassroomsApiService);
  private readonly schoolBranchesApi = inject(SchoolBranchesApiService);
  private readonly teachersApi = inject(TeachersApiService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly saving = signal(false);
  protected readonly classroomId = signal<string | null>(null);
  protected readonly schoolBranches = signal<SchoolBranch[]>([]);
  protected readonly teachers = signal<Teacher[]>([]);

  protected readonly form = this.fb.nonNullable.group({
    className: ['', Validators.required],
    ageGroup: ['', Validators.required],
    capacity: [0, [Validators.required, Validators.min(1)]],
    schoolBranchId: ['', Validators.required],
    teacherId: [''],
  });

  ngOnInit(): void {
    forkJoin({
      schoolBranches: this.schoolBranchesApi.getAll({ pageSize: 100 }),
      teachers: this.teachersApi.getAll({ pageSize: 100 }),
    }).subscribe(({ schoolBranches, teachers }) => {
      this.schoolBranches.set(schoolBranches.items);
      this.teachers.set(teachers.items);
    });

    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.classroomId.set(id);
      this.api.getById(id).subscribe((classroom) =>
        this.form.patchValue({ ...classroom, teacherId: classroom.teacherId ?? '' }),
      );
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    const raw = this.form.getRawValue();
    const payload = { ...raw, teacherId: raw.teacherId || null };
    const id = this.classroomId();
    const request$ = id ? this.api.update(id, payload) : this.api.create(payload);

    request$.subscribe({
      next: () => {
        this.notifications.success(id ? 'Classroom updated.' : 'Classroom created.');
        this.router.navigate(['/classrooms']);
      },
      error: () => {
        this.saving.set(false);
        this.notifications.error('Unable to save classroom.');
      },
    });
  }

  cancel(): void {
    this.router.navigate(['/classrooms']);
  }
}
