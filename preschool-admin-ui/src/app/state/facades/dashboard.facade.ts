import { Injectable, inject } from '@angular/core';
import { catchError, of, tap } from 'rxjs';
import { DashboardApiService } from '../../features/dashboard/dashboard-api.service';
import { ReportsApiService } from '../../features/reports/reports-api.service';
import { DashboardSignalStore } from '../signals/dashboard.state';

/** Facade: the only thing dashboard components should depend on for data + state. */
@Injectable({ providedIn: 'root' })
export class DashboardFacade {
  private readonly api = inject(DashboardApiService);
  private readonly reportsApi = inject(ReportsApiService);
  private readonly store = inject(DashboardSignalStore);

  readonly summary = this.store.summary;
  readonly attendanceReport = this.store.attendanceReport;
  readonly checkInOutReport = this.store.checkInOutReport;
  readonly loading = this.store.loading;
  readonly error = this.store.error;

  loadSummary(): void {
    this.store.setLoading(true);
    this.api
      .getSummary()
      .pipe(
        tap((summary) => this.store.setSummary(summary)),
        catchError(() => {
          this.store.setError('Unable to load dashboard summary.');
          return of(null);
        }),
      )
      .subscribe();
  }

  loadAttendanceReport(): void {
    this.reportsApi
      .getAttendanceReport()
      .pipe(
        tap((report) => this.store.setAttendanceReport(report)),
        catchError(() => of(null)),
      )
      .subscribe();
  }

  loadTodayCheckInOutReport(): void {
    const today = new Date().toISOString().slice(0, 10);
    this.reportsApi
      .getDailyCheckInOutReport({ fromDate: today })
      .pipe(
        tap((report) => this.store.setCheckInOutReport(report)),
        catchError(() => of(null)),
      )
      .subscribe();
  }
}
