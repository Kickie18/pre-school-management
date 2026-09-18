import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { BaseApiService } from './base-api.service';
import { API_ENDPOINTS } from '../constants/api-endpoints.constant';
import { Role } from '../models/role.model';

@Injectable({ providedIn: 'root' })
export class RolesApiService extends BaseApiService {
  getAll(): Observable<Role[]> {
    // BaseCrudController returns a paged envelope even for /api/Roles.
    return this.getPaged<Role>(API_ENDPOINTS.roles, { pageSize: 100 }).pipe(map((result) => result.items));
  }
}
