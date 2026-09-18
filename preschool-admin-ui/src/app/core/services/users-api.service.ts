import { Injectable } from '@angular/core';
import { CrudService } from './crud.service';
import { API_ENDPOINTS } from '../constants/api-endpoints.constant';
import { CreateUserRequest, UpdateUserRequest, User } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class UsersApiService extends CrudService<User, CreateUserRequest, UpdateUserRequest> {
  protected readonly resourcePath = API_ENDPOINTS.users;
}
