using System.Linq.Expressions;
using Kridashala.Api.Contracts;
using Kridashala.Api.Infrastructure;
using Kridashala.Domain.Entities;
using Kridashala.Infrastructure.Persistence;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Kridashala.Api.Controllers;

[Route("api/parent-notes")]
public class ParentNotesController(KridashalaDbContext db, ICurrentUser user) : SchoolControllerBase
{
    internal static readonly Expression<Func<ParentNote, ParentNoteDto>> ToDto = n => new ParentNoteDto(
        n.Id, n.ChildId, n.Child.Name, n.Child.ProgramId, n.Child.Program != null ? n.Child.Program.Name : "untagged", n.Child.ParentName,
        n.Text, n.SentAt, n.Reply, n.RepliedAt, n.RepliedBy);

    /// <param name="programId">Filter by the child's program.</param>
    /// <param name="answered">true = answered, false = unanswered, omitted = all.</param>
    [HttpGet]
    public async Task<IReadOnlyList<ParentNoteDto>> List([FromQuery] Guid? programId, [FromQuery] bool? answered, CancellationToken ct)
    {
        var query = db.ParentNotes.AsQueryable();
        if (programId is not null) query = query.Where(n => n.Child.ProgramId == programId);
        if (answered is not null) query = query.Where(n => (n.Reply != null) == answered);
        return await query.OrderByDescending(n => n.SentAt).Select(ToDto).ToListAsync(ct);
    }

    [HttpPost("{id:guid}/reply")]
    public async Task<ActionResult<ParentNoteDto>> Reply(Guid id, ReplyRequest r, CancellationToken ct)
    {
        var note = await db.ParentNotes.FindAsync([id], ct) ?? throw ApiException.NotFound("Parent note");
        note.Reply = r.Text.Trim();
        note.RepliedAt = DateTime.UtcNow;
        note.RepliedBy = user.Name;
        await db.SaveChangesAsync(ct);
        return await db.ParentNotes.Where(n => n.Id == id).Select(ToDto).FirstAsync(ct);
    }
}

