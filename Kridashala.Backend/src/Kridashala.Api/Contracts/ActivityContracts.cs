using System.ComponentModel.DataAnnotations;
using Kridashala.Domain.Enums;

namespace Kridashala.Api.Contracts;

public record MediaRefDto([Required] string Url, string? FileName);

public record GrowthDto(decimal? HeightCm, decimal? WeightKg);

/// <summary>
/// One request shape for every activity form (diary, photos, videos, play and learn, observation, star, food, sleep, potty, health).
/// Choices = the selected chips (communication type, activity name, star type, meal type ...). SubType = Indoor/Outdoor or Diaper/Potty.
/// </summary>
public record CreateActivityRequest(
    ActivityType Type,
    [Required, MinLength(1, ErrorMessage = "Please select at least one child")] List<Guid> ChildIds,
    List<string>? Choices,
    string? SubType,
    [StringLength(2000, ErrorMessage = "Details cannot exceed 2000 characters")] string? Details,
    TimeOnly? FromTime,
    TimeOnly? ToTime,
    string? FoodSource,
    Dictionary<string, string>? Meals,
    GrowthDto? Growth,
    List<MediaRefDto>? Media,
    List<Guid>? StaffIds);

public record ActivityLogDto(
    Guid Id, ActivityType Type, string Title, string Details, string ByName, DateTime OccurredAt, TimeOnly? FromTime, TimeOnly? ToTime,
    IReadOnlyList<Guid> ChildIds, IReadOnlyList<string> ChildNames, IReadOnlyList<Guid> StaffIds, IReadOnlyList<string> Tags, IReadOnlyList<MediaRefDto> Media);

public record TypeCountDto(ActivityType Type, int Count);

public record ActivityLogPageDto(IReadOnlyList<ActivityLogDto> Items, int Total, int Page, int PageSize, IReadOnlyList<TypeCountDto> TypeCounts);

public record DiaryTemplateDto(Guid Id, string Name, string Body);

public record SaveDiaryTemplateRequest([Required, StringLength(100)] string Name, [Required, StringLength(4000)] string Body);

public record UploadedFileDto(string Url, string FileName, string ContentType, long Size);

public record MediaItemDto(string Url, string? FileName, string Kind, string Source, Guid SourceId, string Title, DateTime At, IReadOnlyList<string> ChildNames);
