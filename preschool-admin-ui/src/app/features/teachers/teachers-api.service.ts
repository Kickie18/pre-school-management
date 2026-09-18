import { Injectable } from '@angular/core';
import { CrudService } from '../../core/services/crud.service';
import { API_ENDPOINTS } from '../../core/constants/api-endpoints.constant';
import { CreateTeacherRequest, Teacher, UpdateTeacherRequest } from '../../core/models/teacher.model';

@Injectable({ providedIn: 'root' })
export class TeachersApiService extends CrudService<Teacher, CreateTeacherRequest, UpdateTeacherRequest> {
  protected readonly resourcePath = API_ENDPOINTS.teachers;
}
