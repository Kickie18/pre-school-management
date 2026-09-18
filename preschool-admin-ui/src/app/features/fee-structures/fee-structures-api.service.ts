import { Injectable } from '@angular/core';
import { CrudService } from '../../core/services/crud.service';
import { API_ENDPOINTS } from '../../core/constants/api-endpoints.constant';
import {
  CreateFeeStructureRequest,
  FeeStructure,
  UpdateFeeStructureRequest,
} from '../../core/models/fee-structure.model';

@Injectable({ providedIn: 'root' })
export class FeeStructuresApiService extends CrudService<FeeStructure, CreateFeeStructureRequest, UpdateFeeStructureRequest> {
  protected readonly resourcePath = API_ENDPOINTS.feeStructures;
}
