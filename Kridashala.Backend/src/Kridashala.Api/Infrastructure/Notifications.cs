namespace Kridashala.Api.Infrastructure;

/// <summary>Delivery channel for OTPs and invites. Replace with an SMS/WhatsApp gateway in production.</summary>
public interface INotificationSender
{
    Task SendSmsAsync(string mobile, string message, CancellationToken ct = default);
}

public sealed class LoggingNotificationSender(ILogger<LoggingNotificationSender> logger) : INotificationSender
{
    public Task SendSmsAsync(string mobile, string message, CancellationToken ct = default)
    {
        logger.LogInformation("SMS to {Mobile}: {Message}", mobile, message);
        return Task.CompletedTask;
    }
}

public sealed class OtpOptions
{
    public const string Section = "Otp";
    public int Length { get; set; } = 4;
    public int ExpiryMinutes { get; set; } = 5;
    public int MaxAttempts { get; set; } = 5;
    /// <summary>When set (development only) every OTP equals this value, matching the demo OTP "1234".</summary>
    public string? FixedCode { get; set; }
    /// <summary>Return the generated code in the API response (development only).</summary>
    public bool ExposeCode { get; set; }
}
