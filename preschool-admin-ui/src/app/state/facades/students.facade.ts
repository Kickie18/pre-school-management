import { Injectable, inject } from '@angular/core';
import { catchError, of, tap } from 'rxjs';
import { StudentsApiService } from '../../features/students/students-api.service';
import { StudentsSignalStore } from '../signals/students.state';
import { PagedQuery } from '../../core/models/paged-result.model';
import { CreateStudentRequest, Student, UpdateStudentRequest } from '../../core/models/student.model';
import { NotificationService } from '../../core/services/notification.service';
import { APP_CONSTANTS } from '../../core/constants/app.constants';

/** Facade combining the Students CRUD API with signal state; the only surface features should call. */
@Injectable({ providedIn: 'root' })
export class StudentsFacade {
  private readonly api = inject(StudentsApiService);
  private readonly store = inject(StudentsSignalStore);
  private readonly notifications = inject(NotificationService);

  readonly items = this.store.items;
  readonly totalCount = this.store.totalCount;
  readonly pageNumber = this.store.pageNumber;
  readonly pageSize = this.store.pageSize;
  readonly loading = this.store.loading;
  readonly error = this.store.error;
  readonly isEmpty = this.store.isEmpty;
  readonly selected = this.store.selected;

  load(query: PagedQuery = {}): void {
    this.store.patchQuery(query);
    const merged: PagedQuery = {
      pageNumber: 1,
      pageSize: APP_CONSTANTS.defaultPageSize,
      ...this.store.getQuery(),
    };

    this.store.setLoading(true);
    this.api
      .getAll(merged)
      .pipe(
        tap((result) =>
          this.store.setPage({
            items: result.items,
            totalCount: result.totalCount,
            pageNumber: result.pageNumber,
            pageSize: result.pageSize,
          }),
        ),
        catchError(() => {
          this.store.setError('Unable to load students.');
          return of(null);
        }),
      )
      .subscribe();
  }

  loadById(id: string): void {
    this.api.getById(id).subscribe({
      next: (student) => this.store.setSelected(student),
      error: () => this.notifications.error('Unable to load student details.'),
    });
  }

  create(payload: CreateStudentRequest): void {
    this.api.create(payload).subscribe({
      next: () => {
        this.notifications.success('Student created successfully.');
        this.load();
      },
      error: () => this.notifications.error('Unable to create student.'),
    });
  }

  update(id: string, payload: UpdateStudentRequest): void {
    this.api.update(id, payload).subscribe({
      next: () => {
        this.notifications.success('Student updated successfully.');
        this.load();
      },
      error: () => this.notifications.error('Unable to update student.'),
    });
  }

  remove(id: string): void {
    this.api.remove(id).subscribe({
      next: () => {
        this.notifications.success('Student removed successfully.');
        this.load();
      },
      error: () => this.notifications.error('Unable to remove student.'),
    });
  }

  clearSelected(): void {
    this.store.setSelected(null);
  }
}
