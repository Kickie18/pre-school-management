using Kridashala.Api.Contracts;
using Kridashala.Api.Infrastructure;
using Kridashala.Domain.Entities;
using Kridashala.Domain.Enums;
using Kridashala.Infrastructure.Persistence;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Kridashala.Api.Controllers;

/// <summary>Parent / staff / driver invite screens: login status plus (re)sending app invites by SMS.</summary>
[Route("api/invites")]
public class InvitesController(KridashalaDbContext db, ICurrentUser user, INotificationSender sms) : SchoolControllerBase
{
    /// <param name="target">parent, staff or driver.</param>
    /// <param name="loggedIn">Optional filter: true = logged in, false = not logged in.</param>
    /// <param name="programId">Parents only: filter by the child's program.</param>
    /// <param name="q">Name search.</param>
    [HttpGet("{target}")]
    public async Task<InviteSummaryDto> List(InviteTarget target, [FromQuery] bool? loggedIn, [FromQuery] Guid? programId, [FromQuery] string? q, CancellationToken ct)
    {
        var rows = await RowsAsync(target, programId, ct);
        var lastInvites = await db.Invites.Where(i => i.Target == target)
            .GroupBy(i => i.TargetId).Select(g => new { g.Key, At = g.Max(i => i.SentAt) }).ToDictionaryAsync(x => x.Key, x => x.At, ct);
        rows = rows.Select(r => r with { LastInvitedAt = lastInvites.TryGetValue(r.Id, out var at) ? at : null }).ToList();

        var total = rows.Count;
        var inCount = rows.Count(r => r.LoggedIn);
        var shown = rows.Where(r => (loggedIn is null || r.LoggedIn == loggedIn) && (string.IsNullOrWhiteSpace(q) || r.Name.Contains(q, StringComparison.OrdinalIgnoreCase))).ToList();
        return new InviteSummaryDto(total, inCount, total - inCount, shown);
    }

    [HttpPost("{target}/{id:guid}")]
    public async Task<InviteResultDto> Send(InviteTarget target, Guid id, CancellationToken ct)
    {
        var row = (await RowsAsync(target, null, ct)).FirstOrDefault(r => r.Id == id) ?? throw ApiException.NotFound(target.ToString());
        await SendAsync(target, [row], ct);
        return new InviteResultDto(1, $"{(row.LoggedIn ? "Re-invite" : "Invite")} sent to +91 {row.Phone}");
    }

    /// <summary>Invite everyone not logged in yet (reinvite = false) or re-invite everyone already logged in (reinvite = true).</summary>
    [HttpPost("{target}/bulk")]
    public async Task<InviteResultDto> SendBulk(InviteTarget target, BulkInviteRequest r, CancellationToken ct)
    {
        var rows = (await RowsAsync(target, null, ct)).Where(x => x.LoggedIn == r.Reinvite).ToList();
        await SendAsync(target, rows, ct);
        var noun = target.ToString().ToLowerInvariant();
        return new InviteResultDto(rows.Count, rows.Count > 0
            ? $"{(r.Reinvite ? "Re-invites" : "Invites")} sent to {rows.Count} {noun}(s)"
            : $"No {noun}s to {(r.Reinvite ? "re-invite" : "invite")}");
    }

    private async Task SendAsync(InviteTarget target, IReadOnlyList<InviteRowDto> rows, CancellationToken ct)
    {
        var school = await db.Schools.Where(s => s.Id == user.SchoolId).Select(s => s.Name).FirstAsync(ct);
        foreach (var row in rows)
        {
            await sms.SendSmsAsync(row.Phone, $"{school} has invited you to the Kridaverse app. Log in with this mobile number using OTP.", ct);
            db.Invites.Add(new Invite { Target = target, TargetId = row.Id, Name = row.Name, Phone = row.Phone, IsReinvite = row.LoggedIn, SentAt = DateTime.UtcNow, SentBy = user.Name });
        }
        await db.SaveChangesAsync(ct);
    }

    private async Task<List<InviteRowDto>> RowsAsync(InviteTarget target, Guid? programId, CancellationToken ct) => target switch
    {
        InviteTarget.Parent => await db.Children
            .Where(c => c.Status == ChildStatus.Active && (programId == null || c.ProgramId == programId))
            .OrderBy(c => c.Name)
            .Select(c => new InviteRowDto(c.Id, c.Name, c.ParentName + " · Primary contact · " + c.ParentRelation.ToString(), c.ParentPhone,
                c.Program != null ? c.Program.Name : "untagged", c.ParentLoggedIn, null, null))
            .ToListAsync(ct),
        InviteTarget.Staff => await db.Staff.OrderBy(s => s.Name)
            .Select(s => new InviteRowDto(s.Id, s.Name, s.Designation, s.Phone, s.Email == "" ? "No email" : s.Email, s.LoggedIn, s.LastActiveAt, null))
            .ToListAsync(ct),
        _ => await db.Drivers.OrderBy(d => d.Name)
            .Select(d => new InviteRowDto(d.Id, d.Name, "Driver", d.Phone, d.License, d.LoggedIn, d.LastActiveAt, null))
            .ToListAsync(ct),
    };
}
