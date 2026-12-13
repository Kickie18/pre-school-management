using System.Linq.Expressions;
using Kridashala.Api.Contracts;
using Kridashala.Api.Infrastructure;
using Kridashala.Domain.Entities;
using Kridashala.Domain.Enums;
using Kridashala.Infrastructure.Persistence;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Kridashala.Api.Controllers;

/// <summary>Children profiles and their lifecycle: active → deactivated / graduated / archived → restored.</summary>
[Route("api/children")]
public class ChildrenController(KridashalaDbContext db) : SchoolControllerBase
{
    internal static readonly Expression<Func<Child, ChildDto>> ToDto = c => new ChildDto(
        c.Id, c.RegId, c.Name, c.Gender, c.DateOfBirth, c.BloodGroup, c.ProgramId, c.Program != null ? c.Program.Name : "untagged",
        c.ParentName, c.ParentRelation, c.ParentPhone, c.ParentLoggedIn, c.Status, c.DeactivatedOn, c.GraduatedOn, c.GraduatedFrom, c.ArchivedOn);

    /// <param name="status">Defaults to active.</param>
    /// <param name="programId">Filter by program.</param>
    /// <param name="untagged">Only children without a program.</param>
    /// <param name="q">Name search.</param>
    [HttpGet]
    public async Task<IReadOnlyList<ChildDto>> List([FromQuery] ChildStatus status = ChildStatus.Active, [FromQuery] Guid? programId = null,
        [FromQuery] bool untagged = false, [FromQuery] string? q = null, CancellationToken ct = default)
    {
        var query = db.Children.Where(c => c.Status == status);
        if (untagged) query = query.Where(c => c.ProgramId == null);
        else if (programId is not null) query = query.Where(c => c.ProgramId == programId);
        if (!string.IsNullOrWhiteSpace(q)) query = query.Where(c => c.Name.Contains(q.Trim()));
        return await query.OrderBy(c => c.Name).Select(ToDto).ToListAsync(ct);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ChildDto>> Get(Guid id, CancellationToken ct) =>
        await db.Children.Where(c => c.Id == id).Select(ToDto).FirstOrDefaultAsync(ct) ?? throw ApiException.NotFound("Child");

    [HttpPost]
    public async Task<ActionResult<ChildDto>> Create(SaveChildRequest r, CancellationToken ct)
    {
        await EnsureProgramAsync(r.ProgramId, ct);
        var child = new Child { RegId = await NextRegIdAsync(db, ct), Status = ChildStatus.Active };
        Apply(child, r);
        db.Children.Add(child);
        await db.SaveChangesAsync(ct);
        return CreatedAtAction(nameof(Get), new { id = child.Id }, (await Get(child.Id, ct)).Value);
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<ChildDto>> Update(Guid id, SaveChildRequest r, CancellationToken ct)
    {
        var child = await db.Children.FindAsync([id], ct) ?? throw ApiException.NotFound("Child");
        await EnsureProgramAsync(r.ProgramId, ct);
        Apply(child, r);
        await db.SaveChangesAsync(ct);
        return await Get(id, ct);
    }

    /// <summary>Move a child to another program (or untag with null).</summary>
    [HttpPut("{id:guid}/program")]
    public async Task<IActionResult> Move(Guid id, MoveChildRequest r, CancellationToken ct)
    {
        var child = await db.Children.FindAsync([id], ct) ?? throw ApiException.NotFound("Child");
        await EnsureProgramAsync(r.ProgramId, ct);
        child.ProgramId = r.ProgramId;
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    /// <summary>Deactivate, graduate, archive or restore (status = active) a child.</summary>
    [HttpPost("{id:guid}/status")]
    public async Task<ActionResult<ChildDto>> ChangeStatus(Guid id, ChangeChildStatusRequest r, CancellationToken ct)
    {
        var child = await db.Children.Include(c => c.Program).FirstOrDefaultAsync(c => c.Id == id, ct) ?? throw ApiException.NotFound("Child");
        SetStatus(child, r.Status);
        await db.SaveChangesAsync(ct);
        return await Get(id, ct);
    }

    /// <summary>Bulk restore from the deactivated / graduated / archived screens.</summary>
    [HttpPost("restore")]
    public async Task<IActionResult> Restore(IdsRequest r, CancellationToken ct)
    {
        var children = await db.Children.Where(c => r.Ids.Contains(c.Id)).ToListAsync(ct);
        foreach (var c in children) SetStatus(c, ChildStatus.Active);
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    private static void SetStatus(Child child, ChildStatus status)
    {
        var today = DateOnly.FromDateTime(DateTime.Now);
        child.Status = status;
        switch (status)
        {
            case ChildStatus.Deactivated: child.DeactivatedOn = today; break;
            case ChildStatus.Graduated: child.GraduatedOn = today; child.GraduatedFrom = child.Program?.Name ?? "untagged"; break;
            case ChildStatus.Archived: child.ArchivedOn = today; break;
        }
    }

    private static void Apply(Child child, SaveChildRequest r)
    {
        child.Name = r.Name.Trim();
        child.Gender = r.Gender;
        child.DateOfBirth = r.DateOfBirth;
        child.ProgramId = r.ProgramId;
        child.BloodGroup = string.IsNullOrWhiteSpace(r.BloodGroup) ? "--" : r.BloodGroup.Trim();
        child.ParentName = r.ParentName.Trim();
        child.ParentRelation = r.ParentRelation;
        child.ParentPhone = r.ParentPhone;
    }

    private async Task EnsureProgramAsync(Guid? programId, CancellationToken ct)
    {
        if (programId is not null && !await db.Programs.AnyAsync(p => p.Id == programId, ct))
            throw ApiException.BadRequest("Program does not exist");
    }

    /// <summary>Registration ids follow the KS#### pattern and are unique per school.</summary>
    internal static async Task<string> NextRegIdAsync(KridashalaDbContext db, CancellationToken ct)
    {
        var ids = await db.Children.Select(c => c.RegId).ToListAsync(ct);
        var max = ids.Select(i => int.TryParse(i.AsSpan(2), out var n) ? n : 0).DefaultIfEmpty(1000).Max();
        return $"KS{Math.Max(max, 1000) + 1}";
    }
}

[Route("api/staff")]
public class StaffController(KridashalaDbContext db) : SchoolControllerBase
{
    private static readonly Expression<Func<Staff, StaffDto>> ToDto = s => new StaffDto(
        s.Id, s.Name, s.Phone, s.Email, s.Designation,
        s.StaffPrograms.Select(p => p.ProgramId).ToList(), s.StaffPrograms.Select(p => p.Program.Name).ToList(),
        s.LoggedIn, s.LastActiveAt);

    [HttpGet]
    public async Task<IReadOnlyList<StaffDto>> List([FromQuery] Guid? programId, [FromQuery] string? q, CancellationToken ct)
    {
        var query = db.Staff.AsQueryable();
        if (programId is not null) query = query.Where(s => s.StaffPrograms.Any(p => p.ProgramId == programId));
        if (!string.IsNullOrWhiteSpace(q)) query = query.Where(s => s.Name.Contains(q.Trim()));
        return await query.OrderBy(s => s.Name).Select(ToDto).ToListAsync(ct);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<StaffDto>> Get(Guid id, CancellationToken ct) =>
        await db.Staff.Where(s => s.Id == id).Select(ToDto).FirstOrDefaultAsync(ct) ?? throw ApiException.NotFound("Staff");

    [HttpPost]
    public async Task<ActionResult<StaffDto>> Create(SaveStaffRequest r, CancellationToken ct)
    {
        var staff = new Staff();
        await ApplyAsync(staff, r, ct);
        db.Staff.Add(staff);
        await db.SaveChangesAsync(ct);
        return CreatedAtAction(nameof(Get), new { id = staff.Id }, (await Get(staff.Id, ct)).Value);
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<StaffDto>> Update(Guid id, SaveStaffRequest r, CancellationToken ct)
    {
        var staff = await db.Staff.Include(s => s.StaffPrograms).FirstOrDefaultAsync(s => s.Id == id, ct) ?? throw ApiException.NotFound("Staff");
        await ApplyAsync(staff, r, ct);
        await db.SaveChangesAsync(ct);
        return await Get(id, ct);
    }

    /// <summary>Removes a staff profile and detaches it from conversations, logs, enquiries and tasks.</summary>
    [HttpDelete("{id:guid}"), Microsoft.AspNetCore.Authorization.Authorize(Policy = Policies.SchoolAdmin)]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        var staff = await db.Staff.FindAsync([id], ct) ?? throw ApiException.NotFound("Staff");
        if (await db.Users.AnyAsync(u => u.StaffId == id && u.Role == UserRole.SchoolAdmin, ct))
            throw ApiException.Conflict("The school administrator's profile cannot be deleted");

        await using var tx = await db.Database.BeginTransactionAsync(ct);
        await db.Users.Where(u => u.StaffId == id).ExecuteUpdateAsync(s => s.SetProperty(u => u.IsActive, false).SetProperty(u => u.StaffId, (Guid?)null), ct);
        await db.ConversationParticipants.Where(p => p.StaffId == id).ExecuteDeleteAsync(ct);
        await db.ActivityLogStaff.Where(p => p.StaffId == id).ExecuteDeleteAsync(ct);
        await db.StaffAttendance.Where(a => a.StaffId == id).ExecuteDeleteAsync(ct);
        await db.Enquiries.Where(e => e.AssignedToStaffId == id).ExecuteUpdateAsync(s => s.SetProperty(e => e.AssignedToStaffId, (Guid?)null), ct);
        await db.Tasks.Where(t => t.AssigneeStaffId == id).ExecuteUpdateAsync(s => s.SetProperty(t => t.AssigneeStaffId, (Guid?)null), ct);
        db.Staff.Remove(staff);
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return NoContent();
    }

    private async Task ApplyAsync(Staff staff, SaveStaffRequest r, CancellationToken ct)
    {
        var programIds = (r.ProgramIds ?? []).Distinct().ToList();
        if (await db.Programs.CountAsync(p => programIds.Contains(p.Id), ct) != programIds.Count)
            throw ApiException.BadRequest("One or more programs do not exist");

        staff.Name = r.Name.Trim();
        staff.Phone = r.Phone;
        staff.Email = r.Email?.Trim() ?? string.Empty;
        staff.Designation = r.Designation.Trim();
        foreach (var link in staff.StaffPrograms.Where(sp => !programIds.Contains(sp.ProgramId)).ToList())
            staff.StaffPrograms.Remove(link);
        foreach (var pid in programIds.Where(pid => staff.StaffPrograms.All(sp => sp.ProgramId != pid)))
            staff.StaffPrograms.Add(new StaffProgram { StaffId = staff.Id, ProgramId = pid });
    }
}

[Route("api/drivers")]
public class DriversController(KridashalaDbContext db) : SchoolControllerBase
{
    private static readonly Expression<Func<Driver, DriverDto>> ToDto = d =>
        new DriverDto(d.Id, d.Name, d.Phone, d.License, d.CallParents, d.Routes.Select(r => r.Name).ToList(), d.LoggedIn, d.LastActiveAt);

    [HttpGet]
    public async Task<IReadOnlyList<DriverDto>> List([FromQuery] bool? callParents, CancellationToken ct)
    {
        var query = db.Drivers.AsQueryable();
        if (callParents is not null) query = query.Where(d => d.CallParents == callParents);
        return await query.OrderBy(d => d.Name).Select(ToDto).ToListAsync(ct);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<DriverDto>> Get(Guid id, CancellationToken ct) =>
        await db.Drivers.Where(d => d.Id == id).Select(ToDto).FirstOrDefaultAsync(ct) ?? throw ApiException.NotFound("Driver");

    [HttpPost]
    public async Task<ActionResult<DriverDto>> Create(SaveDriverRequest r, CancellationToken ct)
    {
        var driver = new Driver();
        Apply(driver, r);
        db.Drivers.Add(driver);
        await db.SaveChangesAsync(ct);
        return CreatedAtAction(nameof(Get), new { id = driver.Id }, (await Get(driver.Id, ct)).Value);
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<DriverDto>> Update(Guid id, SaveDriverRequest r, CancellationToken ct)
    {
        var driver = await db.Drivers.Include(d => d.Routes).FirstOrDefaultAsync(d => d.Id == id, ct) ?? throw ApiException.NotFound("Driver");
        Apply(driver, r);
        await db.SaveChangesAsync(ct);
        return await Get(id, ct);
    }

    /// <summary>Allow / block the driver from calling parents.</summary>
    [HttpPut("{id:guid}/call-parents")]
    public async Task<IActionResult> SetCallParents(Guid id, CallParentsRequest r, CancellationToken ct)
    {
        var driver = await db.Drivers.FindAsync([id], ct) ?? throw ApiException.NotFound("Driver");
        driver.CallParents = r.Allowed;
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        var driver = await db.Drivers.FindAsync([id], ct) ?? throw ApiException.NotFound("Driver");
        await db.Users.Where(u => u.DriverId == id).ExecuteUpdateAsync(s => s.SetProperty(u => u.IsActive, false), ct);
        db.Drivers.Remove(driver);
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    private static void Apply(Driver driver, SaveDriverRequest r)
    {
        driver.Name = r.Name.Trim();
        driver.Phone = r.Phone;
        driver.License = r.License?.Trim() ?? string.Empty;
        driver.Routes.Clear();
        foreach (var route in (r.Routes ?? []).Select(x => x.Trim()).Where(x => x.Length > 0).Distinct())
            driver.Routes.Add(new DriverRoute { Name = route });
    }
}
