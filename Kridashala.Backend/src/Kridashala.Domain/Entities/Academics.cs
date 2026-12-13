using Kridashala.Domain.Common;
using Kridashala.Domain.Enums;

namespace Kridashala.Domain.Entities;

public class Subject : TenantEntity
{
    public string Name { get; set; } = string.Empty;
}

public class LessonPlan : TenantEntity
{
    public string Title { get; set; } = string.Empty;
    public Guid ProgramId { get; set; }
    public SchoolProgram Program { get; set; } = null!;
    public Guid? SubjectId { get; set; }
    public Subject? Subject { get; set; }
    public DateOnly Date { get; set; }
    public string Objectives { get; set; } = string.Empty;
    public LessonPlanStatus Status { get; set; } = LessonPlanStatus.Draft;
}

public class AssessmentScale : TenantEntity
{
    public string Name { get; set; } = string.Empty;
    public ICollection<AssessmentScaleLevel> Levels { get; set; } = new List<AssessmentScaleLevel>();
}

public class AssessmentScaleLevel
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid ScaleId { get; set; }
    public AssessmentScale Scale { get; set; } = null!;
    public string Name { get; set; } = string.Empty;
    public int SortOrder { get; set; }
}

/// <summary>Reusable list of skills used to create an assessment (e.g. "Early Years Development").</summary>
public class AssessmentTemplate : TenantEntity
{
    public string Name { get; set; } = string.Empty;
    public ICollection<AssessmentTemplateSkill> Skills { get; set; } = new List<AssessmentTemplateSkill>();
}

public class AssessmentTemplateSkill
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TemplateId { get; set; }
    public AssessmentTemplate Template { get; set; } = null!;
    public string Name { get; set; } = string.Empty;
    public int SortOrder { get; set; }
}

public class Assessment : TenantEntity
{
    public string Name { get; set; } = string.Empty;
    public Guid ProgramId { get; set; }
    public SchoolProgram Program { get; set; } = null!;
    public Guid ScaleId { get; set; }
    public AssessmentScale Scale { get; set; } = null!;
    public DateOnly Date { get; set; }

    public ICollection<AssessmentSkill> Skills { get; set; } = new List<AssessmentSkill>();
}

public class AssessmentSkill
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid AssessmentId { get; set; }
    public Assessment Assessment { get; set; } = null!;
    public string Name { get; set; } = string.Empty;
    public int SortOrder { get; set; }

    public ICollection<AssessmentScore> Scores { get; set; } = new List<AssessmentScore>();
}

/// <summary>Level awarded to one child for one skill of an assessment.</summary>
public class AssessmentScore
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid SkillId { get; set; }
    public AssessmentSkill Skill { get; set; } = null!;
    public Guid ChildId { get; set; }
    public Child Child { get; set; } = null!;
    public string Level { get; set; } = string.Empty;
    public DateTime ScoredAt { get; set; }
}
