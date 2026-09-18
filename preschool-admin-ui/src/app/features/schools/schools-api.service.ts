import { Injectable } from '@angular/core';
import { CrudService } from '../../core/services/crud.service';
import { API_ENDPOINTS } from '../../core/constants/api-endpoints.constant';
import { CreateSchoolRequest, School, UpdateSchoolRequest } from '../../core/models/school.model';

@Injectable({ providedIn: 'root' })
export class SchoolsApiService extends CrudService<School, CreateSchoolRequest, UpdateSchoolRequest> {
  protected readonly resourcePath = API_ENDPOINTS.schools;
}
