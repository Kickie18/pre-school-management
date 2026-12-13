using System.Linq.Expressions;
using Kridashala.Domain.Common;
using Kridashala.Domain.Entities;
using Kridashala.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace Kridashala.Infrastructure.Persistence;

public class KridashalaDbContext : DbContext
{
    private readonly ITenantProvider? _tenant;

    public KridashalaDbContext(DbContextOptions<KridashalaDbContext> options, ITenantProvider? tenant = null)
        : base(options)
    {
        _tenant = tenant;
    }

    /// <summary>Referenced by the global query filters, evaluated per context instance.</summary>
    public Guid? CurrentSchoolId => _tenant?.SchoolId;

    public DbSet<School> Schools => Set<School>();
    public DbSet<AppUser> Users => Set<AppUser>();
    public DbSet<OtpChallenge> OtpChallenges => Set<OtpChallenge>();
    public DbSet<Invite> Invites => Set<Invite>();

    public DbSet<SchoolProgram> Programs => Set<SchoolProgram>();
    public DbSet<Child> Children => Set<Child>();
    public DbSet<Staff> Staff => Set<Staff>();
    public DbSet<StaffProgram> StaffPrograms => Set<StaffProgram>();
    public DbSet<Driver> Drivers => Set<Driver>();
    public DbSet<DriverRoute> DriverRoutes => Set<DriverRoute>();
    public DbSet<ChildAttendance> ChildAttendance => Set<ChildAttendance>();
    public DbSet<StaffAttendance> StaffAttendance => Set<StaffAttendance>();

    public DbSet<Notice> Notices => Set<Notice>();
    public DbSet<NoticeProgram> NoticePrograms => Set<NoticeProgram>();
    public DbSet<ActivityLog> ActivityLogs => Set<ActivityLog>();
    public DbSet<ActivityLogChild> ActivityLogChildren => Set<ActivityLogChild>();
    public DbSet<ActivityLogStaff> ActivityLogStaff => Set<ActivityLogStaff>();
    public DbSet<DiaryTemplate> DiaryTemplates => Set<DiaryTemplate>();
    public DbSet<ParentNote> ParentNotes => Set<ParentNote>();
    public DbSet<Conversation> Conversations => Set<Conversation>();
    public DbSet<ConversationParticipant> ConversationParticipants => Set<ConversationParticipant>();
    public DbSet<ConversationMessage> ConversationMessages => Set<ConversationMessage>();
    public DbSet<Album> Albums => Set<Album>();
    public DbSet<AlbumProgram> AlbumPrograms => Set<AlbumProgram>();

    public DbSet<Subject> Subjects => Set<Subject>();
    public DbSet<LessonPlan> LessonPlans => Set<LessonPlan>();
    public DbSet<AssessmentScale> AssessmentScales => Set<AssessmentScale>();
    public DbSet<AssessmentTemplate> AssessmentTemplates => Set<AssessmentTemplate>();
    public DbSet<Assessment> Assessments => Set<Assessment>();
    public DbSet<AssessmentSkill> AssessmentSkills => Set<AssessmentSkill>();
    public DbSet<AssessmentScore> AssessmentScores => Set<AssessmentScore>();

    public DbSet<Invoice> Invoices => Set<Invoice>();
    public DbSet<InvoicePayment> InvoicePayments => Set<InvoicePayment>();
    public DbSet<Expense> Expenses => Set<Expense>();
    public DbSet<Enquiry> Enquiries => Set<Enquiry>();
    public DbSet<CalendarEvent> CalendarEvents => Set<CalendarEvent>();
    public DbSet<CalendarEventProgram> CalendarEventPrograms => Set<CalendarEventProgram>();
    public DbSet<InventoryItem> InventoryItems => Set<InventoryItem>();
    public DbSet<TaskItem> Tasks => Set<TaskItem>();

