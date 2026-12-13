using Kridashala.Api.Contracts;
using Kridashala.Api.Infrastructure;
using Kridashala.Domain.Enums;
using Kridashala.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Kridashala.Api.Controllers;

[Route("api/school")]
public class SchoolController(KridashalaDbContext db, ICurrentUser user) : SchoolControllerBase
{
    [HttpGet]
    public async Task<ActionResult<SchoolProfileDto>> Get(CancellationToken ct)
    {
        var s = await db.Schools.FirstOrDefaultAsync(x => x.Id == user.SchoolId, ct) ?? throw ApiException.NotFound("School");
        return new SchoolProfileDto(s.Id, s.Name, s.RegisteredName, s.Phone, s.Email, s.Address, s.Website, s.Locality, s.City, s.State, s.Pincode, s.Country, s.LogoUrl);
    }

    [HttpPut, Authorize(Policy = Policies.SchoolAdmin)]
    public async Task<ActionResult<SchoolProfileDto>> Update(UpdateSchoolProfileRequest r, CancellationToken ct)
    {
        var s = await db.Schools.FirstOrDefaultAsync(x => x.Id == user.SchoolId, ct) ?? throw ApiException.NotFound("School");
        s.Name = r.Name.Trim();
        s.RegisteredName = r.RegisteredName?.Trim() ?? string.Empty;
        s.Phone = r.Phone ?? string.Empty;
        s.Email = r.Email ?? string.Empty;
        s.Address = r.Address ?? string.Empty;
        s.Website = r.Website ?? string.Empty;
        s.Locality = r.Locality ?? string.Empty;
        s.City = r.City ?? string.Empty;
        s.State = r.State ?? string.Empty;
        s.Pincode = r.Pincode ?? string.Empty;
        s.Country = r.Country ?? string.Empty;
        s.LogoUrl = r.LogoUrl;
        await db.SaveChangesAsync(ct);
        return await Get(ct);
    }
}

[Route("api/programs")]
public class ProgramsController(KridashalaDbContext db) : SchoolControllerBase
{
    [HttpGet]
    public async Task<IReadOnlyList<ProgramDto>> List(CancellationToken ct) =>
        await db.Programs.OrderBy(p => p.Name)
            .Select(p => new ProgramDto(p.Id, p.Name, p.Children.Count(c => c.Status == ChildStatus.Active), p.StaffPrograms.Count))
            .ToListAsync(ct);

    [HttpPost]
    public async Task<ActionResult<ProgramDto>> Create(SaveProgramRequest r, CancellationToken ct)
    {
        var name = r.Name.Trim();
        await EnsureUniqueAsync(name, null, ct);
        var program = new Domain.Entities.SchoolProgram { Name = name };
        db.Programs.Add(program);
        await db.SaveChangesAsync(ct);
        return CreatedAtAction(nameof(List), new ProgramDto(program.Id, program.Name, 0, 0));
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Rename(Guid id, SaveProgramRequest r, CancellationToken ct)
    {
        var program = await db.Programs.FindAsync([id], ct) ?? throw ApiException.NotFound("Program");
        var name = r.Name.Trim();
        await EnsureUniqueAsync(name, id, ct);
        program.Name = name;
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    /// <summary>Deletes a program once no active child, invoice, assessment or lesson plan depends on it.</summary>
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        var program = await db.Programs.FindAsync([id], ct) ?? throw ApiException.NotFound("Program");
        if (await db.Children.AnyAsync(c => c.ProgramId == id && c.Status == ChildStatus.Active, ct))
            throw ApiException.Conflict("Move or untag the children in this program before deleting it");
        if (await db.Invoices.AnyAsync(i => i.ProgramId == id, ct) || await db.Assessments.AnyAsync(a => a.ProgramId == id, ct) || await db.LessonPlans.AnyAsync(l => l.ProgramId == id, ct))
            throw ApiException.Conflict("This program has invoices, assessments or lesson plans and cannot be deleted");

        await using var tx = await db.Database.BeginTransactionAsync(ct);
        await db.Children.Where(c => c.ProgramId == id).ExecuteUpdateAsync(s => s.SetProperty(c => c.ProgramId, (Guid?)null), ct);
        await db.Enquiries.Where(e => e.ProgramInterestId == id).ExecuteUpdateAsync(s => s.SetProperty(e => e.ProgramInterestId, (Guid?)null), ct);
        await db.StaffPrograms.Where(x => x.ProgramId == id).ExecuteDeleteAsync(ct);
        await db.NoticePrograms.Where(x => x.ProgramId == id).ExecuteDeleteAsync(ct);
        await db.AlbumPrograms.Where(x => x.ProgramId == id).ExecuteDeleteAsync(ct);
        await db.CalendarEventPrograms.Where(x => x.ProgramId == id).ExecuteDeleteAsync(ct);
        db.Programs.Remove(program);
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return NoContent();
    }

    private async Task EnsureUniqueAsync(string name, Guid? exceptId, CancellationToken ct)
    {
        if (await db.Programs.AnyAsync(p => p.Name == name && p.Id != exceptId, ct))
            throw ApiException.Conflict("A program with this name already exists");
    }
}
