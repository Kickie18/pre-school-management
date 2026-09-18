import { Address } from './address.model';
import { Gender } from '../enums/gender.enum';

export interface Teacher {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  gender: Gender;
  dob: string;
  qualification: string;
  experience: number;
  phoneNumber: string;
  email: string;
  joiningDate: string;
  profileImage?: string | null;
  schoolBranchId: string;
  userId: string;
  address: Address;
}

export type CreateTeacherRequest = Omit<Teacher, 'id'>;
export type UpdateTeacherRequest = CreateTeacherRequest;
