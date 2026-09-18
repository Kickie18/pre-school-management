/** Matches ReportFilterDto on the API — all fields optional, sent as POST body to /api/Reports/*. */
export interface ReportFilter {
  fromDate?: string;
  toDate?: string;
  classId?: string;
  teacherId?: string;
  studentId?: string;
}

export interface AttendanceReportItem {
  status: string;
  count: number;
}

export interface DailyCheckInOutReportItem {
  studentId: string;
  checkInTime: string;
  checkOutTime?: string | null;
  pickupPerson: string;
  pickupRelationship: string;
}
