using Kridashala.Api.Contracts;
using Kridashala.Api.Infrastructure;
using Kridashala.Api.Services;
using Kridashala.Domain.Entities;
using Kridashala.Domain.Enums;
using Kridashala.Infrastructure.Persistence;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Kridashala.Api.Controllers;

/// <summary>Daily activity composer (diary, photos, videos, play and learn, observation, star, food, sleep, potty, health).</summary>
[Route("api/activities")]
public class ActivitiesController(KridashalaDbContext db, ActivityLogWriter writer) : SchoolControllerBase
{
    [HttpPost]
    public async Task<ActionResult<ActivityLogDto>> Create(CreateActivityRequest r, CancellationToken ct)
    {
        if (ActivityLogWriter.Validate(r) is { } error) throw ApiException.BadRequest(error);

        var childIds = r.ChildIds.Distinct().ToList();
        if (await db.Children.CountAsync(c => childIds.Contains(c.Id) && c.Status == ChildStatus.Active, ct) != childIds.Count)
            throw ApiException.BadRequest("One or more children are not active in this school");
        var staffIds = (r.StaffIds ?? []).Distinct().ToList();
        if (await db.Staff.CountAsync(s => staffIds.Contains(s.Id), ct) != staffIds.Count)
            throw ApiException.BadRequest("One or more staff members do not exist");

        var (title, tags) = ActivityLogWriter.Compose(r);
        var media = r.Type is ActivityType.Photos or ActivityType.Videos ? r.Media : r.Media?.Take(10).ToList();
        var log = writer.Add(r.Type, title, childIds, r.Details?.Trim() ?? string.Empty, tags, media, staffIds, r.FromTime, r.ToTime);
        await db.SaveChangesAsync(ct);

        var dto = await db.ActivityLogs.Where(l => l.Id == log.Id).Select(ActivityLogWriter.ToDto).FirstAsync(ct);
        return CreatedAtAction(nameof(ActivityLogsController.Get), "ActivityLogs", new { id = log.Id }, dto);
    }
}

/// <summary>School activity log, child activity log and notifications feed.</summary>
[Route("api/activity-logs")]
public class ActivityLogsController(KridashalaDbContext db) : SchoolControllerBase
{
    /// <param name="from">Inclusive start date (default: 7 days ago).</param>
    /// <param name="to">Inclusive end date (default: today).</param>
    /// <param name="programId">Only logs involving children of this program.</param>
    /// <param name="type">Activity type.</param>
    /// <param name="by">Author name.</param>
    /// <param name="childId">Child activity log.</param>
    /// <param name="hasMedia">Only entries with photos/videos.</param>
    /// <param name="page">1-based page.</param>
    /// <param name="pageSize">Max 200.</param>
    [HttpGet]
    public async Task<ActivityLogPageDto> List([FromQuery] DateOnly? from, [FromQuery] DateOnly? to, [FromQuery] Guid? programId,
        [FromQuery] ActivityType? type, [FromQuery] string? by, [FromQuery] Guid? childId, [FromQuery] bool? hasMedia,
        [FromQuery] int page = 1, [FromQuery] int pageSize = 50, CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 200);
        var start = (from ?? Today.AddDays(-7)).ToDateTime(TimeOnly.MinValue).ToUniversalTime();
        var end = (to ?? Today).AddDays(1).ToDateTime(TimeOnly.MinValue).ToUniversalTime();

        var query = db.ActivityLogs.Where(l => l.OccurredAt >= start && l.OccurredAt < end);
        if (programId is not null) query = query.Where(l => l.Children.Any(c => c.Child.ProgramId == programId));
        if (childId is not null) query = query.Where(l => l.Children.Any(c => c.ChildId == childId));
        if (!string.IsNullOrWhiteSpace(by)) query = query.Where(l => l.ByName == by);
        if (hasMedia == true) query = query.Where(l => l.Media.Any());

        var typeCounts = await query.GroupBy(l => l.Type).Select(g => new TypeCountDto(g.Key, g.Count())).ToListAsync(ct);
        if (type is not null) query = query.Where(l => l.Type == type);

        var total = await query.CountAsync(ct);
        var items = await query.OrderByDescending(l => l.OccurredAt).Skip((page - 1) * pageSize).Take(pageSize)
            .Select(ActivityLogWriter.ToDto).AsSplitQuery().ToListAsync(ct);
        return new ActivityLogPageDto(items, total, page, pageSize, typeCounts);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ActivityLogDto>> Get(Guid id, CancellationToken ct) =>
        await db.ActivityLogs.Where(l => l.Id == id).Select(ActivityLogWriter.ToDto).FirstOrDefaultAsync(ct) ?? throw ApiException.NotFound("Activity");

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        var log = await db.ActivityLogs.FindAsync([id], ct) ?? throw ApiException.NotFound("Activity");
        db.ActivityLogs.Remove(log);
        await db.SaveChangesAsync(ct);
        return NoContent();
    }
}

