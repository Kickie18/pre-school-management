using System.Linq.Expressions;
using Kridashala.Api.Contracts;
using Kridashala.Api.Infrastructure;
using Kridashala.Domain.Entities;
using Kridashala.Domain.Enums;
using Kridashala.Infrastructure.Persistence;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Kridashala.Api.Controllers;

[Route("api/subjects")]
public class SubjectsController(KridashalaDbContext db) : SchoolControllerBase
{
    [HttpGet]
    public async Task<IReadOnlyList<SubjectDto>> List(CancellationToken ct) =>
        await db.Subjects.OrderBy(s => s.Name).Select(s => new SubjectDto(s.Id, s.Name)).ToListAsync(ct);

    [HttpPost]
    public async Task<ActionResult<SubjectDto>> Create(SaveSubjectRequest r, CancellationToken ct)
    {
        var name = r.Name.Trim();
        if (await db.Subjects.AnyAsync(s => s.Name == name, ct)) throw ApiException.Conflict("Subject already exists");
        var subject = new Subject { Name = name };
        db.Subjects.Add(subject);
        await db.SaveChangesAsync(ct);
        return Created($"/api/subjects/{subject.Id}", new SubjectDto(subject.Id, subject.Name));
    }

    /// <summary>Lesson plans keep their content; their subject is cleared.</summary>
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        var subject = await db.Subjects.FindAsync([id], ct) ?? throw ApiException.NotFound("Subject");
        await db.LessonPlans.Where(l => l.SubjectId == id).ExecuteUpdateAsync(s => s.SetProperty(l => l.SubjectId, (Guid?)null), ct);
        db.Subjects.Remove(subject);
        await db.SaveChangesAsync(ct);
        return NoContent();
    }
}

/// <summary>Learning management system: lesson plans move from draft to published.</summary>
[Route("api/lesson-plans")]
public class LessonPlansController(KridashalaDbContext db) : SchoolControllerBase
{
    private static readonly Expression<Func<LessonPlan, LessonPlanDto>> ToDto = l => new LessonPlanDto(
        l.Id, l.Title, l.ProgramId, l.Program.Name, l.SubjectId, l.Subject != null ? l.Subject.Name : null, l.Date, l.Objectives, l.Status);

