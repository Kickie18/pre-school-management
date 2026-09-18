import { Address } from './address.model';
import { Gender } from '../enums/gender.enum';
import { StudentStatus } from '../enums/student-status.enum';

export interface Student {
  id: string;
  admissionNumber: string;
  rollNumber?: string | null;
  firstName: string;
  lastName: string;
  gender: Gender;
  dob: string;
  bloodGroup: string;
  address: Address;
  joiningDate: string;
  classId: string;
  parentId: string;
  schoolBranchId: string;
  profilePicture?: string | null;
  status: StudentStatus;
}

export type CreateStudentRequest = Omit<Student, 'id'>;
export type UpdateStudentRequest = CreateStudentRequest;
