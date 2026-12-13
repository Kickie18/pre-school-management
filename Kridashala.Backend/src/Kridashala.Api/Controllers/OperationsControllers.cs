using System.Linq.Expressions;
using Kridashala.Api.Contracts;
using Kridashala.Api.Infrastructure;
using Kridashala.Domain.Entities;
using Kridashala.Domain.Enums;
using Kridashala.Infrastructure.Persistence;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Kridashala.Api.Controllers;

/// <summary>Admission enquiry pipeline: open → follow-up → enrolled (creates a child profile) / closed.</summary>
[Route("api/enquiries")]
public class EnquiriesController(KridashalaDbContext db) : SchoolControllerBase
{
    private static readonly Expression<Func<Enquiry, EnquiryDto>> ToDto = e => new EnquiryDto(
        e.Id, e.ParentName, e.ChildName, e.Relation, e.Phone, e.Address,
        e.AssignedToStaffId, e.AssignedToStaff != null ? e.AssignedToStaff.Name : null,
        e.ProgramInterestId, e.ProgramInterest != null ? e.ProgramInterest.Name : null,
        e.FollowupOn, e.Status, e.Labels.Select(l => l.Value).ToList(), e.CreatedAt, e.Notes, e.EnrolledChildId);

    /// <param name="sort">newest (default), oldest or name.</param>
    [HttpGet]
    public async Task<IReadOnlyList<EnquiryDto>> List([FromQuery] EnquiryStatus? status, [FromQuery] DateOnly? from, [FromQuery] DateOnly? to,
        [FromQuery] string? q, [FromQuery] string? sort, CancellationToken ct)
    {
        var query = db.Enquiries.AsQueryable();
        if (status is not null) query = query.Where(e => e.Status == status);
        if (from is not null) { var f = from.Value.ToDateTime(TimeOnly.MinValue).ToUniversalTime(); query = query.Where(e => e.CreatedAt >= f); }
        if (to is not null) { var t = to.Value.AddDays(1).ToDateTime(TimeOnly.MinValue).ToUniversalTime(); query = query.Where(e => e.CreatedAt < t); }
        if (!string.IsNullOrWhiteSpace(q)) query = query.Where(e => e.ParentName.Contains(q) || e.ChildName.Contains(q) || e.Phone.Contains(q));
        query = sort?.ToLowerInvariant() switch
        {
            "oldest" => query.OrderBy(e => e.CreatedAt),
            "name" => query.OrderBy(e => e.ParentName),
            _ => query.OrderByDescending(e => e.CreatedAt),
        };
        return await query.Select(ToDto).ToListAsync(ct);
    }

