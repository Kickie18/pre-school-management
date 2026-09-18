export interface FeeStructure {
  id: string;
  classId: string;
  feeType: string;
  amount: number;
  dueDate: string;
}

export type CreateFeeStructureRequest = Omit<FeeStructure, 'id'>;
export type UpdateFeeStructureRequest = CreateFeeStructureRequest;
