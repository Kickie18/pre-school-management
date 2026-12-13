using System.Security.Claims;
using Kridashala.Domain.Enums;
using Kridashala.Infrastructure.Persistence;

namespace Kridashala.Api.Infrastructure;

public static class KridashalaClaims
{
    public const string SchoolId = "school_id";
    public const string StaffId = "staff_id";
    public const string Mobile = "mobile";
}

public interface ICurrentUser
{
    bool IsAuthenticated { get; }
    Guid UserId { get; }
    Guid SchoolId { get; }
    Guid? StaffId { get; }
    string Name { get; }
    string Mobile { get; }
    UserRole Role { get; }
}

/// <summary>Reads the caller from the JWT and doubles as the EF tenant provider.</summary>
public sealed class CurrentUser(IHttpContextAccessor accessor) : ICurrentUser, ITenantProvider
{
    private ClaimsPrincipal? Principal => accessor.HttpContext?.User;

    public bool IsAuthenticated => Principal?.Identity?.IsAuthenticated == true;
    public Guid UserId => GuidClaim(ClaimTypes.NameIdentifier) ?? throw new UnauthorizedAccessException();
    public Guid SchoolId => GuidClaim(KridashalaClaims.SchoolId) ?? throw new UnauthorizedAccessException();
    public Guid? StaffId => GuidClaim(KridashalaClaims.StaffId);
    public string Name => Principal?.FindFirstValue(ClaimTypes.Name) ?? "System";
    public string Mobile => Principal?.FindFirstValue(KridashalaClaims.Mobile) ?? string.Empty;
    public UserRole Role => Enum.TryParse<UserRole>(Principal?.FindFirstValue(ClaimTypes.Role), out var r) ? r : UserRole.Parent;

    Guid? ITenantProvider.SchoolId => IsAuthenticated ? GuidClaim(KridashalaClaims.SchoolId) : null;

    private Guid? GuidClaim(string type) => Guid.TryParse(Principal?.FindFirstValue(type), out var id) ? id : null;
}
