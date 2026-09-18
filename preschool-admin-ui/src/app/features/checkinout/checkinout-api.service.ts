import { Injectable } from '@angular/core';
import { CrudService } from '../../core/services/crud.service';
import { API_ENDPOINTS } from '../../core/constants/api-endpoints.constant';
import { CreateCheckInOutRequest, StudentCheckInOut, UpdateCheckInOutRequest } from '../../core/models/checkinout.model';

@Injectable({ providedIn: 'root' })
export class CheckInOutApiService extends CrudService<StudentCheckInOut, CreateCheckInOutRequest, UpdateCheckInOutRequest> {
  protected readonly resourcePath = API_ENDPOINTS.checkInOuts;
}
