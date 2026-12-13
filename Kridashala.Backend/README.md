# Kridashala Backend (.NET 8 + EF Core, code-first)

REST API for the [Kridashala / Kridaverse Angular app](../Kridashala/README.md), which calls it through its dev-server proxy (`/api`, `/uploads`). All data is stored in SQL Server through Entity Framework Core. The schema is **code-first**. Applying the migrations creates every table, key, index and relationship on any SQL Server, including LocalDB.

```
Kridashala.Backend/
  src/Kridashala.Domain/          Entities + enums (no dependencies)
  src/Kridashala.Infrastructure/  DbContext, Fluent configurations, Migrations, seeders
  src/Kridashala.Api/             Controllers, DTOs (Contracts), JWT auth, services
  database/                       Generated idempotent SQL script (for DBAs)
  .config/dotnet-tools.json       Pinned dotnet-ef 8.0.34 tool
  nuget.config                    Solution-scoped package source (nuget.org)
```

## Quick start (LocalDB)

```powershell
cd Kridashala.Backend
dotnet tool restore
dotnet run --project src/Kridashala.Api --launch-profile http
# Swagger: http://localhost:5248/swagger
```

In **Development**, startup applies pending migrations and seeds demo data that mirrors the Angular `seed.ts`:

| Login | Value |
|---|---|
| Mobile | `9876543210` |
| Password | `demo1234` |
| OTP (Development only) | `1234` |

Connection string (`appsettings.json` → `ConnectionStrings:KridashalaDb`):
`Server=(localdb)\MSSQLLocalDB;Database=KridashalaDb;Trusted_Connection=True;...`

## Migrations and other environments

Migrations live in `src/Kridashala.Infrastructure/Persistence/Migrations`. They contain schema only. Demo data comes from the optional runtime seeder (`Database:SeedDemoData`).

```powershell
# Add a migration after changing entities/configurations
dotnet ef migrations add <Name> --project src/Kridashala.Infrastructure --startup-project src/Kridashala.Api --output-dir Persistence/Migrations

# Option 1: apply to any environment from the CLI
dotnet ef database update --project src/Kridashala.Infrastructure --startup-project src/Kridashala.Api --connection "<target connection string>"

# Option 2: let the app migrate on startup
#   set Database__MigrateOnStartup=true (environment variable) or in appsettings.<Env>.json

# Option 3: hand a script to a DBA (safe to run repeatedly)
dotnet ef migrations script --idempotent --project src/Kridashala.Infrastructure --startup-project src/Kridashala.Api -o database/KridashalaDb.idempotent.sql
```

Regenerate `database/KridashalaDb.idempotent.sql` whenever you add a migration.

### Production configuration

| Setting | Notes |
|---|---|
| `ConnectionStrings__KridashalaDb` | Target SQL Server |
| `Jwt__Key` | **Required**, 32+ characters. Empty in `appsettings.json` on purpose. |
| `Database__MigrateOnStartup` / `Database__SeedDemoData` | `false` by default outside Development |
| `Otp__FixedCode` / `Otp__ExposeCode` | Development only. Leave unset in production. |
| `Storage__UploadsPath` | Folder for uploaded media. Default: `wwwroot/uploads`. Served at `/uploads`. |
| `Cors__AllowedOrigins` | Angular origin(s). Default: `http://localhost:4200`. |

`INotificationSender` only logs OTPs and invites. Replace `LoggingNotificationSender` with a real SMS or WhatsApp gateway for production.

## Workflow → API map

All endpoints are under `/api`. They require a Bearer token except `auth/register`, `auth/otp` and `auth/login`. School screens require the `SchoolAdmin` or `Staff` role. `/api/family/*` requires `Parent`.