/// <summary>Staff Connect: direct, group and broadcast conversations between staff.</summary>
[Route("api/conversations")]
public class ConversationsController(KridashalaDbContext db, ICurrentUser user) : SchoolControllerBase
{
    [HttpGet]
    public async Task<IReadOnlyList<ConversationSummaryDto>> List([FromQuery] Domain.Enums.ConversationKind? kind, CancellationToken ct)
    {
        var query = db.Conversations.AsQueryable();
        if (kind is not null) query = query.Where(c => c.Kind == kind);
        return await query
            .Select(c => new
            {
                c.Id, c.Kind, c.Title, c.CreatedAt,
                StaffIds = c.Participants.Select(p => p.StaffId).ToList(),
                Last = c.Messages.OrderByDescending(m => m.SentAt).Select(m => new { m.Text, m.SentAt }).FirstOrDefault(),
                Count = c.Messages.Count,
            })
            .OrderByDescending(c => c.Last != null ? c.Last.SentAt : c.CreatedAt)
            .Select(c => new ConversationSummaryDto(c.Id, c.Kind, c.Title, c.StaffIds, c.Last != null ? c.Last.Text : null, c.Last != null ? c.Last.SentAt : null, c.Count))
            .ToListAsync(ct);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ConversationDto>> Get(Guid id, CancellationToken ct)
    {
        var me = user.UserId;
        return await db.Conversations.Where(c => c.Id == id)
            .Select(c => new ConversationDto(c.Id, c.Kind, c.Title,
                c.Participants.Select(p => p.StaffId).ToList(),
                c.Participants.Select(p => p.Staff.Name).ToList(),
                c.Messages.OrderBy(m => m.SentAt).Select(m => new MessageDto(m.Id, m.SenderName, m.SenderUserId == me, m.Text, m.SentAt)).ToList()))
            .AsSplitQuery().FirstOrDefaultAsync(ct) ?? throw ApiException.NotFound("Conversation");
    }

    [HttpPost]
    public async Task<ActionResult<ConversationDto>> Create(CreateConversationRequest r, CancellationToken ct)
    {
        var ids = r.StaffIds.Distinct().ToList();
        var names = await db.Staff.Where(s => ids.Contains(s.Id)).Select(s => s.Name).ToListAsync(ct);
        if (names.Count != ids.Count) throw ApiException.BadRequest("One or more recipients do not exist");
        if (r.Kind == Domain.Enums.ConversationKind.Direct && ids.Count != 1) throw ApiException.BadRequest("A direct message needs exactly one recipient");

        var title = r.Kind switch
        {
            Domain.Enums.ConversationKind.Group => string.IsNullOrWhiteSpace(r.GroupName) ? "New group" : r.GroupName.Trim(),
            Domain.Enums.ConversationKind.Broadcast => $"Broadcast ({ids.Count})",
            _ => names[0],
        };
        var conversation = new Conversation
        {
            Kind = r.Kind, Title = title, CreatedByUserId = user.UserId,
            Participants = ids.Select(id => new ConversationParticipant { StaffId = id }).ToList(),
            Messages = [NewMessage(r.Message)],
        };
        db.Conversations.Add(conversation);
        await db.SaveChangesAsync(ct);
        return CreatedAtAction(nameof(Get), new { id = conversation.Id }, (await Get(conversation.Id, ct)).Value);
    }

    [HttpPost("{id:guid}/messages")]
    public async Task<ActionResult<MessageDto>> Send(Guid id, SendMessageRequest r, CancellationToken ct)
    {
        if (!await db.Conversations.AnyAsync(c => c.Id == id, ct)) throw ApiException.NotFound("Conversation");
        var message = NewMessage(r.Text);
        message.ConversationId = id;
        db.ConversationMessages.Add(message);
        await db.SaveChangesAsync(ct);
        return new MessageDto(message.Id, message.SenderName, true, message.Text, message.SentAt);
    }

    private ConversationMessage NewMessage(string text) =>
        new() { SenderUserId = user.UserId, SenderName = user.Name, Text = text.Trim(), SentAt = DateTime.UtcNow };
}

[Route("api/notices")]
public class NoticesController(KridashalaDbContext db, ICurrentUser user) : SchoolControllerBase
{
    internal static readonly Expression<Func<Notice, NoticeDto>> ToDto = n => new NoticeDto(
        n.Id, n.Title, n.Body, n.Programs.Select(p => p.ProgramId).ToList(), n.Programs.Select(p => p.Program.Name).ToList(),
        n.AuthorName, n.PostedAt, n.Important, n.Archived);

