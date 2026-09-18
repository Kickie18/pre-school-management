import { RoleName } from '../enums/role-name.enum';

export interface AuthUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  roleName: RoleName | string;
  schoolBranchId: string | null;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponseData {
  accessToken: string;
  refreshToken: string;
  expiresIn?: number;
  user: AuthUser;
}

export interface RefreshTokenRequest {
  accessToken: string;
  refreshToken: string;
}
