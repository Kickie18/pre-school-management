using Kridashala.Domain.Common;
using Kridashala.Domain.Enums;

namespace Kridashala.Domain.Entities;

/// <summary>A class / group such as "Playgroup" or "Nursery Sec A". Named SchoolProgram to avoid clashing with Program.cs.</summary>
public class SchoolProgram : TenantEntity
{
    public string Name { get; set; } = string.Empty;

    public ICollection<Child> Children { get; set; } = new List<Child>();
    public ICollection<StaffProgram> StaffPrograms { get; set; } = new List<StaffProgram>();
}

public class Child : TenantEntity
{
    public string RegId { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public Gender Gender { get; set; }
    public DateOnly? DateOfBirth { get; set; }
    public string BloodGroup { get; set; } = "--";

    public Guid? ProgramId { get; set; }
    public SchoolProgram? Program { get; set; }

    public string ParentName { get; set; } = string.Empty;
    public ParentRelation ParentRelation { get; set; }
    public string ParentPhone { get; set; } = string.Empty;
    public bool ParentLoggedIn { get; set; }

    public ChildStatus Status { get; set; } = ChildStatus.Active;
    public DateOnly? DeactivatedOn { get; set; }
    public DateOnly? GraduatedOn { get; set; }
    public string? GraduatedFrom { get; set; }
    public DateOnly? ArchivedOn { get; set; }
}

public class Staff : TenantEntity
{
    public string Name { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Designation { get; set; } = string.Empty;
    public bool LoggedIn { get; set; }
    public DateTime? LastActiveAt { get; set; }

    public ICollection<StaffProgram> StaffPrograms { get; set; } = new List<StaffProgram>();
}

public class StaffProgram
{
    public Guid StaffId { get; set; }
    public Staff Staff { get; set; } = null!;
    public Guid ProgramId { get; set; }
    public SchoolProgram Program { get; set; } = null!;
}

public class Driver : TenantEntity
{
    public string Name { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string License { get; set; } = string.Empty;
    public bool CallParents { get; set; }
    public bool LoggedIn { get; set; }
    public DateTime? LastActiveAt { get; set; }

    public ICollection<DriverRoute> Routes { get; set; } = new List<DriverRoute>();
}

public class DriverRoute
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid DriverId { get; set; }
    public Driver Driver { get; set; } = null!;
    public string Name { get; set; } = string.Empty;
}

public class ChildAttendance : TenantEntity
{
    public Guid ChildId { get; set; }
    public Child Child { get; set; } = null!;
    public DateOnly Date { get; set; }
    public AttendanceStatus Status { get; set; }
    public TimeOnly Time { get; set; }
    public string MarkedBy { get; set; } = string.Empty;
}

public class StaffAttendance : TenantEntity
{
    public Guid StaffId { get; set; }
    public Staff Staff { get; set; } = null!;
    public DateOnly Date { get; set; }
    public AttendanceStatus Status { get; set; }
    public TimeOnly Time { get; set; }
    public string MarkedBy { get; set; } = string.Empty;
}
