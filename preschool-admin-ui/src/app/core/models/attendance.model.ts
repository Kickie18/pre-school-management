import { AttendanceStatus } from '../enums/attendance-status.enum';

export interface Attendance {
  id: string;
  studentId: string;
  classId: string;
  date: string;
  status: AttendanceStatus;
  remarks?: string | null;
}

export type CreateAttendanceRequest = Omit<Attendance, 'id'>;
export type UpdateAttendanceRequest = CreateAttendanceRequest;
