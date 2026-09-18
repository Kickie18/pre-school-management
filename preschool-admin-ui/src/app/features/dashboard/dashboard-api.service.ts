import { Injectable } from '@angular/core';
import { BaseApiService } from '../../core/services/base-api.service';
import { API_ENDPOINTS } from '../../core/constants/api-endpoints.constant';
import { DashboardSummary } from '../../core/models/dashboard.model';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class DashboardApiService extends BaseApiService {
  getSummary(): Observable<DashboardSummary> {
    return this.get<DashboardSummary>(`${API_ENDPOINTS.dashboard}/summary`);
  }
}
