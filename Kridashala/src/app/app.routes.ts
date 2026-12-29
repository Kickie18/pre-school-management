import { Routes } from '@angular/router';
import { authGuard, familyGuard, guestGuard } from './core/auth.service';

const page = (title: string) => `${title} | Kridaverse`;

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'home' },
  { path: 'school-login', title: page('Login'), canActivate: [guestGuard], loadComponent: () => import('./pages/auth').then((m) => m.Login) },
  { path: 'register', title: page('Register'), canActivate: [guestGuard], loadComponent: () => import('./pages/auth').then((m) => m.Register) },
  { path: 'family', title: page('Family'), canActivate: [familyGuard], loadComponent: () => import('./pages/family').then((m) => m.Family) },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/shell').then((m) => m.Shell),
    children: [
      { path: 'home', title: page('Home'), loadComponent: () => import('./pages/mobile-home').then((m) => m.HomeEntry) },

      { path: 'children-attendance', title: page('Children Attendance'), data: { kind: 'child' }, loadComponent: () => import('./pages/attendance').then((m) => m.Attendance) },
      { path: 'staff-attendance', title: page('Staff Attendance'), data: { kind: 'staff' }, loadComponent: () => import('./pages/attendance').then((m) => m.Attendance) },

      { path: 'diary', title: page('Diary'), data: { type: 'diary' }, loadComponent: () => import('./pages/activity-form').then((m) => m.ActivityForm) },
      { path: 'parent-notes', title: page('Parent Notes'), loadComponent: () => import('./pages/communication').then((m) => m.ParentNotes) },
      { path: 'staff-connect', title: page('Staff Connect'), loadComponent: () => import('./pages/communication').then((m) => m.StaffConnect) },
      { path: 'notice-board', title: page('Notice Board'), loadComponent: () => import('./pages/communication').then((m) => m.NoticeBoard) },

      { path: 'photos', title: page('Photos'), data: { type: 'photos' }, loadComponent: () => import('./pages/activity-form').then((m) => m.ActivityForm) },
      { path: 'videos', title: page('Videos'), data: { type: 'videos' }, loadComponent: () => import('./pages/activity-form').then((m) => m.ActivityForm) },
      { path: 'albums', title: page('Albums'), loadComponent: () => import('./pages/communication').then((m) => m.Albums) },

      { path: 'play-and-learn', title: page('Play and Learn'), data: { type: 'play' }, loadComponent: () => import('./pages/activity-form').then((m) => m.ActivityForm) },
      { path: 'observation', title: page('Observation'), data: { type: 'observation' }, loadComponent: () => import('./pages/activity-form').then((m) => m.ActivityForm) },
      { path: 'star', title: page('Star'), data: { type: 'star' }, loadComponent: () => import('./pages/activity-form').then((m) => m.ActivityForm) },
      { path: 'food', title: page('Food'), data: { type: 'food' }, loadComponent: () => import('./pages/activity-form').then((m) => m.ActivityForm) },
      { path: 'sleep', title: page('Sleep'), data: { type: 'sleep' }, loadComponent: () => import('./pages/activity-form').then((m) => m.ActivityForm) },
      { path: 'potty', title: page('Potty'), data: { type: 'potty' }, loadComponent: () => import('./pages/activity-form').then((m) => m.ActivityForm) },
      { path: 'health', title: page('Health'), data: { type: 'health' }, loadComponent: () => import('./pages/activity-form').then((m) => m.ActivityForm) },

      // Mirrors the original app, where these modules are permission-gated for this role.
      { path: 'my-tasks', title: page('My Tasks'), loadComponent: () => import('./shared/ui').then((m) => m.AccessDenied) },
      { path: 'scheduled-posts', title: page('Scheduled Posts'), loadComponent: () => import('./shared/ui').then((m) => m.AccessDenied) },

      { path: 'learning-management-system', title: page('LMS'), loadComponent: () => import('./pages/academics').then((m) => m.Lms) },
      { path: 'assessments', title: page('Assessments'), loadComponent: () => import('./pages/academics').then((m) => m.Assessments) },

      { path: 'billing/program-invoices', title: page('Fee Invoices'), loadComponent: () => import('./pages/accounts').then((m) => m.FeeInvoices) },
      { path: 'expenses', title: page('Expenses'), loadComponent: () => import('./pages/accounts').then((m) => m.Expenses) },

      { path: 'enquiries', title: page('Enquiries'), loadComponent: () => import('./pages/operations').then((m) => m.Enquiries) },
      { path: 'calendar', title: page('Calendar'), loadComponent: () => import('./pages/operations').then((m) => m.Calendar) },
      { path: 'inventory/current-stock', title: page('Inventory'), loadComponent: () => import('./pages/operations').then((m) => m.Inventory) },

      { path: 'school-activity-log', title: page('School Activity Log'), loadComponent: () => import('./pages/history').then((m) => m.SchoolActivityLog) },
      { path: 'child-activity-log', title: page('Child Activity Log'), loadComponent: () => import('./pages/history').then((m) => m.ChildActivityLog) },
      { path: 'media-library', title: page('Media Library'), loadComponent: () => import('./pages/history').then((m) => m.MediaLibrary) },

      { path: 'programs', title: page('Programs'), loadComponent: () => import('./pages/profiles').then((m) => m.Programs) },
      { path: 'children-profiles', title: page('Children Profiles'), loadComponent: () => import('./pages/profiles').then((m) => m.ChildrenProfiles) },
      { path: 'staff-profiles', title: page('Staff Profiles'), loadComponent: () => import('./pages/profiles').then((m) => m.StaffProfiles) },
      { path: 'school-profile', title: page('School Profile'), loadComponent: () => import('./pages/profiles').then((m) => m.SchoolProfile) },
      { path: 'driver-profiles', title: page('Driver Profiles'), loadComponent: () => import('./pages/profiles').then((m) => m.DriverProfiles) },
      { path: 'deactivated-profiles', title: page('Deactivated Profiles'), data: { status: 'deactivated' }, loadComponent: () => import('./pages/profiles').then((m) => m.StatusProfiles) },
      { path: 'graduated-profiles', title: page('Graduated Profiles'), data: { status: 'graduated' }, loadComponent: () => import('./pages/profiles').then((m) => m.StatusProfiles) },
      { path: 'archived-data', title: page('Archived Data'), data: { status: 'archived' }, loadComponent: () => import('./pages/profiles').then((m) => m.StatusProfiles) },

      { path: 'parent-invite', title: page('Parent Invite'), data: { kind: 'parent' }, loadComponent: () => import('./pages/people').then((m) => m.Invites) },
      { path: 'staff-invite', title: page('Staff Invite'), data: { kind: 'staff' }, loadComponent: () => import('./pages/people').then((m) => m.Invites) },
      { path: 'driver-invite', title: page('Driver Invite'), data: { kind: 'driver' }, loadComponent: () => import('./pages/people').then((m) => m.Invites) },

      { path: 'id-cards/children', title: page('ID Cards – Children'), data: { kind: 'child' }, loadComponent: () => import('./pages/people').then((m) => m.IdCards) },
      { path: 'id-cards/staff', title: page('ID Cards – Staff'), data: { kind: 'staff' }, loadComponent: () => import('./pages/people').then((m) => m.IdCards) },
    ],
  },
  { path: '**', redirectTo: 'home' },
];
