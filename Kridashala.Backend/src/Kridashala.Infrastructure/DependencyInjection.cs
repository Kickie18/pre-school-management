using Kridashala.Infrastructure.Persistence;
using Kridashala.Infrastructure.Persistence.Seed;
using Kridashala.Infrastructure.Security;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Kridashala.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("KridashalaDb")
            ?? throw new InvalidOperationException("Connection string 'KridashalaDb' is not configured.");

        services.AddDbContext<KridashalaDbContext>(options => options
            .UseSqlServer(connectionString, sql =>
            {
                sql.MigrationsAssembly(typeof(KridashalaDbContext).Assembly.FullName);
                sql.MigrationsHistoryTable("__EFMigrationsHistory");
            })
            // Join/detail rows are only ever reached through their tenant-filtered owner, so this warning is expected.
            .ConfigureWarnings(w => w.Ignore(CoreEventId.PossibleIncorrectRequiredNavigationWithQueryFilterInteractionWarning)));

        services.AddSingleton<IPasswordService, PasswordService>();
        services.AddScoped<DemoDataSeeder>();
        return services;
    }
}
