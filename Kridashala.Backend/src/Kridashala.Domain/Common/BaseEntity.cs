using Kridashala.Domain.Entities;

namespace Kridashala.Domain.Common;

public abstract class BaseEntity
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
}

/// <summary>Marks an entity that belongs to a single school (tenant). Rows are filtered by the caller's school automatically.</summary>
public interface ITenantEntity
{
    Guid SchoolId { get; set; }
}

public abstract class TenantEntity : BaseEntity, ITenantEntity
{
    public Guid SchoolId { get; set; }
    public School School { get; set; } = null!;
}
