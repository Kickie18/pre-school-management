using System.ComponentModel.DataAnnotations;
using Kridashala.Domain.Enums;

namespace Kridashala.Api.Contracts;

public record SubjectDto(Guid Id, string Name);

public record SaveSubjectRequest([Required, StringLength(100)] string Name);

public record LessonPlanDto(Guid Id, string Title, Guid ProgramId, string ProgramName, Guid? SubjectId, string? Subject, DateOnly Date, string Objectives, LessonPlanStatus Status);

public record SaveLessonPlanRequest([Required, StringLength(200)] string Title, Guid ProgramId, Guid? SubjectId, DateOnly? Date, [StringLength(4000)] string? Objectives);

public record ScaleDto(Guid Id, string Name, IReadOnlyList<string> Levels);

public record CreateScaleRequest([Required, StringLength(150)] string Name, [Required, MinLength(2, ErrorMessage = "Enter at least two levels")] List<string> Levels);

public record AssessmentTemplateDto(Guid Id, string Name, IReadOnlyList<string> Skills);

public record CreateAssessmentTemplateRequest([Required, StringLength(150)] string Name, [Required, MinLength(1)] List<string> Skills);

public record AssessmentSummaryDto(Guid Id, string Name, Guid ProgramId, Guid ScaleId, string ScaleName, DateOnly Date, int SkillCount, int ScoredCount);

public record SkillDto(Guid Id, string Name);

public record ScoreDto(Guid ChildId, Guid SkillId, string Level);

public record AssessmentChildDto(Guid Id, string Name);

public record AssessmentDto(Guid Id, string Name, Guid ProgramId, string ProgramName, Guid ScaleId, string ScaleName, IReadOnlyList<string> Levels, DateOnly Date,
    IReadOnlyList<SkillDto> Skills, IReadOnlyList<AssessmentChildDto> Children, IReadOnlyList<ScoreDto> Scores);

/// <summary>Use TemplateId to copy skills from a template, or pass Skills explicitly.</summary>
public record CreateAssessmentRequest([Required, StringLength(200)] string Name, Guid ProgramId, Guid ScaleId, Guid? TemplateId, List<string>? Skills, DateOnly? Date);

/// <summary>Level null clears the score.</summary>
public record SetScoreRequest(Guid ChildId, Guid SkillId, string? Level);
