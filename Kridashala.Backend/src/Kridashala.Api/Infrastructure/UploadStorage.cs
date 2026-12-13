namespace Kridashala.Api.Infrastructure;

/// <summary>Where uploaded photos/videos are stored on disk; served under /uploads.</summary>
public sealed class UploadStorage
{
    public const string RequestPath = "/uploads";

    public UploadStorage(IConfiguration configuration, IWebHostEnvironment env)
    {
        var configured = configuration["Storage:UploadsPath"];
        RootPath = Path.GetFullPath(string.IsNullOrWhiteSpace(configured)
            ? Path.Combine(env.ContentRootPath, "wwwroot", "uploads")
            : Path.Combine(env.ContentRootPath, configured));
        Directory.CreateDirectory(RootPath);
    }

    public string RootPath { get; }
}
