import { Injectable } from '@angular/core';
import { CrudService } from '../../core/services/crud.service';
import { API_ENDPOINTS } from '../../core/constants/api-endpoints.constant';
import { CreateSchoolBranchRequest, SchoolBranch, UpdateSchoolBranchRequest } from '../../core/models/school.model';

@Injectable({ providedIn: 'root' })
export class SchoolBranchesApiService extends CrudService<SchoolBranch, CreateSchoolBranchRequest, UpdateSchoolBranchRequest> {
  protected readonly resourcePath = API_ENDPOINTS.schoolBranches;
}
