using Kridashala.Api.Contracts;
using Kridashala.Api.Infrastructure;
using Kridashala.Api.Services;
using Kridashala.Domain.Entities;
using Kridashala.Domain.Enums;
using Kridashala.Infrastructure.Persistence;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Kridashala.Api.Controllers;

/// <summary>Children and staff attendance: daily board, bulk marking, 7-day history and reports.</summary>
[Route("api/attendance/{kind}")]
public class AttendanceController(KridashalaDbContext db, ICurrentUser user, ActivityLogWriter logs) : SchoolControllerBase
{
    /// <param name="kind">child or staff.</param>
    /// <param name="date">Defaults to today.</param>
    /// <param name="programId">Filter by program.</param>
    [HttpGet]
    public async Task<AttendanceDayDto> Day(AttendanceKind kind, [FromQuery] DateOnly? date, [FromQuery] Guid? programId, CancellationToken ct)
    {
        var day = date ?? Today;
        List<AttendancePersonDto> people;
        if (kind == AttendanceKind.Child)
        {
            var marks = await db.ChildAttendance.Where(a => a.Date == day).ToDictionaryAsync(a => a.ChildId, ct);
            people = (await db.Children.Where(c => c.Status == ChildStatus.Active && (programId == null || c.ProgramId == programId))
                    .OrderBy(c => c.Name).Select(c => new { c.Id, c.Name, c.ProgramId, Program = c.Program != null ? c.Program.Name : "untagged" }).ToListAsync(ct))
                .Select(c => marks.TryGetValue(c.Id, out var m)
                    ? new AttendancePersonDto(c.Id, c.Name, c.Program, c.ProgramId, m.Status, m.Time)
                    : new AttendancePersonDto(c.Id, c.Name, c.Program, c.ProgramId, null, null)).ToList();
        }
        else
        {
            var marks = await db.StaffAttendance.Where(a => a.Date == day).ToDictionaryAsync(a => a.StaffId, ct);
            people = (await db.Staff.Where(s => programId == null || s.StaffPrograms.Any(p => p.ProgramId == programId))
                    .OrderBy(s => s.Name).Select(s => new { s.Id, s.Name, s.Designation }).ToListAsync(ct))
                .Select(s => marks.TryGetValue(s.Id, out var m)
                    ? new AttendancePersonDto(s.Id, s.Name, s.Designation, null, m.Status, m.Time)
                    : new AttendancePersonDto(s.Id, s.Name, s.Designation, null, null, null)).ToList();
        }

        int Count(AttendanceStatus s) => people.Count(p => p.Status == s);
        var summary = new AttendanceSummaryDto(people.Count, Count(AttendanceStatus.In), Count(AttendanceStatus.Out), Count(AttendanceStatus.Absent),
            Count(AttendanceStatus.Leave), people.Count(p => p.Status is null));
        return new AttendanceDayDto(day, summary, people);
    }

