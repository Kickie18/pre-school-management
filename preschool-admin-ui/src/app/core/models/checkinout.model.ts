export interface StudentCheckInOut {
  id: string;
  studentId: string;
  checkInTime: string;
  checkOutTime?: string | null;
  pickupPerson: string;
  pickupRelationship: string;
  notes?: string | null;
}

export type CreateCheckInOutRequest = Omit<StudentCheckInOut, 'id'>;
export type UpdateCheckInOutRequest = CreateCheckInOutRequest;
