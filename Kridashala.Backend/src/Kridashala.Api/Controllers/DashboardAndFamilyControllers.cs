using Kridashala.Api.Contracts;
using Kridashala.Api.Infrastructure;
using Kridashala.Api.Services;
using Kridashala.Domain.Entities;
using Kridashala.Domain.Enums;
using Kridashala.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Kridashala.Api.Controllers;

/// <summary>Home screen KPIs and notifications.</summary>
[Route("api/dashboard")]
public class DashboardController(KridashalaDbContext db) : SchoolControllerBase
{
    [HttpGet]
    public async Task<DashboardDto> Get([FromQuery] DateOnly? date, [FromQuery] string? academicYear, CancellationToken ct)
    {
        var day = date ?? Today;

        var activeChildren = await db.Children.CountAsync(c => c.Status == ChildStatus.Active, ct);
        var parentsIn = await db.Children.CountAsync(c => c.Status == ChildStatus.Active && c.ParentLoggedIn, ct);
        var childMarks = await db.ChildAttendance.Where(a => a.Date == day && a.Child.Status == ChildStatus.Active).Select(a => a.Status).ToListAsync(ct);
        var staffCount = await db.Staff.CountAsync(ct);
        var staffMarks = await db.StaffAttendance.Where(a => a.Date == day).Select(a => a.Status).ToListAsync(ct);

        var invoices = db.Invoices.AsQueryable();
        if (!string.IsNullOrWhiteSpace(academicYear)) invoices = invoices.Where(i => i.AcademicYear == academicYear);
        var fees = await invoices.Select(i => new { i.Status, i.Amount, i.Paid, i.DueDate }).ToListAsync(ct);

        var enquiryCounts = await db.Enquiries.GroupBy(e => e.Status).Select(g => new { g.Key, Count = g.Count() }).ToListAsync(ct);
        var byStatus = Enum.GetValues<EnquiryStatus>().ToDictionary(s => s, s => enquiryCounts.FirstOrDefault(c => c.Key == s)?.Count ?? 0);
        var enquiryTotal = byStatus.Values.Sum();

        var upcoming = await db.CalendarEvents.Where(e => e.Date >= day).OrderBy(e => e.Date).Take(5)
            .Select(e => new CalendarEventDto(e.Id, e.Title, e.Date, e.Programs.Select(p => p.ProgramId).ToList(), e.Description, e.Color)).ToListAsync(ct);
        var recent = await db.ActivityLogs.OrderByDescending(l => l.OccurredAt).Take(6).Select(ActivityLogWriter.ToDto).AsSplitQuery().ToListAsync(ct);

        return new DashboardDto(
            day,
            Summary(activeChildren, childMarks),
            Summary(staffCount, staffMarks),
            new ParentsOnAppDto(parentsIn, activeChildren, activeChildren == 0 ? 0 : Math.Round(parentsIn * 100.0 / activeChildren, 1)),
            new FeeSnapshotDto(
                fees.Sum(f => f.Paid),
                fees.Where(f => f.Status != InvoiceStatus.Paid && f.DueDate >= Today).Sum(f => f.Amount - f.Paid),
                fees.Where(f => f.Status != InvoiceStatus.Paid && f.DueDate < Today).Sum(f => f.Amount - f.Paid),
                fees.Sum(f => f.Amount)),
            new EnquiryStatsDto(enquiryTotal, byStatus, enquiryTotal == 0 ? 0 : Math.Round(byStatus[EnquiryStatus.Enrolled] * 100.0 / enquiryTotal, 1)),
            upcoming,
            recent,
            await db.ParentNotes.CountAsync(n => n.Reply == null, ct),
            await db.Tasks.CountAsync(t => !t.Done, ct),
            await db.Notices.CountAsync(n => !n.Archived, ct));
    }

    private static AttendanceSummaryDto Summary(int total, List<AttendanceStatus> marks)
    {
        int Count(AttendanceStatus s) => marks.Count(m => m == s);
        return new AttendanceSummaryDto(total, Count(AttendanceStatus.In), Count(AttendanceStatus.Out), Count(AttendanceStatus.Absent),
            Count(AttendanceStatus.Leave), Math.Max(0, total - marks.Count));
    }
}

/// <summary>"Families" portal: a parent sees only the children registered with their mobile number.</summary>
[ApiController]
[Route("api/family")]
[Authorize(Policy = Policies.Parent)]
[Produces("application/json")]
public class FamilyController(KridashalaDbContext db, ICurrentUser user) : ControllerBase
{
    private IQueryable<Child> MyChildren => db.Children.Where(c => c.ParentPhone == user.Mobile && c.Status == ChildStatus.Active);

