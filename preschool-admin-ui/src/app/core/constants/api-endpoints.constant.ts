import { environment } from '@env/environment';

export const API_BASE_URL = environment.apiBaseUrl;

export const API_ENDPOINTS = {
  auth: {
    login: '/Auth/login',
    refresh: '/Auth/refresh',
    logout: '/Auth/logout',
  },
  roles: '/Roles',
  schools: '/Schools',
  schoolBranches: '/SchoolBranches',
  teachers: '/Teachers',
  users: '/Users',
  parents: '/Parents',
  classRooms: '/ClassRooms',
  students: '/Students',
  attendances: '/Attendances',
  checkInOuts: '/CheckInOuts',
  feeStructures: '/FeeStructures',
  payments: '/Payments',
  dashboard: '/Dashboard',
  reports: {
    attendance: '/Reports/attendance',
    dailyCheckInOut: '/Reports/daily-checkinout',
    students: '/Reports/students',
    feeCollection: '/Reports/fee-collection',
    paymentDue: '/Reports/payment-due',
    teachers: '/Reports/teachers',
    inventory: '/Reports/inventory',
  },
} as const;
