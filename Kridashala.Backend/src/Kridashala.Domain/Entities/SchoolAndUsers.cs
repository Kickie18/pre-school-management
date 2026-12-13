using Kridashala.Domain.Common;
using Kridashala.Domain.Enums;

namespace Kridashala.Domain.Entities;

/// <summary>Tenant root. Every other business record belongs to exactly one school.</summary>
public class School : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public string RegisteredName { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public string Website { get; set; } = string.Empty;
    public string Locality { get; set; } = string.Empty;
    public string City { get; set; } = string.Empty;
    public string State { get; set; } = string.Empty;
    public string Pincode { get; set; } = string.Empty;
    public string Country { get; set; } = string.Empty;
    public string? LogoUrl { get; set; }
}

/// <summary>A login account. One mobile number can hold accounts in several schools (school switcher).</summary>
public class AppUser : TenantEntity
{
    public string Name { get; set; } = string.Empty;
    public string Mobile { get; set; } = string.Empty;
    public string? PasswordHash { get; set; }
    public UserRole Role { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime? LastLoginAt { get; set; }

    public Guid? StaffId { get; set; }
    public Staff? Staff { get; set; }
    public Guid? DriverId { get; set; }
    public Driver? Driver { get; set; }
}

/// <summary>One-time password challenge used for "Login with OTP".</summary>
public class OtpChallenge : BaseEntity
{
    public string Mobile { get; set; } = string.Empty;
    public string CodeHash { get; set; } = string.Empty;
    public DateTime ExpiresAt { get; set; }
    public int Attempts { get; set; }
    public DateTime? ConsumedAt { get; set; }
}

public class Invite : TenantEntity
{
    public InviteTarget Target { get; set; }
    public Guid TargetId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public bool IsReinvite { get; set; }
    public DateTime SentAt { get; set; }
    public string SentBy { get; set; } = string.Empty;
}