    /// <summary>Mark In / Out / Absent / Leave (or unmark with status null) for many people at once.</summary>
    [HttpPost]
    public async Task<AttendanceDayDto> Mark(AttendanceKind kind, MarkAttendanceRequest r, CancellationToken ct)
    {
        var day = r.Date ?? Today;
        var time = r.Time ?? TimeOnly.FromDateTime(DateTime.Now);
        var ids = r.Ids.Distinct().ToList();

        if (kind == AttendanceKind.Child)
        {
            if (await db.Children.CountAsync(c => ids.Contains(c.Id) && c.Status == ChildStatus.Active, ct) != ids.Count)
                throw ApiException.BadRequest("One or more children are not active in this school");
            var existing = await db.ChildAttendance.Where(a => a.Date == day && ids.Contains(a.ChildId)).ToDictionaryAsync(a => a.ChildId, ct);
            foreach (var id in ids)
            {
                var mark = existing.GetValueOrDefault(id);
                if (r.Status is not { } s) { if (mark is not null) db.ChildAttendance.Remove(mark); continue; }
                if (mark is null) db.ChildAttendance.Add(mark = new ChildAttendance { ChildId = id, Date = day });
                (mark.Status, mark.Time, mark.MarkedBy) = (s, time, user.Name);
            }

            if (r.Status is { } status)
            {
                var label = status switch { AttendanceStatus.In => "In", AttendanceStatus.Out => "Out", AttendanceStatus.Absent => "Absent", _ => "Leave" };
                logs.Add(ActivityType.Attendance, $"Checked-{label} at {time:hh:mm tt}", ids, details: string.Empty);
            }
        }
        else
        {
            if (await db.Staff.CountAsync(s => ids.Contains(s.Id), ct) != ids.Count)
                throw ApiException.BadRequest("One or more staff members do not exist");
            var existing = await db.StaffAttendance.Where(a => a.Date == day && ids.Contains(a.StaffId)).ToDictionaryAsync(a => a.StaffId, ct);
            foreach (var id in ids)
            {
                var mark = existing.GetValueOrDefault(id);
                if (r.Status is not { } s) { if (mark is not null) db.StaffAttendance.Remove(mark); continue; }
                if (mark is null) db.StaffAttendance.Add(mark = new StaffAttendance { StaffId = id, Date = day });
                (mark.Status, mark.Time, mark.MarkedBy) = (s, time, user.Name);
            }
        }

        await db.SaveChangesAsync(ct);
        return await Day(kind, day, null, ct);
    }

    /// <summary>Last N days (default 7) for one child or staff member.</summary>
    [HttpGet("{personId:guid}/history")]
    public async Task<IReadOnlyList<AttendanceHistoryDto>> History(AttendanceKind kind, Guid personId, [FromQuery] int days = 7, CancellationToken ct = default)
    {
        days = Math.Clamp(days, 1, 90);
        var from = Today.AddDays(-(days - 1));
        var marks = kind == AttendanceKind.Child
            ? await db.ChildAttendance.Where(a => a.ChildId == personId && a.Date >= from).Select(a => new { a.Date, a.Status, a.Time }).ToListAsync(ct)
            : await db.StaffAttendance.Where(a => a.StaffId == personId && a.Date >= from).Select(a => new { a.Date, a.Status, a.Time }).ToListAsync(ct);
        return Enumerable.Range(0, days).Select(i => Today.AddDays(-i))
            .Select(d => marks.FirstOrDefault(m => m.Date == d) is { } m ? new AttendanceHistoryDto(d, m.Status, m.Time) : new AttendanceHistoryDto(d, null, null))
            .ToList();
    }

    /// <summary>All marks between two dates (inclusive) for CSV reports.</summary>
    [HttpGet("report")]
    public async Task<IReadOnlyList<AttendanceReportRowDto>> Report(AttendanceKind kind, [FromQuery] DateOnly from, [FromQuery] DateOnly to, [FromQuery] Guid? programId, CancellationToken ct)
    {
        if (to < from) throw ApiException.BadRequest("'to' must be on or after 'from'");
        return kind == AttendanceKind.Child
            ? await db.ChildAttendance.Where(a => a.Date >= from && a.Date <= to && (programId == null || a.Child.ProgramId == programId))
                .OrderBy(a => a.Date).ThenBy(a => a.Child.Name)
                .Select(a => new AttendanceReportRowDto(a.ChildId, a.Child.Name, a.Child.Program != null ? a.Child.Program.Name : "untagged", a.Date, a.Status, a.Time, a.MarkedBy))
                .ToListAsync(ct)
            : await db.StaffAttendance.Where(a => a.Date >= from && a.Date <= to)
                .OrderBy(a => a.Date).ThenBy(a => a.Staff.Name)
                .Select(a => new AttendanceReportRowDto(a.StaffId, a.Staff.Name, a.Staff.Designation, a.Date, a.Status, a.Time, a.MarkedBy))
                .ToListAsync(ct);
    }
}