    /// <param name="programId">Notices sent to this program.</param>
    /// <param name="important">Only important notices.</param>
    /// <param name="archived">false (default) = live notices, true = archive.</param>
    /// <param name="q">Title search.</param>
    [HttpGet]
    public async Task<IReadOnlyList<NoticeDto>> List([FromQuery] Guid? programId, [FromQuery] bool? important, [FromQuery] bool archived = false, [FromQuery] string? q = null, CancellationToken ct = default)
    {
        var query = db.Notices.Where(n => n.Archived == archived);
        if (programId is not null) query = query.Where(n => n.Programs.Any(p => p.ProgramId == programId));
        if (important == true) query = query.Where(n => n.Important);
        if (!string.IsNullOrWhiteSpace(q)) query = query.Where(n => n.Title.Contains(q.Trim()));
        return await query.OrderByDescending(n => n.PostedAt).Select(ToDto).ToListAsync(ct);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<NoticeDto>> Get(Guid id, CancellationToken ct) =>
        await db.Notices.Where(n => n.Id == id).Select(ToDto).FirstOrDefaultAsync(ct) ?? throw ApiException.NotFound("Notice");

    [HttpPost]
    public async Task<ActionResult<NoticeDto>> Create(SaveNoticeRequest r, CancellationToken ct)
    {
        await EnsureProgramsAsync(r.ProgramIds, ct);
        var notice = new Notice { AuthorName = user.Name, AuthorUserId = user.UserId, PostedAt = DateTime.UtcNow };
        Apply(notice, r);
        db.Notices.Add(notice);
        await db.SaveChangesAsync(ct);
        return CreatedAtAction(nameof(Get), new { id = notice.Id }, (await Get(notice.Id, ct)).Value);
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<NoticeDto>> Update(Guid id, SaveNoticeRequest r, CancellationToken ct)
    {
        var notice = await db.Notices.Include(n => n.Programs).FirstOrDefaultAsync(n => n.Id == id, ct) ?? throw ApiException.NotFound("Notice");
        await EnsureProgramsAsync(r.ProgramIds, ct);
        Apply(notice, r);
        await db.SaveChangesAsync(ct);
        return await Get(id, ct);
    }

    /// <summary>Mark important / unimportant, archive / unarchive.</summary>
    [HttpPatch("{id:guid}")]
    public async Task<ActionResult<NoticeDto>> Patch(Guid id, PatchNoticeRequest r, CancellationToken ct)
    {
        var notice = await db.Notices.FindAsync([id], ct) ?? throw ApiException.NotFound("Notice");
        if (r.Important is { } important) notice.Important = important;
        if (r.Archived is { } archived) notice.Archived = archived;
        await db.SaveChangesAsync(ct);
        return await Get(id, ct);
    }

    [HttpPost("bulk-delete")]
    public async Task<IActionResult> BulkDelete(IdsRequest r, CancellationToken ct)
    {
        var notices = await db.Notices.Where(n => r.Ids.Contains(n.Id)).ToListAsync(ct);
        db.Notices.RemoveRange(notices);
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    private static void Apply(Notice notice, SaveNoticeRequest r)
    {
        notice.Title = r.Title.Trim();
        notice.Body = r.Body.Trim();
        notice.Important = r.Important;
        CollectionSync.SyncLinks(notice.Programs, r.ProgramIds, p => p.ProgramId, id => new NoticeProgram { NoticeId = notice.Id, ProgramId = id });
    }

    private async Task EnsureProgramsAsync(List<Guid> ids, CancellationToken ct)
    {
        var distinct = ids.Distinct().ToList();
        if (await db.Programs.CountAsync(p => distinct.Contains(p.Id), ct) != distinct.Count)
            throw ApiException.BadRequest("One or more programs do not exist");
    }
}

[Route("api/albums")]
public class AlbumsController(KridashalaDbContext db) : SchoolControllerBase
{
    private static readonly Expression<Func<Album, AlbumDto>> ToDto = a => new AlbumDto(
        a.Id, a.Name, a.Date, a.Programs.Select(p => p.ProgramId).ToList(), a.Photos.OrderBy(p => p.SortOrder).Select(p => p.Url).ToList());

    [HttpGet]
    public async Task<IReadOnlyList<AlbumDto>> List([FromQuery] DateOnly? from, [FromQuery] DateOnly? to, [FromQuery] Guid? programId, CancellationToken ct)
    {
        var query = db.Albums.AsQueryable();
        if (from is not null) query = query.Where(a => a.Date >= from);
        if (to is not null) query = query.Where(a => a.Date <= to);
        if (programId is not null) query = query.Where(a => a.Programs.Any(p => p.ProgramId == programId));
        return await query.OrderByDescending(a => a.Date).ThenByDescending(a => a.CreatedAt).Select(ToDto).AsSplitQuery().ToListAsync(ct);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<AlbumDto>> Get(Guid id, CancellationToken ct) =>
        await db.Albums.Where(a => a.Id == id).Select(ToDto).FirstOrDefaultAsync(ct) ?? throw ApiException.NotFound("Album");

    [HttpPost]
    public async Task<ActionResult<AlbumDto>> Create(CreateAlbumRequest r, CancellationToken ct)
    {
        var programIds = (r.ProgramIds ?? []).Distinct().ToList();
        if (await db.Programs.CountAsync(p => programIds.Contains(p.Id), ct) != programIds.Count)
            throw ApiException.BadRequest("One or more programs do not exist");

        var album = new Album
        {
            Name = r.Name.Trim(), Date = r.Date ?? Today,
            Programs = programIds.Select(id => new AlbumProgram { ProgramId = id }).ToList(),
            Photos = r.Photos.Select((url, i) => new AlbumPhoto { Url = url, SortOrder = i }).ToList(),
        };
        db.Albums.Add(album);
        await db.SaveChangesAsync(ct);
        return CreatedAtAction(nameof(Get), new { id = album.Id }, (await Get(album.Id, ct)).Value);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        var album = await db.Albums.FindAsync([id], ct) ?? throw ApiException.NotFound("Album");
        db.Albums.Remove(album);
        await db.SaveChangesAsync(ct);
        return NoContent();
    }
}
