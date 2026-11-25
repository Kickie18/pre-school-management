# Kriyo School Management (Angular replica)

An Angular 22 recreation of the Kriyo school web app (`school.ikriyo.com`): the same login screen, the sidebar/header shell, and every module in the navigation. All data is **fictional demo data** stored in the browser (`localStorage`). There is no backend.

## Run

```bash
npm install
npm start          # http://localhost:4200
npm run build      # production build → dist/kriyo-school
```

**Demo login:** any 10-digit mobile number with a password of 4+ characters. You can also use **Login with OTP** with OTP `1234`.
To restore the seed data, open the avatar menu and choose **Reset demo data**.

## What's included

| Area | Routes | Highlights |
|---|---|---|
| Auth | `/school-login`, `/register` | Schools/Families tabs, country codes, password ↔ OTP, route guards |
| Home | `/home` | Time-based greeting, quick links, feature cards, demo video modal |
| Attendance | `/children-attendance`, `/staff-attendance` | Stat cards, program tabs, multi-select In/Out/Absent/Leave/Unmark, date/time, 7-day history, CSV reports |
| Communication | `/diary`, `/parent-notes`, `/staff-connect`, `/notice-board` | Diary editor with AI draft and templates, parent note replies, staff chat (direct/group/broadcast), notices (important/archive/edit/bulk delete) |
| Share Media | `/photos`, `/videos`, `/albums` | Drag-and-drop uploads with previews, albums with a date filter |
| Activities | `/play-and-learn`, `/observation`, `/star`, `/food`, `/sleep`, `/potty`, `/health` | One config-driven form with validation. Every submission goes to the activity log |
| Academics | `/learning-management-system`, `/assessments` | Lesson plans (draft/publish), subjects, assessment scales/templates, per-child scoring |
| Accounts | `/billing/program-invoices`, `/expenses` | Paid/Due/Overdue summaries, per-program breakdown, mark paid, create invoice, grouping, CSV export |
| Operations | `/enquiries`, `/calendar`, `/inventory/current-stock` | Enquiry pipeline and conversion, month calendar with events, stock +/- |
| History | `/school-activity-log`, `/child-activity-log`, `/media-library` | Filterable timelines, per-child log, media search |
| Profiles | `/programs`, `/children-profiles`, `/staff-profiles`, `/school-profile`, `/driver-profiles`, `/deactivated-profiles`, `/graduated-profiles`, `/archived-data` | Full CRUD. Children can be deactivated, graduated, archived and restored |
| Invites / ID Cards | `/parent-invite`, `/staff-invite`, `/driver-invite`, `/id-cards/*` | Login status, invite/re-invite, ID card templates, print to PDF |
| Shell | — | Collapsible accordion sidebar (off-canvas below 900px), school switcher, **Ask Kriyo** assistant that answers from local data, tutorials, notifications, support chat |

`/my-tasks` and `/scheduled-posts` show **Access Denied**, as they do in the original app for this role.

## Structure

```
src/app/
  core/     data.service.ts (signal store + localStorage), seed.ts, models.ts, auth, toast, nav, csv helpers
  shared/   icon.ts (inline SVG icons), ui.ts (modal, program tabs, child picker, empty/denied states)
  layout/   shell (sidebar + header + assistant)
  pages/    one file per module group; routes are lazy-loaded in app.routes.ts
```
