using System.Linq.Expressions;
using Kridashala.Api.Contracts;
using Kridashala.Api.Infrastructure;
using Kridashala.Domain.Entities;
using Kridashala.Domain.Enums;
using Kridashala.Infrastructure.Persistence;

namespace Kridashala.Api.Services;

/// <summary>Creates timeline entries. Every activity, attendance mark and diary post ends up in the activity log.</summary>
public sealed class ActivityLogWriter(KridashalaDbContext db, ICurrentUser user)
{
    public static readonly Expression<Func<ActivityLog, ActivityLogDto>> ToDto = l => new ActivityLogDto(
        l.Id, l.Type, l.Title, l.Details, l.ByName, l.OccurredAt, l.FromTime, l.ToTime,
        l.Children.Select(c => c.ChildId).ToList(),
        l.Children.Select(c => c.Child.Name).ToList(),
        l.Staff.Select(s => s.StaffId).ToList(),
        l.Tags.OrderBy(t => t.SortOrder).Select(t => t.Value).ToList(),
        l.Media.OrderBy(m => m.SortOrder).Select(m => new MediaRefDto(m.Url, m.FileName)).ToList());

    public ActivityLog Add(ActivityType type, string title, IEnumerable<Guid> childIds, string details,
        IEnumerable<string>? tags = null, IEnumerable<MediaRefDto>? media = null, IEnumerable<Guid>? staffIds = null,
        TimeOnly? from = null, TimeOnly? to = null)
    {
        var log = new ActivityLog
        {
            Type = type,
            Title = title,
            Details = details,
            ByName = user.Name,
            ByUserId = user.UserId,
            OccurredAt = DateTime.UtcNow,
            FromTime = from,
            ToTime = to,
            Children = childIds.Distinct().Select(id => new ActivityLogChild { ChildId = id }).ToList(),
            Staff = (staffIds ?? []).Distinct().Select(id => new ActivityLogStaff { StaffId = id }).ToList(),
            Tags = (tags ?? []).Where(t => !string.IsNullOrWhiteSpace(t)).Select((t, i) => new ActivityLogTag { Value = t.Trim(), SortOrder = i }).ToList(),
            Media = (media ?? []).Select((m, i) => new ActivityLogMedia { Url = m.Url, FileName = m.FileName, SortOrder = i }).ToList(),
        };
        db.ActivityLogs.Add(log);
        return log;
    }

    public static string Label(ActivityType type) => type switch
    {
        ActivityType.PlayAndLearn => "Play and Learn",
        _ => type.ToString(),
    };

    /// <summary>Same validation rules as the Angular activity form.</summary>
    public static string? Validate(CreateActivityRequest r)
    {
        var choices = r.Choices ?? [];
        var details = r.Details?.Trim() ?? string.Empty;
        var media = r.Media ?? [];
        return r.Type switch
        {
            ActivityType.Attendance => "Use the attendance endpoint to mark attendance",
            ActivityType.Diary when choices.Count == 0 => "Please select the type of communication",
            ActivityType.Diary when details.Length == 0 => "Please write a message",
            ActivityType.Photos when media.Count == 0 => "Please choose photos to upload",
            ActivityType.Videos when media.Count == 0 => "Please choose a video to upload",
            ActivityType.PlayAndLearn when string.IsNullOrWhiteSpace(r.SubType) || choices.Count == 0 => "Please select activity type and name",
            ActivityType.PlayAndLearn when r.FromTime is not null && r.ToTime is not null && r.ToTime <= r.FromTime => "End time must be after start time",
            ActivityType.Observation or ActivityType.Star or ActivityType.Health when choices.Count == 0 => "Please select a type",
            ActivityType.Observation when details.Length == 0 => "Please add details",
            ActivityType.Food when choices.Count == 0 => "Please select a meal type",
            ActivityType.Sleep when r.FromTime is null || r.ToTime is null => "Please select sleep timings",
            ActivityType.Sleep when r.ToTime <= r.FromTime => "Sleep end time must be after the start time",
            ActivityType.Potty when choices.Count == 0 || string.IsNullOrWhiteSpace(r.SubType) => "Please select an activity type",
            _ => null,
        };
    }

    /// <summary>Builds the timeline title and tags exactly like the Angular form's submit().</summary>
    public static (string Title, List<string> Tags) Compose(CreateActivityRequest r)
    {
        var choices = r.Choices ?? [];
        var tags = new List<string>(choices);
        var title = string.Join(", ", choices);
        switch (r.Type)
        {
            case ActivityType.Food:
                title = $"{choices[0]} ({r.FoodSource ?? "School Food"})";
                tags.AddRange((r.Meals ?? []).Select(m => $"{m.Key}: {m.Value}"));
                break;
            case ActivityType.Sleep:
                title = $"Slept {r.FromTime:HH:mm} – {r.ToTime:HH:mm}";
                break;
            case ActivityType.Potty:
                title = $"{r.SubType} – {choices[0]}";
                break;
            case ActivityType.PlayAndLearn:
                title = $"{r.SubType} · {title}";
                break;
            case ActivityType.Health when choices.FirstOrDefault() == "Growth":
                tags.Add($"Height {r.Growth?.HeightCm?.ToString() ?? "-"} cm");
                tags.Add($"Weight {r.Growth?.WeightKg?.ToString() ?? "-"} kg");
                break;
            case ActivityType.Photos:
            case ActivityType.Videos:
                title = $"{r.Media!.Count} {(r.Type == ActivityType.Photos ? "photo(s)" : "video(s)")} shared";
                break;
        }
        return (string.IsNullOrWhiteSpace(title) ? Label(r.Type) : title, tags);
    }
}
