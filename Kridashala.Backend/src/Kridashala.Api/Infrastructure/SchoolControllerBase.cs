using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Kridashala.Api.Infrastructure;

public static class Policies
{
    public const string SchoolStaff = nameof(SchoolStaff);
    public const string SchoolAdmin = nameof(SchoolAdmin);
    public const string Parent = nameof(Parent);
}

/// <summary>Base for every back-office endpoint: JSON API, routed under /api, restricted to school admins and staff.</summary>
[ApiController]
[Authorize(Policy = Policies.SchoolStaff)]
[Produces("application/json")]
public abstract class SchoolControllerBase : ControllerBase
{
    protected static DateOnly Today => DateOnly.FromDateTime(DateTime.Now);
}