    [HttpGet("stats")]
    public async Task<EnquiryStatsDto> Stats(CancellationToken ct)
    {
        var counts = await db.Enquiries.GroupBy(e => e.Status).Select(g => new { g.Key, Count = g.Count() }).ToListAsync(ct);
        var byStatus = Enum.GetValues<EnquiryStatus>().ToDictionary(s => s, s => counts.FirstOrDefault(c => c.Key == s)?.Count ?? 0);
        var total = byStatus.Values.Sum();
        return new EnquiryStatsDto(total, byStatus, total == 0 ? 0 : Math.Round(byStatus[EnquiryStatus.Enrolled] * 100.0 / total, 1));
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<EnquiryDto>> Get(Guid id, CancellationToken ct) =>
        await db.Enquiries.Where(e => e.Id == id).Select(ToDto).FirstOrDefaultAsync(ct) ?? throw ApiException.NotFound("Enquiry");

    [HttpPost]
    public async Task<ActionResult<EnquiryDto>> Create(SaveEnquiryRequest r, CancellationToken ct)
    {
        var enquiry = new Enquiry { Status = EnquiryStatus.Open };
        await ApplyAsync(enquiry, r, ct);
        db.Enquiries.Add(enquiry);
        await db.SaveChangesAsync(ct);
        return CreatedAtAction(nameof(Get), new { id = enquiry.Id }, (await Get(enquiry.Id, ct)).Value);
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<EnquiryDto>> Update(Guid id, SaveEnquiryRequest r, CancellationToken ct)
    {
        var enquiry = await db.Enquiries.Include(e => e.Labels).FirstOrDefaultAsync(e => e.Id == id, ct) ?? throw ApiException.NotFound("Enquiry");
        await ApplyAsync(enquiry, r, ct);
        await db.SaveChangesAsync(ct);
        return await Get(id, ct);
    }

    [HttpPut("{id:guid}/status")]
    public async Task<ActionResult<EnquiryDto>> SetStatus(Guid id, EnquiryStatusRequest r, CancellationToken ct)
    {
        var enquiry = await db.Enquiries.FindAsync([id], ct) ?? throw ApiException.NotFound("Enquiry");
        enquiry.Status = r.Status;
        if (r.FollowupOn is not null) enquiry.FollowupOn = r.FollowupOn;
        await db.SaveChangesAsync(ct);
        return await Get(id, ct);
    }

    /// <summary>Admits the enquiry's child: creates an active child profile and marks the enquiry enrolled.</summary>
    [HttpPost("{id:guid}/enroll")]
    public async Task<ActionResult<ChildDto>> Enroll(Guid id, EnrollEnquiryRequest r, CancellationToken ct)
    {
        var enquiry = await db.Enquiries.FindAsync([id], ct) ?? throw ApiException.NotFound("Enquiry");
        if (enquiry.EnrolledChildId is not null) throw ApiException.Conflict("This enquiry has already been enrolled");
        var programId = r.ProgramId ?? enquiry.ProgramInterestId;
        if (programId is not null && !await db.Programs.AnyAsync(p => p.Id == programId, ct)) throw ApiException.BadRequest("Program does not exist");

        var child = new Child
        {
            RegId = await ChildrenController.NextRegIdAsync(db, ct), Name = enquiry.ChildName, Gender = r.Gender, DateOfBirth = r.DateOfBirth,
            BloodGroup = string.IsNullOrWhiteSpace(r.BloodGroup) ? "--" : r.BloodGroup, ProgramId = programId,
            ParentName = enquiry.ParentName, ParentPhone = enquiry.Phone, Status = ChildStatus.Active,
            ParentRelation = enquiry.Relation.Equals("Father", StringComparison.OrdinalIgnoreCase) ? ParentRelation.Father
                : enquiry.Relation.Equals("Mother", StringComparison.OrdinalIgnoreCase) ? ParentRelation.Mother : ParentRelation.Guardian,
        };
        db.Children.Add(child);
        enquiry.Status = EnquiryStatus.Enrolled;
        enquiry.EnrolledChildId = child.Id;
        await db.SaveChangesAsync(ct);
        return await db.Children.Where(c => c.Id == child.Id).Select(ChildrenController.ToDto).FirstAsync(ct);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        var enquiry = await db.Enquiries.FindAsync([id], ct) ?? throw ApiException.NotFound("Enquiry");
        db.Enquiries.Remove(enquiry);
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    private async Task ApplyAsync(Enquiry e, SaveEnquiryRequest r, CancellationToken ct)
    {
        if (r.AssignedToStaffId is not null && !await db.Staff.AnyAsync(s => s.Id == r.AssignedToStaffId, ct)) throw ApiException.BadRequest("Assigned staff does not exist");
        if (r.ProgramInterestId is not null && !await db.Programs.AnyAsync(p => p.Id == r.ProgramInterestId, ct)) throw ApiException.BadRequest("Program does not exist");
        e.ParentName = r.ParentName.Trim();
        e.ChildName = r.ChildName.Trim();
        e.Relation = r.Relation?.Trim() ?? "Mother";
        e.Phone = r.Phone;
        e.Address = r.Address?.Trim() ?? string.Empty;
        e.AssignedToStaffId = r.AssignedToStaffId;
        e.ProgramInterestId = r.ProgramInterestId;
        e.FollowupOn = r.FollowupOn;
        e.Notes = r.Notes?.Trim() ?? string.Empty;
        var labels = (r.Labels ?? []).Select(l => l.Trim()).Where(l => l.Length > 0).Distinct().ToList();
        foreach (var old in e.Labels.Where(l => !labels.Contains(l.Value)).ToList()) e.Labels.Remove(old);
        foreach (var label in labels.Where(l => e.Labels.All(x => x.Value != l))) e.Labels.Add(new EnquiryLabel { Value = label });
    }
}

[Route("api/calendar-events")]
public class CalendarEventsController(KridashalaDbContext db) : SchoolControllerBase
{
    private static readonly Expression<Func<CalendarEvent, CalendarEventDto>> ToDto = e =>
        new CalendarEventDto(e.Id, e.Title, e.Date, e.Programs.Select(p => p.ProgramId).ToList(), e.Description, e.Color);

    /// <param name="from">Inclusive. Defaults to the first day of the current month.</param>
    /// <param name="to">Inclusive. Defaults to the last day of the month of <paramref name="from"/>.</param>
    [HttpGet]
    public async Task<IReadOnlyList<CalendarEventDto>> List([FromQuery] DateOnly? from, [FromQuery] DateOnly? to, [FromQuery] Guid? programId, CancellationToken ct)
    {
        var start = from ?? new DateOnly(Today.Year, Today.Month, 1);
        var end = to ?? new DateOnly(start.Year, start.Month, 1).AddMonths(1).AddDays(-1);
        var query = db.CalendarEvents.Where(e => e.Date >= start && e.Date <= end);
        if (programId is not null) query = query.Where(e => e.Programs.Any(p => p.ProgramId == programId));
        return await query.OrderBy(e => e.Date).Select(ToDto).ToListAsync(ct);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<CalendarEventDto>> Get(Guid id, CancellationToken ct) =>
        await db.CalendarEvents.Where(e => e.Id == id).Select(ToDto).FirstOrDefaultAsync(ct) ?? throw ApiException.NotFound("Event");

    [HttpPost]
    public async Task<ActionResult<CalendarEventDto>> Create(SaveCalendarEventRequest r, CancellationToken ct)
    {
        var ev = new CalendarEvent();
        await ApplyAsync(ev, r, ct);
        db.CalendarEvents.Add(ev);
        await db.SaveChangesAsync(ct);
        return CreatedAtAction(nameof(Get), new { id = ev.Id }, (await Get(ev.Id, ct)).Value);
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<CalendarEventDto>> Update(Guid id, SaveCalendarEventRequest r, CancellationToken ct)
    {
        var ev = await db.CalendarEvents.Include(e => e.Programs).FirstOrDefaultAsync(e => e.Id == id, ct) ?? throw ApiException.NotFound("Event");
        await ApplyAsync(ev, r, ct);
        await db.SaveChangesAsync(ct);
        return await Get(id, ct);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        var ev = await db.CalendarEvents.FindAsync([id], ct) ?? throw ApiException.NotFound("Event");
        db.CalendarEvents.Remove(ev);
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpPost("bulk-delete")]
    public async Task<IActionResult> BulkDelete(IdsRequest r, CancellationToken ct)
    {
        db.CalendarEvents.RemoveRange(await db.CalendarEvents.Where(e => r.Ids.Contains(e.Id)).ToListAsync(ct));
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    private async Task ApplyAsync(CalendarEvent ev, SaveCalendarEventRequest r, CancellationToken ct)
    {
        var programIds = (r.ProgramIds ?? []).Distinct().ToList();
        if (await db.Programs.CountAsync(p => programIds.Contains(p.Id), ct) != programIds.Count) throw ApiException.BadRequest("One or more programs do not exist");
        ev.Title = r.Title.Trim();
        ev.Date = r.Date;
        ev.Description = r.Description?.Trim() ?? string.Empty;
        ev.Color = r.Color ?? "#8b5cf6";
        CollectionSync.SyncLinks(ev.Programs, programIds, p => p.ProgramId, id => new CalendarEventProgram { EventId = ev.Id, ProgramId = id });
    }
}

[Route("api/inventory")]
public class InventoryController(KridashalaDbContext db) : SchoolControllerBase
{
    private static readonly Expression<Func<InventoryItem, InventoryItemDto>> ToDto = i =>
        new InventoryItemDto(i.Id, i.Name, i.Category, i.Quantity, i.CostPrice, i.SellingPrice);

    [HttpGet]
    public async Task<IReadOnlyList<InventoryItemDto>> List([FromQuery] string? q, [FromQuery] string? category, CancellationToken ct)
    {
        var query = db.InventoryItems.AsQueryable();
        if (!string.IsNullOrWhiteSpace(q)) query = query.Where(i => i.Name.Contains(q));
        if (!string.IsNullOrWhiteSpace(category)) query = query.Where(i => i.Category == category);
        return await query.OrderBy(i => i.Name).Select(ToDto).ToListAsync(ct);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<InventoryItemDto>> Get(Guid id, CancellationToken ct) =>
        await db.InventoryItems.Where(i => i.Id == id).Select(ToDto).FirstOrDefaultAsync(ct) ?? throw ApiException.NotFound("Item");

    [HttpPost]
    public async Task<ActionResult<InventoryItemDto>> Create(SaveInventoryItemRequest r, CancellationToken ct)
    {
        var item = new InventoryItem();
        Apply(item, r);
        db.InventoryItems.Add(item);
        await db.SaveChangesAsync(ct);
        return CreatedAtAction(nameof(Get), new { id = item.Id }, (await Get(item.Id, ct)).Value);
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<InventoryItemDto>> Update(Guid id, SaveInventoryItemRequest r, CancellationToken ct)
    {
        var item = await db.InventoryItems.FindAsync([id], ct) ?? throw ApiException.NotFound("Item");
        Apply(item, r);
        await db.SaveChangesAsync(ct);
        return await Get(id, ct);
    }

    /// <summary>Stock +/-; quantity never goes below zero.</summary>
    [HttpPost("{id:guid}/adjust")]
    public async Task<ActionResult<InventoryItemDto>> Adjust(Guid id, AdjustStockRequest r, CancellationToken ct)
    {
        var item = await db.InventoryItems.FindAsync([id], ct) ?? throw ApiException.NotFound("Item");
        item.Quantity = Math.Max(0, item.Quantity + r.Delta);
        await db.SaveChangesAsync(ct);
        return await Get(id, ct);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        var item = await db.InventoryItems.FindAsync([id], ct) ?? throw ApiException.NotFound("Item");
        db.InventoryItems.Remove(item);
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    private static void Apply(InventoryItem i, SaveInventoryItemRequest r)
    {
        i.Name = r.Name.Trim();
        i.Category = r.Category?.Trim() ?? string.Empty;
        i.Quantity = r.Quantity;
        i.CostPrice = r.CostPrice;
        i.SellingPrice = r.SellingPrice;
    }
}

[Route("api/tasks")]
public class TasksController(KridashalaDbContext db) : SchoolControllerBase
{
    private static readonly Expression<Func<TaskItem, TaskDto>> ToDto = t =>
        new TaskDto(t.Id, t.Title, t.DueDate, t.Done, t.AssigneeStaffId, t.AssigneeStaff != null ? t.AssigneeStaff.Name : null);

    [HttpGet]
    public async Task<IReadOnlyList<TaskDto>> List([FromQuery] bool? done, [FromQuery] Guid? assigneeStaffId, CancellationToken ct)
    {
        var query = db.Tasks.AsQueryable();
        if (done is not null) query = query.Where(t => t.Done == done);
        if (assigneeStaffId is not null) query = query.Where(t => t.AssigneeStaffId == assigneeStaffId);
        return await query.OrderBy(t => t.Done).ThenBy(t => t.DueDate).Select(ToDto).ToListAsync(ct);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<TaskDto>> Get(Guid id, CancellationToken ct) =>
        await db.Tasks.Where(t => t.Id == id).Select(ToDto).FirstOrDefaultAsync(ct) ?? throw ApiException.NotFound("Task");

    [HttpPost]
    public async Task<ActionResult<TaskDto>> Create(SaveTaskRequest r, CancellationToken ct)
    {
        var task = new TaskItem();
        await ApplyAsync(task, r, ct);
        db.Tasks.Add(task);
        await db.SaveChangesAsync(ct);
        return CreatedAtAction(nameof(Get), new { id = task.Id }, (await Get(task.Id, ct)).Value);
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<TaskDto>> Update(Guid id, SaveTaskRequest r, CancellationToken ct)
    {
        var task = await db.Tasks.FindAsync([id], ct) ?? throw ApiException.NotFound("Task");
        await ApplyAsync(task, r, ct);
        await db.SaveChangesAsync(ct);
        return await Get(id, ct);
    }

    [HttpPut("{id:guid}/done")]
    public async Task<ActionResult<TaskDto>> SetDone(Guid id, TaskDoneRequest r, CancellationToken ct)
    {
        var task = await db.Tasks.FindAsync([id], ct) ?? throw ApiException.NotFound("Task");
        task.Done = r.Done;
        await db.SaveChangesAsync(ct);
        return await Get(id, ct);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        var task = await db.Tasks.FindAsync([id], ct) ?? throw ApiException.NotFound("Task");
        db.Tasks.Remove(task);
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    private async Task ApplyAsync(TaskItem t, SaveTaskRequest r, CancellationToken ct)
    {
        if (r.AssigneeStaffId is not null && !await db.Staff.AnyAsync(s => s.Id == r.AssigneeStaffId, ct)) throw ApiException.BadRequest("Assignee does not exist");
        t.Title = r.Title.Trim();
        t.DueDate = r.DueDate;
        t.AssigneeStaffId = r.AssigneeStaffId;
    }
}
