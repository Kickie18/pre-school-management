export interface Parent {
  id: string;
  fatherName: string;
  motherName: string;
  email: string;
  phoneNumber: string;
  address: string;
  occupation: string;
  userId: string;
  schoolBranchId: string;
}

export type CreateParentRequest = Omit<Parent, 'id'>;
export type UpdateParentRequest = CreateParentRequest;
