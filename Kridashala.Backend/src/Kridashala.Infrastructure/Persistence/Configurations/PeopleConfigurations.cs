using Kridashala.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Kridashala.Infrastructure.Persistence.Configurations;

internal sealed class SchoolConfiguration : IEntityTypeConfiguration<School>
{
    public void Configure(EntityTypeBuilder<School> b)
    {
        b.ToTable("Schools");
        b.Property(x => x.Name).HasMaxLength(200).IsRequired();
        b.Property(x => x.RegisteredName).HasMaxLength(200);
        b.Property(x => x.Phone).HasMaxLength(20);
        b.Property(x => x.Address).HasMaxLength(500);
        b.Property(x => x.Pincode).HasMaxLength(12);
        b.Property(x => x.LogoUrl).HasColumnType("nvarchar(max)");
    }
}

internal sealed class AppUserConfiguration : IEntityTypeConfiguration<AppUser>
{
    public void Configure(EntityTypeBuilder<AppUser> b)
    {
        b.ToTable("Users");
        b.Property(x => x.Name).HasMaxLength(150).IsRequired();
        b.Property(x => x.Mobile).HasMaxLength(15).IsRequired();
        b.Property(x => x.PasswordHash).HasMaxLength(512);
        b.HasIndex(x => x.Mobile);
        b.HasIndex(x => new { x.SchoolId, x.Mobile, x.Role }).IsUnique();
        b.HasOne(x => x.School).WithMany().HasForeignKey(x => x.SchoolId);
        b.HasOne(x => x.Staff).WithMany().HasForeignKey(x => x.StaffId);
        b.HasOne(x => x.Driver).WithMany().HasForeignKey(x => x.DriverId).OnDelete(DeleteBehavior.SetNull);
    }
}

internal sealed class OtpChallengeConfiguration : IEntityTypeConfiguration<OtpChallenge>
{
    public void Configure(EntityTypeBuilder<OtpChallenge> b)
    {
        b.ToTable("OtpChallenges");
        b.Property(x => x.Mobile).HasMaxLength(15).IsRequired();
        b.Property(x => x.CodeHash).HasMaxLength(128).IsRequired();
        b.HasIndex(x => new { x.Mobile, x.ExpiresAt });
    }
}

internal sealed class InviteConfiguration : IEntityTypeConfiguration<Invite>
{
    public void Configure(EntityTypeBuilder<Invite> b)
    {
        b.ToTable("Invites");
        b.Property(x => x.Phone).HasMaxLength(15);
        b.HasIndex(x => new { x.Target, x.TargetId });
        b.HasOne(x => x.School).WithMany().HasForeignKey(x => x.SchoolId);
    }
}

internal sealed class ProgramConfiguration : IEntityTypeConfiguration<SchoolProgram>
{
    public void Configure(EntityTypeBuilder<SchoolProgram> b)
    {
        b.ToTable("Programs");
        b.Property(x => x.Name).HasMaxLength(100).IsRequired();
        b.HasIndex(x => new { x.SchoolId, x.Name }).IsUnique();
        b.HasOne(x => x.School).WithMany().HasForeignKey(x => x.SchoolId);
    }
}

internal sealed class ChildConfiguration : IEntityTypeConfiguration<Child>
{
    public void Configure(EntityTypeBuilder<Child> b)
    {
        b.ToTable("Children");
        b.Property(x => x.RegId).HasMaxLength(20).IsRequired();
        b.Property(x => x.Name).HasMaxLength(150).IsRequired();
        b.Property(x => x.BloodGroup).HasMaxLength(5);
        b.Property(x => x.ParentName).HasMaxLength(150).IsRequired();
        b.Property(x => x.ParentPhone).HasMaxLength(15).IsRequired();
        b.Property(x => x.GraduatedFrom).HasMaxLength(100);
        b.HasIndex(x => new { x.SchoolId, x.RegId }).IsUnique();
        b.HasIndex(x => new { x.SchoolId, x.Status, x.ProgramId });
        b.HasIndex(x => x.ParentPhone);
        b.HasOne(x => x.School).WithMany().HasForeignKey(x => x.SchoolId);
        b.HasOne(x => x.Program).WithMany(p => p.Children).HasForeignKey(x => x.ProgramId);
    }
}

internal sealed class StaffConfiguration : IEntityTypeConfiguration<Staff>
{
    public void Configure(EntityTypeBuilder<Staff> b)
    {
        b.ToTable("Staff");
        b.Property(x => x.Name).HasMaxLength(150).IsRequired();
        b.Property(x => x.Phone).HasMaxLength(15).IsRequired();
        b.Property(x => x.Email).HasMaxLength(200);
        b.Property(x => x.Designation).HasMaxLength(100);
        b.HasIndex(x => new { x.SchoolId, x.Phone });
        b.HasOne(x => x.School).WithMany().HasForeignKey(x => x.SchoolId);
    }
}

internal sealed class StaffProgramConfiguration : IEntityTypeConfiguration<StaffProgram>
{
    public void Configure(EntityTypeBuilder<StaffProgram> b)
    {
        b.ToTable("StaffPrograms");
        b.HasKey(x => new { x.StaffId, x.ProgramId });
        b.HasOne(x => x.Staff).WithMany(s => s.StaffPrograms).HasForeignKey(x => x.StaffId);
        b.HasOne(x => x.Program).WithMany(p => p.StaffPrograms).HasForeignKey(x => x.ProgramId);
    }
}

internal sealed class DriverConfiguration : IEntityTypeConfiguration<Driver>
{
    public void Configure(EntityTypeBuilder<Driver> b)
    {
        b.ToTable("Drivers");
        b.Property(x => x.Name).HasMaxLength(150).IsRequired();
        b.Property(x => x.Phone).HasMaxLength(15).IsRequired();
        b.Property(x => x.License).HasMaxLength(50);
        b.HasOne(x => x.School).WithMany().HasForeignKey(x => x.SchoolId);
        b.HasMany(x => x.Routes).WithOne(r => r.Driver).HasForeignKey(r => r.DriverId).OnDelete(DeleteBehavior.Cascade);
    }
}

internal sealed class DriverRouteConfiguration : IEntityTypeConfiguration<DriverRoute>
{
    public void Configure(EntityTypeBuilder<DriverRoute> b)
    {
        b.ToTable("DriverRoutes");
        b.Property(x => x.Name).HasMaxLength(150).IsRequired();
    }
}

internal sealed class ChildAttendanceConfiguration : IEntityTypeConfiguration<ChildAttendance>
{
    public void Configure(EntityTypeBuilder<ChildAttendance> b)
    {
        b.ToTable("ChildAttendance");
        b.HasIndex(x => new { x.ChildId, x.Date }).IsUnique();
        b.HasIndex(x => new { x.SchoolId, x.Date });
        b.HasOne(x => x.School).WithMany().HasForeignKey(x => x.SchoolId);
        b.HasOne(x => x.Child).WithMany().HasForeignKey(x => x.ChildId);
    }
}

internal sealed class StaffAttendanceConfiguration : IEntityTypeConfiguration<StaffAttendance>
{
    public void Configure(EntityTypeBuilder<StaffAttendance> b)
    {
        b.ToTable("StaffAttendance");
        b.HasIndex(x => new { x.StaffId, x.Date }).IsUnique();
        b.HasIndex(x => new { x.SchoolId, x.Date });
        b.HasOne(x => x.School).WithMany().HasForeignKey(x => x.SchoolId);
        b.HasOne(x => x.Staff).WithMany().HasForeignKey(x => x.StaffId);
    }
}
