export interface NavItem { label: string; icon: string; path?: string; children?: { label: string; path: string }[]; }

export const NAV: NavItem[] = [
  { label: 'Attendance', icon: 'attendance', children: [
    { label: 'Children Attendance', path: '/children-attendance' },
    { label: 'Staff Attendance', path: '/staff-attendance' },
  ] },
  { label: 'Communication', icon: 'message', children: [
    { label: 'Diary', path: '/diary' },
    { label: 'Parent Notes', path: '/parent-notes' },
    { label: 'Staff Connect', path: '/staff-connect' },
    { label: 'Notice Board', path: '/notice-board' },
  ] },
  { label: 'Share Media', icon: 'camera', children: [
    { label: 'Photos', path: '/photos' },
    { label: 'Videos', path: '/videos' },
    { label: 'Albums', path: '/albums' },
  ] },
  { label: 'Activities', icon: 'activity', children: [
    { label: 'Play and Learn', path: '/play-and-learn' },
    { label: 'Observation', path: '/observation' },
    { label: 'Star', path: '/star' },
    { label: 'Food', path: '/food' },
    { label: 'Sleep', path: '/sleep' },
    { label: 'Potty', path: '/potty' },
    { label: 'Health', path: '/health' },
  ] },
  { label: 'My Tasks', icon: 'tasks', path: '/my-tasks' },
  { label: 'Academics', icon: 'academics', children: [
    { label: 'Learning Management System (LMS)', path: '/learning-management-system' },
    { label: 'Assessments', path: '/assessments' },
  ] },
  { label: 'Accounts', icon: 'wallet', children: [
    { label: 'Fee Invoices', path: '/billing/program-invoices' },
    { label: 'Expenses', path: '/expenses' },
  ] },
  { label: 'Enquiries', icon: 'phone', path: '/enquiries' },
  { label: 'Calendar', icon: 'calendar', path: '/calendar' },
  { label: 'Inventory', icon: 'box', path: '/inventory/current-stock' },
  { label: 'History', icon: 'history', children: [
    { label: 'School Activity Log', path: '/school-activity-log' },
    { label: 'Child Activity Log', path: '/child-activity-log' },
    { label: 'Scheduled Posts', path: '/scheduled-posts' },
    { label: 'Media Library', path: '/media-library' },
  ] },
  { label: 'Profiles', icon: 'users', children: [
    { label: 'Programs', path: '/programs' },
    { label: 'Children Profiles', path: '/children-profiles' },
    { label: 'Staff Profiles', path: '/staff-profiles' },
    { label: 'School Profile', path: '/school-profile' },
    { label: 'Driver Profiles', path: '/driver-profiles' },
    { label: 'Deactivated Profiles', path: '/deactivated-profiles' },
    { label: 'Graduated Profiles', path: '/graduated-profiles' },
    { label: 'Archived Data', path: '/archived-data' },
  ] },
  { label: 'Invites', icon: 'mail', children: [
    { label: 'Parent Invite', path: '/parent-invite' },
    { label: 'Staff Invite', path: '/staff-invite' },
    { label: 'Driver Invite', path: '/driver-invite' },
  ] },
  { label: 'ID Cards', icon: 'idcard', children: [
    { label: 'Children', path: '/id-cards/children' },
    { label: 'Staff', path: '/id-cards/staff' },
  ] },
];
