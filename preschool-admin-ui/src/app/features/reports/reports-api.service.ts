import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApiService } from '../../core/services/base-api.service';
import { API_ENDPOINTS } from '../../core/constants/api-endpoints.constant';
import { AttendanceReportItem, DailyCheckInOutReportItem, ReportFilter } from '../../core/models/report.model';

/** Wraps the POST /api/Reports/* endpoints (BaseApiService.post since reports aren't paged CRUD lists). */
@Injectable({ providedIn: 'root' })
export class ReportsApiService extends BaseApiService {
  getAttendanceReport(filter: ReportFilter = {}): Observable<AttendanceReportItem[]> {
    return this.post<AttendanceReportItem[], ReportFilter>(API_ENDPOINTS.reports.attendance, filter);
  }

  getDailyCheckInOutReport(filter: ReportFilter = {}): Observable<DailyCheckInOutReportItem[]> {
    return this.post<DailyCheckInOutReportItem[], ReportFilter>(API_ENDPOINTS.reports.dailyCheckInOut, filter);
  }
}