[Route("api/diary-templates")]
public class DiaryTemplatesController(KridashalaDbContext db) : SchoolControllerBase
{
    [HttpGet]
    public async Task<IReadOnlyList<DiaryTemplateDto>> List(CancellationToken ct) =>
        await db.DiaryTemplates.OrderBy(t => t.Name).Select(t => new DiaryTemplateDto(t.Id, t.Name, t.Body)).ToListAsync(ct);

    [HttpPost]
    public async Task<ActionResult<DiaryTemplateDto>> Create(SaveDiaryTemplateRequest r, CancellationToken ct)
    {
        var t = new DiaryTemplate { Name = r.Name.Trim(), Body = r.Body };
        db.DiaryTemplates.Add(t);
        await db.SaveChangesAsync(ct);
        return Created($"/api/diary-templates/{t.Id}", new DiaryTemplateDto(t.Id, t.Name, t.Body));
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        var t = await db.DiaryTemplates.FindAsync([id], ct) ?? throw ApiException.NotFound("Template");
        db.DiaryTemplates.Remove(t);
        await db.SaveChangesAsync(ct);
        return NoContent();
    }
}

/// <summary>File uploads for photos, videos, albums and logos, plus the media library.</summary>
[Route("api/media")]
public class MediaController(KridashalaDbContext db, ICurrentUser user, UploadStorage storage) : SchoolControllerBase
{
    private static readonly Dictionary<string, string> Allowed = new(StringComparer.OrdinalIgnoreCase)
    {
        ["image/jpeg"] = ".jpg", ["image/png"] = ".png", ["image/webp"] = ".webp", ["video/mp4"] = ".mp4",
    };

    [HttpPost, RequestSizeLimit(200_000_000), Consumes("multipart/form-data")]
    public async Task<ActionResult<IReadOnlyList<UploadedFileDto>>> Upload([FromForm] List<IFormFile> files, CancellationToken ct)
    {
        if (files.Count == 0) throw ApiException.BadRequest("No files uploaded");
        if (files.Count > 10) throw ApiException.BadRequest("You can upload up to 10 files at a time");
        if (files.FirstOrDefault(f => !Allowed.ContainsKey(f.ContentType)) is { } bad)
            throw ApiException.BadRequest($"Unsupported format: {bad.FileName}. Allowed: JPG, PNG, WEBP, MP4");

        var relativeDir = $"{user.SchoolId:N}/{DateTime.UtcNow:yyyyMM}";
        var dir = Path.Combine(storage.RootPath, user.SchoolId.ToString("N"), DateTime.UtcNow.ToString("yyyyMM"));
        Directory.CreateDirectory(dir);

        var result = new List<UploadedFileDto>();
        foreach (var file in files)
        {
            var name = $"{Guid.NewGuid():N}{Allowed[file.ContentType]}";
            await using (var stream = System.IO.File.Create(Path.Combine(dir, name)))
                await file.CopyToAsync(stream, ct);
            result.Add(new UploadedFileDto($"{UploadStorage.RequestPath}/{relativeDir}/{name}", Path.GetFileName(file.FileName), file.ContentType, file.Length));
        }
        return result;
    }

    /// <summary>Everything shared as media: activity photos/videos and album photos.</summary>
    [HttpGet("library")]
    public async Task<IReadOnlyList<MediaItemDto>> Library([FromQuery] DateOnly? from, [FromQuery] DateOnly? to, [FromQuery] string? q, CancellationToken ct)
    {
        var start = (from ?? Today.AddDays(-30)).ToDateTime(TimeOnly.MinValue).ToUniversalTime();
        var end = (to ?? Today).AddDays(1).ToDateTime(TimeOnly.MinValue).ToUniversalTime();

        var fromLogs = await db.ActivityLogs.Where(l => l.OccurredAt >= start && l.OccurredAt < end && l.Media.Any())
            .Select(l => new { l.Id, l.Type, l.Title, l.OccurredAt, Children = l.Children.Select(c => c.Child.Name).ToList(), Media = l.Media.Select(m => new { m.Url, m.FileName }).ToList() })
            .AsSplitQuery().ToListAsync(ct);
        var startDate = DateOnly.FromDateTime(start);
        var endDate = DateOnly.FromDateTime(end);
        var fromAlbums = await db.Albums.Where(a => a.Date >= startDate && a.Date < endDate)
            .Select(a => new { a.Id, a.Name, a.Date, a.CreatedAt, Photos = a.Photos.OrderBy(p => p.SortOrder).Select(p => p.Url).ToList() })
            .ToListAsync(ct);

        var items = fromLogs.SelectMany(l => l.Media.Select(m => new MediaItemDto(m.Url, m.FileName, l.Type == ActivityType.Videos ? "video" : "photo", "activity", l.Id, l.Title, l.OccurredAt, l.Children)))
            .Concat(fromAlbums.SelectMany(a => a.Photos.Select(url => new MediaItemDto(url, null, "photo", "album", a.Id, a.Name, a.CreatedAt, []))))
            .Where(i => string.IsNullOrWhiteSpace(q) || i.Title.Contains(q, StringComparison.OrdinalIgnoreCase) || i.ChildNames.Any(n => n.Contains(q, StringComparison.OrdinalIgnoreCase)))
            .OrderByDescending(i => i.At).ToList();
        return items;
    }
}
