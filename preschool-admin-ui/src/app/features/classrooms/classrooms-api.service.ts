import { Injectable } from '@angular/core';
import { CrudService } from '../../core/services/crud.service';
import { API_ENDPOINTS } from '../../core/constants/api-endpoints.constant';
import { ClassRoom, CreateClassRoomRequest, UpdateClassRoomRequest } from '../../core/models/classroom.model';

@Injectable({ providedIn: 'root' })
export class ClassroomsApiService extends CrudService<ClassRoom, CreateClassRoomRequest, UpdateClassRoomRequest> {
  protected readonly resourcePath = API_ENDPOINTS.classRooms;
}
