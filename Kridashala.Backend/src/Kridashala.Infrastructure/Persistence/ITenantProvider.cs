namespace Kridashala.Infrastructure.Persistence;

/// <summary>Supplies the school (tenant) of the current request. Null for anonymous/design-time contexts.</summary>
public interface ITenantProvider
{
    Guid? SchoolId { get; }
}
