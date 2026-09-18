import { Injectable } from '@angular/core';
import { CrudService } from '../../core/services/crud.service';
import { API_ENDPOINTS } from '../../core/constants/api-endpoints.constant';
import { CreateParentRequest, Parent, UpdateParentRequest } from '../../core/models/parent.model';

@Injectable({ providedIn: 'root' })
export class ParentsApiService extends CrudService<Parent, CreateParentRequest, UpdateParentRequest> {
  protected readonly resourcePath = API_ENDPOINTS.parents;
}
