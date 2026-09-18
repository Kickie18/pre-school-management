import { Address } from './address.model';

export interface School {
  id: string;
  schoolName: string;
  address: Address;
  contactNumber: string;
  email: string;
  logo?: string | null;
}

export type CreateSchoolRequest = Omit<School, 'id'>;
export type UpdateSchoolRequest = CreateSchoolRequest;

export interface SchoolBranch {
  id: string;
  schoolId: string;
  branchCode: string;
  branchName: string;
  address: string;
  phoneNumber: string;
  email: string;
}

export type CreateSchoolBranchRequest = Omit<SchoolBranch, 'id'>;
export type UpdateSchoolBranchRequest = CreateSchoolBranchRequest;