    protected override void ConfigureConventions(ModelConfigurationBuilder builder)
    {
        builder.Properties<string>().HaveMaxLength(256);
        builder.Properties<decimal>().HavePrecision(18, 2);
        // All timestamps are written as UTC; mark them UTC on read so JSON carries the "Z" suffix.
        builder.Properties<DateTime>().HaveConversion<UtcDateTimeConverter>();
        builder.Properties<DateTime?>().HaveConversion<UtcNullableDateTimeConverter>();

        // Store enums as readable strings so the database is self-describing.
        foreach (var enumType in typeof(UserRole).Assembly.GetTypes().Where(t => t.IsEnum))
            builder.Properties(enumType).HaveConversion<string>().HaveMaxLength(32);
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(KridashalaDbContext).Assembly);

        // Master records are never removed by a cascade: deleting them is an explicit, validated workflow.
        // Only aggregate parts (tags, media, join rows, messages, skills ...) cascade from their owner.
        var masterTypes = new HashSet<Type>
        {
            typeof(School), typeof(SchoolProgram), typeof(Child), typeof(Staff), typeof(AppUser), typeof(Subject),
        };
        foreach (var fk in modelBuilder.Model.GetEntityTypes().SelectMany(e => e.GetForeignKeys()))
        {
            if (masterTypes.Contains(fk.PrincipalEntityType.ClrType) && !IsOwnedJoin(fk.DeclaringEntityType.ClrType, fk.PrincipalEntityType.ClrType))
                fk.DeleteBehavior = DeleteBehavior.Restrict;
        }

        foreach (var entityType in modelBuilder.Model.GetEntityTypes().Where(t => typeof(ITenantEntity).IsAssignableFrom(t.ClrType)))
        {
            modelBuilder.Entity(entityType.ClrType).HasIndex(nameof(ITenantEntity.SchoolId));
            modelBuilder.Entity(entityType.ClrType).HasQueryFilter(BuildTenantFilter(entityType.ClrType));
        }
    }

    /// <summary>Join rows that belong to a Staff profile are removed together with it.</summary>
    private static bool IsOwnedJoin(Type dependent, Type principal) =>
        principal == typeof(Staff) && dependent == typeof(StaffProgram);

    private LambdaExpression BuildTenantFilter(Type entityType)
    {
        // e => this.CurrentSchoolId == null || e.SchoolId == this.CurrentSchoolId
        var e = Expression.Parameter(entityType, "e");
        var current = Expression.Property(Expression.Constant(this), nameof(CurrentSchoolId));
        var schoolId = Expression.Convert(Expression.Property(e, nameof(ITenantEntity.SchoolId)), typeof(Guid?));
        var body = Expression.OrElse(
            Expression.Equal(current, Expression.Constant(null, typeof(Guid?))),
            Expression.Equal(schoolId, current));
        return Expression.Lambda(body, e);
    }

    public override int SaveChanges(bool acceptAllChangesOnSuccess)
    {
        ApplyAuditing();
        return base.SaveChanges(acceptAllChangesOnSuccess);
    }

    public override Task<int> SaveChangesAsync(bool acceptAllChangesOnSuccess, CancellationToken cancellationToken = default)
    {
        ApplyAuditing();
        return base.SaveChangesAsync(acceptAllChangesOnSuccess, cancellationToken);
    }

    private void ApplyAuditing()
    {
        var now = DateTime.UtcNow;
        foreach (var entry in ChangeTracker.Entries<BaseEntity>())
        {
            if (entry.State == EntityState.Added)
            {
                entry.Entity.CreatedAt = now;
                if (entry.Entity is ITenantEntity tenant && tenant.SchoolId == Guid.Empty)
                    tenant.SchoolId = CurrentSchoolId ?? throw new InvalidOperationException($"Cannot add {entry.Entity.GetType().Name} without a school context.");
            }
            else if (entry.State == EntityState.Modified)
            {
                entry.Entity.UpdatedAt = now;
            }
        }
    }
}
