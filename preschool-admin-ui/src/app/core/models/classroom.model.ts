export interface ClassRoom {
  id: string;
  className: string;
  ageGroup: string;
  capacity: number;
  schoolBranchId: string;
  teacherId?: string | null;
}

export type CreateClassRoomRequest = Omit<ClassRoom, 'id'>;
export type UpdateClassRoomRequest = CreateClassRoomRequest;
