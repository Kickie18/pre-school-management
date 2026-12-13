namespace Kridashala.Api.Infrastructure;

public static class CollectionSync
{
    /// <summary>Makes a many-to-many link collection match <paramref name="ids"/> without re-adding unchanged rows.</summary>
    public static void SyncLinks<TLink>(ICollection<TLink> links, IEnumerable<Guid> ids, Func<TLink, Guid> key, Func<Guid, TLink> create)
    {
        var wanted = ids.ToHashSet();
        foreach (var link in links.Where(l => !wanted.Contains(key(l))).ToList()) links.Remove(link);
        foreach (var id in wanted.Where(id => links.All(l => key(l) != id))) links.Add(create(id));
    }
}
