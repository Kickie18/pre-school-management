using Kridashala.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Kridashala.Infrastructure.Persistence.Configurations;

internal sealed class SubjectConfiguration : IEntityTypeConfiguration<Subject>
{
    public void Configure(EntityTypeBuilder<Subject> b)
    {
        b.ToTable("Subjects");
        b.Property(x => x.Name).HasMaxLength(100).IsRequired();
        b.HasIndex(x => new { x.SchoolId, x.Name }).IsUnique();
        b.HasOne(x => x.School).WithMany().HasForeignKey(x => x.SchoolId);
    }
}

internal sealed class LessonPlanConfiguration : IEntityTypeConfiguration<LessonPlan>
{
    public void Configure(EntityTypeBuilder<LessonPlan> b)
    {
        b.ToTable("LessonPlans");
        b.Property(x => x.Title).HasMaxLength(200).IsRequired();
        b.Property(x => x.Objectives).HasMaxLength(4000);
        b.HasIndex(x => new { x.SchoolId, x.ProgramId, x.Date });
        b.HasOne(x => x.School).WithMany().HasForeignKey(x => x.SchoolId);
        b.HasOne(x => x.Program).WithMany().HasForeignKey(x => x.ProgramId);
        b.HasOne(x => x.Subject).WithMany().HasForeignKey(x => x.SubjectId);
    }
}

internal sealed class AssessmentScaleConfiguration : IEntityTypeConfiguration<AssessmentScale>
{
    public void Configure(EntityTypeBuilder<AssessmentScale> b)
    {
        b.ToTable("AssessmentScales");
        b.Property(x => x.Name).HasMaxLength(150).IsRequired();
        b.HasOne(x => x.School).WithMany().HasForeignKey(x => x.SchoolId);
        b.HasMany(x => x.Levels).WithOne(l => l.Scale).HasForeignKey(l => l.ScaleId).OnDelete(DeleteBehavior.Cascade);
    }
}

internal sealed class AssessmentScaleLevelConfiguration : IEntityTypeConfiguration<AssessmentScaleLevel>
{
    public void Configure(EntityTypeBuilder<AssessmentScaleLevel> b)
    {
        b.ToTable("AssessmentScaleLevels");
        b.Property(x => x.Name).HasMaxLength(50).IsRequired();
        b.HasIndex(x => new { x.ScaleId, x.Name }).IsUnique();
    }
}

internal sealed class AssessmentTemplateConfiguration : IEntityTypeConfiguration<AssessmentTemplate>
{
    public void Configure(EntityTypeBuilder<AssessmentTemplate> b)
    {
        b.ToTable("AssessmentTemplates");
        b.Property(x => x.Name).HasMaxLength(150).IsRequired();
        b.HasOne(x => x.School).WithMany().HasForeignKey(x => x.SchoolId);
        b.HasMany(x => x.Skills).WithOne(s => s.Template).HasForeignKey(s => s.TemplateId).OnDelete(DeleteBehavior.Cascade);
    }
}

internal sealed class AssessmentTemplateSkillConfiguration : IEntityTypeConfiguration<AssessmentTemplateSkill>
{
    public void Configure(EntityTypeBuilder<AssessmentTemplateSkill> b)
    {
        b.ToTable("AssessmentTemplateSkills");
        b.Property(x => x.Name).HasMaxLength(100).IsRequired();
    }
}

internal sealed class AssessmentConfiguration : IEntityTypeConfiguration<Assessment>
{
    public void Configure(EntityTypeBuilder<Assessment> b)
    {
        b.ToTable("Assessments");
        b.Property(x => x.Name).HasMaxLength(200).IsRequired();
        b.HasOne(x => x.School).WithMany().HasForeignKey(x => x.SchoolId);
        b.HasOne(x => x.Program).WithMany().HasForeignKey(x => x.ProgramId);
        b.HasOne(x => x.Scale).WithMany().HasForeignKey(x => x.ScaleId).OnDelete(DeleteBehavior.Restrict);
        b.HasMany(x => x.Skills).WithOne(s => s.Assessment).HasForeignKey(s => s.AssessmentId).OnDelete(DeleteBehavior.Cascade);
    }
}

internal sealed class AssessmentSkillConfiguration : IEntityTypeConfiguration<AssessmentSkill>
{
    public void Configure(EntityTypeBuilder<AssessmentSkill> b)
    {
        b.ToTable("AssessmentSkills");
        b.Property(x => x.Name).HasMaxLength(100).IsRequired();
        b.HasMany(x => x.Scores).WithOne(s => s.Skill).HasForeignKey(s => s.SkillId).OnDelete(DeleteBehavior.Cascade);
    }
}

internal sealed class AssessmentScoreConfiguration : IEntityTypeConfiguration<AssessmentScore>
{
    public void Configure(EntityTypeBuilder<AssessmentScore> b)
    {
        b.ToTable("AssessmentScores");
        b.Property(x => x.Level).HasMaxLength(50).IsRequired();
        b.HasIndex(x => new { x.SkillId, x.ChildId }).IsUnique();
        b.HasOne(x => x.Child).WithMany().HasForeignKey(x => x.ChildId);
    }
}
