export enum AttendanceStatus {
  Present = 1,
  Absent = 2,
  Late = 3,
  HalfDay = 4,
}

export const AttendanceStatusLabels: Record<AttendanceStatus, string> = {
  [AttendanceStatus.Present]: 'Present',
  [AttendanceStatus.Absent]: 'Absent',
  [AttendanceStatus.Late]: 'Late',
  [AttendanceStatus.HalfDay]: 'Half Day',
};