    [HttpGet]
    public async Task<IReadOnlyList<LessonPlanDto>> List([FromQuery] Guid? programId, [FromQuery] LessonPlanStatus? status, CancellationToken ct)
    {
        var query = db.LessonPlans.AsQueryable();
        if (programId is not null) query = query.Where(l => l.ProgramId == programId);
        if (status is not null) query = query.Where(l => l.Status == status);
        return await query.OrderByDescending(l => l.Date).Select(ToDto).ToListAsync(ct);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<LessonPlanDto>> Get(Guid id, CancellationToken ct) =>
        await db.LessonPlans.Where(l => l.Id == id).Select(ToDto).FirstOrDefaultAsync(ct) ?? throw ApiException.NotFound("Lesson plan");

    /// <summary>New lesson plans are saved as drafts.</summary>
    [HttpPost]
    public async Task<ActionResult<LessonPlanDto>> Create(SaveLessonPlanRequest r, CancellationToken ct)
    {
        var plan = new LessonPlan { Status = LessonPlanStatus.Draft };
        await ApplyAsync(plan, r, ct);
        db.LessonPlans.Add(plan);
        await db.SaveChangesAsync(ct);
        return CreatedAtAction(nameof(Get), new { id = plan.Id }, (await Get(plan.Id, ct)).Value);
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<LessonPlanDto>> Update(Guid id, SaveLessonPlanRequest r, CancellationToken ct)
    {
        var plan = await db.LessonPlans.FindAsync([id], ct) ?? throw ApiException.NotFound("Lesson plan");
        await ApplyAsync(plan, r, ct);
        await db.SaveChangesAsync(ct);
        return await Get(id, ct);
    }

    [HttpPost("{id:guid}/publish")]
    public async Task<ActionResult<LessonPlanDto>> Publish(Guid id, CancellationToken ct)
    {
        var plan = await db.LessonPlans.FindAsync([id], ct) ?? throw ApiException.NotFound("Lesson plan");
        plan.Status = LessonPlanStatus.Published;
        await db.SaveChangesAsync(ct);
        return await Get(id, ct);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        var plan = await db.LessonPlans.FindAsync([id], ct) ?? throw ApiException.NotFound("Lesson plan");
        db.LessonPlans.Remove(plan);
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    private async Task ApplyAsync(LessonPlan plan, SaveLessonPlanRequest r, CancellationToken ct)
    {
        if (!await db.Programs.AnyAsync(p => p.Id == r.ProgramId, ct)) throw ApiException.BadRequest("Program does not exist");
        if (r.SubjectId is not null && !await db.Subjects.AnyAsync(s => s.Id == r.SubjectId, ct)) throw ApiException.BadRequest("Subject does not exist");
        plan.Title = r.Title.Trim();
        plan.ProgramId = r.ProgramId;
        plan.SubjectId = r.SubjectId;
        plan.Date = r.Date ?? Today;
        plan.Objectives = r.Objectives?.Trim() ?? string.Empty;
    }
}

[Route("api/assessment-scales")]
public class AssessmentScalesController(KridashalaDbContext db) : SchoolControllerBase
{
    [HttpGet]
    public async Task<IReadOnlyList<ScaleDto>> List(CancellationToken ct) =>
        await db.AssessmentScales.OrderBy(s => s.CreatedAt)
            .Select(s => new ScaleDto(s.Id, s.Name, s.Levels.OrderBy(l => l.SortOrder).Select(l => l.Name).ToList())).ToListAsync(ct);

    [HttpPost]
    public async Task<ActionResult<ScaleDto>> Create(CreateScaleRequest r, CancellationToken ct)
    {
        var levels = r.Levels.Select(l => l.Trim()).Where(l => l.Length > 0).Distinct().ToList();
        if (levels.Count < 2) throw ApiException.BadRequest("Enter a name and at least two levels");
        var scale = new AssessmentScale { Name = r.Name.Trim(), Levels = levels.Select((l, i) => new AssessmentScaleLevel { Name = l, SortOrder = i }).ToList() };
        db.AssessmentScales.Add(scale);
        await db.SaveChangesAsync(ct);
        return Created($"/api/assessment-scales/{scale.Id}", new ScaleDto(scale.Id, scale.Name, levels));
    }
}

[Route("api/assessment-templates")]
public class AssessmentTemplatesController(KridashalaDbContext db) : SchoolControllerBase
{
    [HttpGet]
    public async Task<IReadOnlyList<AssessmentTemplateDto>> List(CancellationToken ct) =>
        await db.AssessmentTemplates.OrderBy(t => t.Name)
            .Select(t => new AssessmentTemplateDto(t.Id, t.Name, t.Skills.OrderBy(s => s.SortOrder).Select(s => s.Name).ToList())).ToListAsync(ct);

    [HttpPost]
    public async Task<ActionResult<AssessmentTemplateDto>> Create(CreateAssessmentTemplateRequest r, CancellationToken ct)
    {
        var skills = r.Skills.Select(s => s.Trim()).Where(s => s.Length > 0).Distinct().ToList();
        if (skills.Count == 0) throw ApiException.BadRequest("Add at least one skill");
        var template = new AssessmentTemplate { Name = r.Name.Trim(), Skills = skills.Select((s, i) => new AssessmentTemplateSkill { Name = s, SortOrder = i }).ToList() };
        db.AssessmentTemplates.Add(template);
        await db.SaveChangesAsync(ct);
        return Created($"/api/assessment-templates/{template.Id}", new AssessmentTemplateDto(template.Id, template.Name, skills));
    }
}

[Route("api/assessments")]
public class AssessmentsController(KridashalaDbContext db) : SchoolControllerBase
{
    [HttpGet]
    public async Task<IReadOnlyList<AssessmentSummaryDto>> List([FromQuery] Guid? programId, CancellationToken ct)
    {
        var query = db.Assessments.AsQueryable();
        if (programId is not null) query = query.Where(a => a.ProgramId == programId);
        return await query.OrderByDescending(a => a.Date)
            .Select(a => new AssessmentSummaryDto(a.Id, a.Name, a.ProgramId, a.ScaleId, a.Scale.Name, a.Date, a.Skills.Count, a.Skills.SelectMany(s => s.Scores).Count()))
            .ToListAsync(ct);
    }

    /// <summary>Full scoring grid: skills × active children of the program, with existing scores.</summary>
    [HttpGet("{id:guid}")]
    public async Task<ActionResult<AssessmentDto>> Get(Guid id, CancellationToken ct)
    {
        var a = await db.Assessments.Where(x => x.Id == id)
            .Select(x => new
            {
                x.Id, x.Name, x.ProgramId, Program = x.Program.Name, x.ScaleId, Scale = x.Scale.Name, x.Date,
                Levels = x.Scale.Levels.OrderBy(l => l.SortOrder).Select(l => l.Name).ToList(),
                Skills = x.Skills.OrderBy(s => s.SortOrder).Select(s => new SkillDto(s.Id, s.Name)).ToList(),
                Scores = x.Skills.SelectMany(s => s.Scores).Select(s => new ScoreDto(s.ChildId, s.SkillId, s.Level)).ToList(),
            })
            .AsSplitQuery().FirstOrDefaultAsync(ct) ?? throw ApiException.NotFound("Assessment");

        var children = await db.Children.Where(c => c.ProgramId == a.ProgramId && c.Status == ChildStatus.Active)
            .OrderBy(c => c.Name).Select(c => new AssessmentChildDto(c.Id, c.Name)).ToListAsync(ct);
        return new AssessmentDto(a.Id, a.Name, a.ProgramId, a.Program, a.ScaleId, a.Scale, a.Levels, a.Date, a.Skills, children, a.Scores);
    }

    [HttpPost]
    public async Task<ActionResult<AssessmentDto>> Create(CreateAssessmentRequest r, CancellationToken ct)
    {
        if (!await db.Programs.AnyAsync(p => p.Id == r.ProgramId, ct)) throw ApiException.BadRequest("Program does not exist");
        if (!await db.AssessmentScales.AnyAsync(s => s.Id == r.ScaleId, ct)) throw ApiException.BadRequest("Scale does not exist");

        var skills = r.Skills ?? [];
        if (r.TemplateId is { } templateId)
            skills = await db.AssessmentTemplates.Where(t => t.Id == templateId).SelectMany(t => t.Skills).OrderBy(s => s.SortOrder).Select(s => s.Name).ToListAsync(ct);
        skills = skills.Select(s => s.Trim()).Where(s => s.Length > 0).Distinct().ToList();
        if (skills.Count == 0) throw ApiException.BadRequest("Choose a template or add at least one skill");

        var assessment = new Assessment
        {
            Name = r.Name.Trim(), ProgramId = r.ProgramId, ScaleId = r.ScaleId, Date = r.Date ?? Today,
            Skills = skills.Select((s, i) => new AssessmentSkill { Name = s, SortOrder = i }).ToList(),
        };
        db.Assessments.Add(assessment);
        await db.SaveChangesAsync(ct);
        return CreatedAtAction(nameof(Get), new { id = assessment.Id }, (await Get(assessment.Id, ct)).Value);
    }

    /// <summary>Set (or clear) one child's level for one skill.</summary>
    [HttpPut("{id:guid}/scores")]
    public async Task<IActionResult> SetScore(Guid id, SetScoreRequest r, CancellationToken ct)
    {
        var info = await db.Assessments.Where(a => a.Id == id)
            .Select(a => new { a.ProgramId, HasSkill = a.Skills.Any(s => s.Id == r.SkillId), Levels = a.Scale.Levels.Select(l => l.Name).ToList() })
            .FirstOrDefaultAsync(ct) ?? throw ApiException.NotFound("Assessment");
        if (!info.HasSkill) throw ApiException.BadRequest("Skill does not belong to this assessment");
        if (!await db.Children.AnyAsync(c => c.Id == r.ChildId && c.ProgramId == info.ProgramId, ct)) throw ApiException.BadRequest("Child is not in this program");

        var score = await db.AssessmentScores.FirstOrDefaultAsync(s => s.SkillId == r.SkillId && s.ChildId == r.ChildId, ct);
        if (string.IsNullOrWhiteSpace(r.Level))
        {
            if (score is not null) db.AssessmentScores.Remove(score);
        }
        else
        {
            if (!info.Levels.Contains(r.Level)) throw ApiException.BadRequest($"Level must be one of: {string.Join(", ", info.Levels)}");
            score ??= db.AssessmentScores.Add(new AssessmentScore { SkillId = r.SkillId, ChildId = r.ChildId }).Entity;
            score.Level = r.Level;
            score.ScoredAt = DateTime.UtcNow;
        }
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        var assessment = await db.Assessments.FindAsync([id], ct) ?? throw ApiException.NotFound("Assessment");
        db.Assessments.Remove(assessment);
        await db.SaveChangesAsync(ct);
        return NoContent();
    }
}
