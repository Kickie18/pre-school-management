# Kridaverse School Management

An Angular 22 school management app with a login screen, sidebar/header shell, and every module in the navigation. All data comes from the .NET 8 + EF Core REST API in [`../Kridashala.Backend`](../Kridashala.Backend/README.md) (SQL Server, code-first migrations).

## Run

Start the API first, then the UI. The dev server proxies `/api` and `/uploads` to `http://localhost:5248` (see `proxy.conf.json`).

```bash
# terminal 1 – API (Development: migrates LocalDB and seeds demo data)
cd ../Kridashala.Backend
dotnet run --project src/Kridashala.Api --launch-profile http

# terminal 2 – UI
npm install
npm start          # http://localhost:4200
npm run build      # production build → dist/kridaverse
```

**Demo login (Schools tab):** mobile `9876543210`, password `demo1234`. You can also use **Login with OTP** (OTP `1234` in Development).
Use **Reload data** in the avatar menu to refetch everything from the server. To reset the demo data, drop the `KridashalaDb` database and restart the API.
The **Families** tab only accepts parent accounts and points them to the parent app. Parents are served by the API's `/api/family/*` endpoints.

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
| Shell | — | Collapsible accordion sidebar (off-canvas below 900px), school switcher, **Ask Kridaverse** assistant that answers from local data, tutorials, notifications, support chat |

`/my-tasks` and `/scheduled-posts` show **Access Denied**, as they do in the original app for this role.

## Structure

```
src/app/
  core/     api.ts (HttpClient wrapper, JWT interceptor), data.service.ts (signal store loaded from / saved to the API), models.ts, auth, toast, nav, csv helpers
  shared/   icon.ts (inline SVG icons), ui.ts (modal, program tabs, child picker, empty/denied states)
  layout/   shell (sidebar + header + assistant)
  pages/    one file per module group; routes are lazy-loaded in app.routes.ts
```
