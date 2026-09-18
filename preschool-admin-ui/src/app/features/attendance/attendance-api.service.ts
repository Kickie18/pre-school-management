import { Injectable } from '@angular/core';
import { CrudService } from '../../core/services/crud.service';
import { API_ENDPOINTS } from '../../core/constants/api-endpoints.constant';
import { Attendance, CreateAttendanceRequest, UpdateAttendanceRequest } from '../../core/models/attendance.model';

@Injectable({ providedIn: 'root' })
export class AttendanceApiService extends CrudService<Attendance, CreateAttendanceRequest, UpdateAttendanceRequest> {
  protected readonly resourcePath = API_ENDPOINTS.attendances;
}