    [HttpGet("children")]
    public async Task<IReadOnlyList<ChildDto>> Children(CancellationToken ct) =>
        await MyChildren.OrderBy(c => c.Name).Select(ChildrenController.ToDto).ToListAsync(ct);

    /// <summary>Timeline of everything shared about my child(ren).</summary>
    [HttpGet("feed")]
    public async Task<IReadOnlyList<ActivityLogDto>> Feed([FromQuery] Guid? childId, [FromQuery] int page = 1, [FromQuery] int pageSize = 30, CancellationToken ct = default)
    {
        var ids = await MyChildIdsAsync(childId, ct);
        return await db.ActivityLogs.Where(l => l.Children.Any(c => ids.Contains(c.ChildId)))
            .OrderByDescending(l => l.OccurredAt).Skip((Math.Max(page, 1) - 1) * Math.Clamp(pageSize, 1, 100)).Take(Math.Clamp(pageSize, 1, 100))
            .Select(ActivityLogWriter.ToDto).AsSplitQuery().ToListAsync(ct);
    }

    [HttpGet("attendance/{childId:guid}")]
    public async Task<IReadOnlyList<AttendanceHistoryDto>> Attendance(Guid childId, [FromQuery] int days = 30, CancellationToken ct = default)
    {
        await MyChildIdsAsync(childId, ct);
        var from = DateOnly.FromDateTime(DateTime.Now).AddDays(-Math.Clamp(days, 1, 180));
        return await db.ChildAttendance.Where(a => a.ChildId == childId && a.Date >= from).OrderByDescending(a => a.Date)
            .Select(a => new AttendanceHistoryDto(a.Date, a.Status, a.Time)).ToListAsync(ct);
    }

    [HttpGet("notices")]
    public async Task<IReadOnlyList<NoticeDto>> Notices(CancellationToken ct)
    {
        var programs = await MyChildren.Where(c => c.ProgramId != null).Select(c => c.ProgramId!.Value).Distinct().ToListAsync(ct);
        return await db.Notices.Where(n => !n.Archived && n.Programs.Any(p => programs.Contains(p.ProgramId)))
            .OrderByDescending(n => n.PostedAt).Select(NoticesController.ToDto).ToListAsync(ct);
    }

    [HttpGet("events")]
    public async Task<IReadOnlyList<CalendarEventDto>> Events(CancellationToken ct)
    {
        var programs = await MyChildren.Where(c => c.ProgramId != null).Select(c => c.ProgramId!.Value).Distinct().ToListAsync(ct);
        var today = DateOnly.FromDateTime(DateTime.Now);
        return await db.CalendarEvents.Where(e => e.Date >= today && e.Programs.Any(p => programs.Contains(p.ProgramId))).OrderBy(e => e.Date)
            .Select(e => new CalendarEventDto(e.Id, e.Title, e.Date, e.Programs.Select(p => p.ProgramId).ToList(), e.Description, e.Color)).ToListAsync(ct);
    }

    [HttpGet("invoices")]
    public async Task<IReadOnlyList<InvoiceDto>> Invoices(CancellationToken ct)
    {
        var ids = await MyChildIdsAsync(null, ct);
        return await db.Invoices.Where(i => ids.Contains(i.ChildId)).OrderByDescending(i => i.DueDate).Select(InvoicesController.ToDto).ToListAsync(ct);
    }

    [HttpGet("notes")]
    public async Task<IReadOnlyList<ParentNoteDto>> Notes(CancellationToken ct)
    {
        var ids = await MyChildIdsAsync(null, ct);
        return await db.ParentNotes.Where(n => ids.Contains(n.ChildId)).OrderByDescending(n => n.SentAt).Select(ParentNotesController.ToDto).ToListAsync(ct);
    }

    /// <summary>Parent sends a note to the school; it appears under Communication → Parent Notes.</summary>
    [HttpPost("notes")]
    public async Task<ActionResult<ParentNoteDto>> CreateNote(CreateParentNoteRequest r, CancellationToken ct)
    {
        await MyChildIdsAsync(r.ChildId, ct);
        var note = new ParentNote { ChildId = r.ChildId, Text = r.Text.Trim(), SentAt = DateTime.UtcNow, AuthorUserId = user.UserId };
        db.ParentNotes.Add(note);
        await db.SaveChangesAsync(ct);
        return await db.ParentNotes.Where(n => n.Id == note.Id).Select(ParentNotesController.ToDto).FirstAsync(ct);
    }

    private async Task<List<Guid>> MyChildIdsAsync(Guid? childId, CancellationToken ct)
    {
        var ids = await MyChildren.Select(c => c.Id).ToListAsync(ct);
        if (childId is null) return ids;
        return ids.Contains(childId.Value) ? [childId.Value] : throw ApiException.NotFound("Child");
    }
}