| UI area (route) | Workflow | Endpoints |
|---|---|---|
| Auth (`/school-login`, `/register`) | Register a school with its admin. Log in with password or OTP on the Schools or Families tab. Use the school switcher. | `POST auth/register`, `POST auth/otp`, `POST auth/login`, `GET auth/me`, `POST auth/switch-school`, `POST auth/change-password` |
| Home (`/home`) | KPIs, attendance, fees, enquiry funnel, upcoming events, notifications | `GET dashboard` |
| Programs (`/programs`) | CRUD with unique names. Delete is blocked while active children are still in the program. | `programs` |
| Children (`/children-profiles`, `/deactivated-profiles`, `/graduated-profiles`, `/archived-data`) | Add or edit children (auto `KS####` reg id), move or untag program, deactivate, graduate, archive, restore | `children`, `PUT children/{id}/program`, `POST children/{id}/status`, `POST children/restore` |
| Staff / drivers (`/staff-profiles`, `/driver-profiles`) | CRUD, program assignment, routes, call-parents toggle | `staff`, `drivers`, `PUT drivers/{id}/call-parents` |
| Invites (`/parent-invite`, `/staff-invite`, `/driver-invite`) | Login status, invite or re-invite one person or in bulk | `GET invites/{parent\|staff\|driver}`, `POST invites/{target}/{id}`, `POST invites/{target}/bulk` |
| Attendance (`/children-attendance`, `/staff-attendance`) | Daily board, bulk In/Out/Absent/Leave or unmark, 7-day history, reports. Child marks are also written to the activity log. | `GET/POST attendance/{child\|staff}`, `GET attendance/{kind}/{id}/history`, `GET attendance/{kind}/report` |
| Activities (`/diary`, `/photos`, `/videos`, `/play-and-learn`, `/observation`, `/star`, `/food`, `/sleep`, `/potty`, `/health`) | One composer with the same validation and title rules as the Angular form. Templates and uploads. | `POST activities`, `diary-templates`, `POST media` (multipart) |
| History (`/school-activity-log`, `/child-activity-log`, `/media-library`) | Filterable, paged timeline with per-type counts. Media search. | `GET activity-logs`, `GET media/library` |
| Communication (`/parent-notes`, `/staff-connect`, `/notice-board`, `/albums`) | Reply to parent notes. Direct, group or broadcast chat. Notices (important, archive, edit, bulk delete). Albums. | `parent-notes`, `conversations`, `notices`, `albums` |
| Academics (`/learning-management-system`, `/assessments`) | Subjects. Lesson plans (draft → published). Scales and templates. Per-child skill scoring. | `subjects`, `lesson-plans`, `assessment-scales`, `assessment-templates`, `assessments`, `PUT assessments/{id}/scores` |
| Accounts (`/billing/program-invoices`, `/expenses`) | Per-program fee summary. Create invoices (auto `INV-####`). Record partial payments or mark paid. Expenses with status. | `invoices`, `GET invoices/summary`, `POST invoices/{id}/payments`, `POST invoices/{id}/mark-paid`, `expenses`, `GET expenses/summary` |
| Operations (`/enquiries`, `/calendar`, `/inventory/current-stock`) | Enquiry pipeline. **Enroll** turns an enquiry into a child profile. Calendar events. Stock +/−. | `enquiries`, `POST enquiries/{id}/enroll`, `GET enquiries/stats`, `calendar-events`, `inventory`, `POST inventory/{id}/adjust` |
| Tasks (`/my-tasks`) | To-dos assigned to staff | `tasks` |
| School profile (`/school-profile`) | View and edit (admin only) | `GET/PUT school` |
| Families portal | Parent sees only children registered with their mobile: feed, attendance, notices, events, invoices, notes to school | `family/*` |

Enums are serialized as camelCase strings (`"in"`, `"playAndLearn"`, `"followup"`), dates as `yyyy-MM-dd` and times as `HH:mm:ss`. Errors are returned as RFC 7807 `ProblemDetails`.

## Data model (45 tables)

- **Tenant root:** `Schools`. Every business table has `SchoolId`. A global EF query filter scopes all reads to the caller's school, which comes from the JWT `school_id` claim. One mobile number can have accounts in several schools (`Users` is unique on `SchoolId + Mobile + Role`).
- **People:** `Users`, `OtpChallenges`, `Invites`, `Programs`, `Children`, `Staff`, `StaffPrograms` (many-to-many), `Drivers`, `DriverRoutes`, `ChildAttendance` and `StaffAttendance` (unique per person per day).
- **Communication:** `ActivityLogs` with `ActivityLogChildren`, `ActivityLogStaff`, `ActivityLogTags` and `ActivityLogMedia`. Also `DiaryTemplates`, `ParentNotes`, `Conversations`, `ConversationParticipants`, `ConversationMessages`, `Notices` with `NoticePrograms`, and `Albums` with `AlbumPrograms` and `AlbumPhotos`.
- **Academics:** `Subjects`, `LessonPlans`, `AssessmentScales` with `AssessmentScaleLevels`, `AssessmentTemplates` with `AssessmentTemplateSkills`, `Assessments`, `AssessmentSkills`, and `AssessmentScores` (unique per skill and child).
- **Accounts and operations:** `Invoices` (unique number per school) with `InvoicePayments`, `Expenses`, `Enquiries` with `EnquiryLabels`, `CalendarEvents` with `CalendarEventPrograms`, `InventoryItems`, `Tasks`.

**Delete rules:** Only aggregate parts (tags, media, join rows, messages, skills, scores, payments, routes, levels) cascade from their owner. Master records (`Schools`, `Programs`, `Children`, `Staff`, `Users`, `Subjects`) are never removed by a cascade. Their delete endpoints run explicit, validated workflows, such as detaching a staff member from conversations and tasks first. This also avoids SQL Server's multiple-cascade-path errors. Enums are stored as strings, money as `decimal(18,2)`, and check constraints guard amounts and stock.
