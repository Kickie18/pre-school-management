using System.ComponentModel.DataAnnotations;
using Kridashala.Domain.Enums;

namespace Kridashala.Api.Contracts;

public static class Patterns
{
    public const string Mobile = @"^\d{10}$";
    public const string MobileMessage = "Please enter a valid 10-digit mobile number";
}

public record RegisterRequest(
    [Required, StringLength(150)] string Name,
    [Required, StringLength(200)] string SchoolName,
    [Required, RegularExpression(Patterns.Mobile, ErrorMessage = Patterns.MobileMessage)] string Mobile,
    [Required, MinLength(4, ErrorMessage = "Password must be at least 4 characters")] string Password);

public record OtpRequest([Required, RegularExpression(Patterns.Mobile, ErrorMessage = Patterns.MobileMessage)] string Mobile);

public record OtpResponse(bool Sent, int ExpiresInSeconds, string? DevCode);

/// <summary>Either Password or Otp must be supplied. SchoolId picks the school when the mobile belongs to several.</summary>
public record LoginRequest(
    [Required, RegularExpression(Patterns.Mobile, ErrorMessage = Patterns.MobileMessage)] string Mobile,
    LoginPortal Portal,
    string? Password,
    string? Otp,
    Guid? SchoolId);

public record SwitchSchoolRequest(Guid SchoolId);

public record ChangePasswordRequest(string? CurrentPassword, [Required, MinLength(4)] string NewPassword);

public record SessionUserDto(Guid Id, string Name, string Mobile, UserRole Role, LoginPortal Portal, Guid SchoolId, string SchoolName, Guid? StaffId);

public record SchoolOptionDto(Guid Id, string Name, UserRole Role);

public record AuthResponse(string AccessToken, DateTime ExpiresAt, SessionUserDto User, IReadOnlyList<SchoolOptionDto> Schools);
