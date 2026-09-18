import { Gender } from '../enums/gender.enum';

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  roleId: string;
  roleName?: string;
  schoolBranchId: string;
  profilePicture?: string | null;
}

export interface CreateUserRequest {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  password: string;
  roleId: string;
  schoolBranchId: string;
  profilePicture?: string | null;
}

export type UpdateUserRequest = CreateUserRequest;

export { Gender };
