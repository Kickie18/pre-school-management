export enum StudentStatus {
  Active = 1,
  Transferred = 2,
  Inactive = 3,
}

export const StudentStatusLabels: Record<StudentStatus, string> = {
  [StudentStatus.Active]: 'Active',
  [StudentStatus.Transferred]: 'Transferred',
  [StudentStatus.Inactive]: 'Inactive',
};
