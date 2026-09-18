import { Injectable, computed } from '@angular/core';
import { createSignalStore } from '../store/create-signal-store';
import { Student } from '../../core/models/student.model';
import { PagedQuery } from '../../core/models/paged-result.model';
import { APP_CONSTANTS } from '../../core/constants/app.constants';

export interface StudentsState {
  items: Student[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  query: PagedQuery;
  loading: boolean;
  error: string | null;
  selected: Student | null;
}

const initialState: StudentsState = {
  items: [],
  totalCount: 0,
  pageNumber: 1,
  pageSize: APP_CONSTANTS.defaultPageSize,
  query: {},
  loading: false,
  error: null,
  selected: null,
};

@Injectable({ providedIn: 'root' })
export class StudentsSignalStore {
  private readonly store = createSignalStore<StudentsState>(initialState);

  readonly items = this.store.select((s) => s.items);
  readonly totalCount = this.store.select((s) => s.totalCount);
  readonly pageNumber = this.store.select((s) => s.pageNumber);
  readonly pageSize = this.store.select((s) => s.pageSize);
  readonly loading = this.store.select((s) => s.loading);
  readonly error = this.store.select((s) => s.error);
  readonly selected = this.store.select((s) => s.selected);
  readonly isEmpty = computed(() => !this.loading() && this.items().length === 0);

  setLoading(loading: boolean): void {
    this.store.patch({ loading });
  }

  setPage(data: { items: Student[]; totalCount: number; pageNumber: number; pageSize: number }): void {
    this.store.patch({ ...data, loading: false, error: null });
  }

  setError(error: string): void {
    this.store.patch({ error, loading: false });
  }

  setSelected(student: Student | null): void {
    this.store.patch({ selected: student });
  }

  patchQuery(query: PagedQuery): void {
    this.store.patch({ query: { ...this.store.state().query, ...query } });
  }

  getQuery(): PagedQuery {
    return this.store.state().query;
  }
}
