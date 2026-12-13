using Kridashala.Domain.Entities;

namespace Kridashala.Infrastructure.Persistence.Seed;

/// <summary>Reference data every newly registered school starts with (mirrors the defaults in the Angular app).</summary>
public static class SchoolDefaults
{
    public static readonly string[] Subjects = ["Math", "Language", "Science", "Art", "Music", "Physical Education"];

    public static void Apply(KridashalaDbContext db, Guid schoolId)
    {
        foreach (var s in Subjects)
            db.Subjects.Add(new Subject { SchoolId = schoolId, Name = s });

        db.AssessmentScales.Add(Scale(schoolId, "Emerging / Developing / Achieved", "Emerging", "Developing", "Achieved"));
        db.AssessmentScales.Add(Scale(schoolId, "Grades A–D", "A", "B", "C", "D"));

        db.AssessmentTemplates.Add(Template(schoolId, "Early Years Development", "Language", "Numeracy", "Motor Skills", "Social"));
        db.AssessmentTemplates.Add(Template(schoolId, "Term Review", "Reading", "Writing", "Math", "Art"));

        db.DiaryTemplates.Add(new DiaryTemplate { SchoolId = schoolId, Name = "Homework", Body = "Dear Parents,\n\nToday's homework: " });
        db.DiaryTemplates.Add(new DiaryTemplate { SchoolId = schoolId, Name = "Birthday Wishes", Body = "Wishing our little star a very Happy Birthday! 🎂" });
    }

    private static AssessmentScale Scale(Guid schoolId, string name, params string[] levels) => new()
    {
        SchoolId = schoolId,
        Name = name,
        Levels = levels.Select((l, i) => new AssessmentScaleLevel { Name = l, SortOrder = i }).ToList(),
    };

    private static AssessmentTemplate Template(Guid schoolId, string name, params string[] skills) => new()
    {
        SchoolId = schoolId,
        Name = name,
        Skills = skills.Select((s, i) => new AssessmentTemplateSkill { Name = s, SortOrder = i }).ToList(),
    };
}
