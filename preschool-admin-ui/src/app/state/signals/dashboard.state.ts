import { Injectable } from '@angular/core';
import { createSignalStore } from '../store/create-signal-store';
import { DashboardSummary } from '../../core/models/dashboard.model';
import { AttendanceReportItem, DailyCheckInOutReportItem } from '../../core/models/report.model';

export interface DashboardState {
  summary: DashboardSummary | null;
  attendanceReport: AttendanceReportItem[];
  checkInOutReport: DailyCheckInOutReportItem[];
  loading: boolean;
  error: string | null;
}

const initialState: DashboardState = {
  summary: null,
  attendanceReport: [],
  checkInOutReport: [],
  loading: false,
  error: null,
};

@Injectable({ providedIn: 'root' })
export class DashboardSignalStore {
  private readonly store = createSignalStore<DashboardState>(initialState);

  readonly summary = this.store.select((s) => s.summary);
  readonly attendanceReport = this.store.select((s) => s.attendanceReport);
  readonly checkInOutReport = this.store.select((s) => s.checkInOutReport);
  readonly loading = this.store.select((s) => s.loading);
  readonly error = this.store.select((s) => s.error);

  setLoading(loading: boolean): void {
    this.store.patch({ loading });
  }

  setSummary(summary: DashboardSummary): void {
    this.store.patch({ summary, loading: false, error: null });
  }

  setAttendanceReport(attendanceReport: AttendanceReportItem[]): void {
    this.store.patch({ attendanceReport });
  }

  setCheckInOutReport(checkInOutReport: DailyCheckInOutReportItem[]): void {
    this.store.patch({ checkInOutReport });
  }

  setError(error: string): void {
    this.store.patch({ error, loading: false });
  }
}
