using System.Security.Cryptography;
using System.Text;
using Kridashala.Api.Contracts;
using Kridashala.Api.Infrastructure;
using Kridashala.Domain.Entities;
using Kridashala.Domain.Enums;
using Kridashala.Infrastructure.Persistence;
using Kridashala.Infrastructure.Persistence.Seed;
using Kridashala.Infrastructure.Security;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace Kridashala.Api.Services;

/// <summary>
/// Login workflow. Accounts are looked up across schools (the tenant filter is bypassed explicitly).
/// Parents, staff and drivers who were added by a school but never registered are provisioned on their first OTP login,
/// which is what flips "Parents on app" / "Logged in" on the invite screens.
/// </summary>
public sealed class AuthService(
    KridashalaDbContext db,
    IPasswordService passwords,
    TokenService tokens,
    INotificationSender notifications,
    IOptions<OtpOptions> otpOptions)
{
    private readonly OtpOptions _otp = otpOptions.Value;

    public async Task<AuthResponse> RegisterAsync(RegisterRequest request, CancellationToken ct)
    {
        var school = new School { Name = request.SchoolName.Trim(), RegisteredName = request.SchoolName.Trim(), Phone = request.Mobile };
        var staff = new Staff { SchoolId = school.Id, Name = request.Name.Trim(), Phone = request.Mobile, Designation = "Administrator", LoggedIn = true, LastActiveAt = DateTime.UtcNow };
        var user = new AppUser { SchoolId = school.Id, Name = staff.Name, Mobile = request.Mobile, Role = UserRole.SchoolAdmin, StaffId = staff.Id, LastLoginAt = DateTime.UtcNow };
        user.PasswordHash = passwords.Hash(user, request.Password);

        db.Schools.Add(school);
        db.Staff.Add(staff);
        db.Users.Add(user);
        SchoolDefaults.Apply(db, school.Id);
        await db.SaveChangesAsync(ct);

        user.School = school;
        return await BuildResponseAsync(user, ct);
    }

    public async Task<OtpResponse> RequestOtpAsync(string mobile, CancellationToken ct)
    {
        var code = _otp.FixedCode ?? RandomNumberGenerator.GetInt32(0, (int)Math.Pow(10, _otp.Length)).ToString().PadLeft(_otp.Length, '0');

        await db.OtpChallenges.Where(o => o.Mobile == mobile && o.ConsumedAt == null)
            .ExecuteUpdateAsync(s => s.SetProperty(o => o.ConsumedAt, DateTime.UtcNow), ct);
        db.OtpChallenges.Add(new OtpChallenge { Mobile = mobile, CodeHash = HashOtp(mobile, code), ExpiresAt = DateTime.UtcNow.AddMinutes(_otp.ExpiryMinutes) });
        await db.SaveChangesAsync(ct);

        await notifications.SendSmsAsync(mobile, $"Your Kridaverse login OTP is {code}", ct);
        return new OtpResponse(true, _otp.ExpiryMinutes * 60, _otp.ExposeCode ? code : null);
    }

    public async Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken ct)
    {
        var viaOtp = !string.IsNullOrWhiteSpace(request.Otp);
        if (!viaOtp && string.IsNullOrEmpty(request.Password))
            throw ApiException.BadRequest("Enter a password or an OTP");

        var roles = RolesFor(request.Portal);
        List<AppUser> accounts;
        if (viaOtp)
        {
            await VerifyOtpAsync(request.Mobile, request.Otp!.Trim(), ct);
            await ProvisionAccountsAsync(request.Mobile, request.Portal, ct);
            accounts = await AccountsAsync(request.Mobile, roles, ct);
        }
        else
        {
            accounts = (await AccountsAsync(request.Mobile, roles, ct)).Where(u => passwords.Verify(u, request.Password!)).ToList();
        }

        if (accounts.Count == 0)
            throw ApiException.Unauthorized(viaOtp ? "No account is linked to this mobile number" : "Invalid mobile number or password");

        var user = request.SchoolId is { } sid
            ? accounts.FirstOrDefault(a => a.SchoolId == sid) ?? throw ApiException.Unauthorized("You do not have access to this school")
            : accounts.OrderByDescending(a => a.LastLoginAt).First();

        await MarkLoggedInAsync(user, ct);
        return await BuildResponseAsync(user, ct);
    }

    public async Task<AuthResponse> SwitchSchoolAsync(Guid userId, Guid schoolId, CancellationToken ct)
    {
        var current = await db.Users.IgnoreQueryFilters().FirstAsync(u => u.Id == userId, ct);
        var roles = RolesFor(PortalOf(current.Role));
        var target = (await AccountsAsync(current.Mobile, roles, ct)).FirstOrDefault(u => u.SchoolId == schoolId)
            ?? throw ApiException.NotFound("School account");
        await MarkLoggedInAsync(target, ct);
        return await BuildResponseAsync(target, ct);
    }

    public async Task<SessionUserDto> MeAsync(Guid userId, CancellationToken ct)
    {
        var user = await db.Users.IgnoreQueryFilters().Include(u => u.School).FirstOrDefaultAsync(u => u.Id == userId, ct)
            ?? throw ApiException.Unauthorized("Session expired");
        return ToSession(user);
    }

    public async Task ChangePasswordAsync(Guid userId, ChangePasswordRequest request, CancellationToken ct)
    {
        var user = await db.Users.IgnoreQueryFilters().FirstAsync(u => u.Id == userId, ct);
        if (user.PasswordHash is not null && !passwords.Verify(user, request.CurrentPassword ?? string.Empty))
            throw ApiException.BadRequest("Current password is incorrect");
        user.PasswordHash = passwords.Hash(user, request.NewPassword);
        await db.SaveChangesAsync(ct);
    }

    private async Task VerifyOtpAsync(string mobile, string code, CancellationToken ct)
    {
        var challenge = await db.OtpChallenges
            .Where(o => o.Mobile == mobile && o.ConsumedAt == null && o.ExpiresAt > DateTime.UtcNow)
            .OrderByDescending(o => o.CreatedAt).FirstOrDefaultAsync(ct)
            ?? throw ApiException.Unauthorized("OTP expired. Please request a new one.");

        challenge.Attempts++;
        if (challenge.Attempts > _otp.MaxAttempts || !CryptographicOperations.FixedTimeEquals(
                Encoding.UTF8.GetBytes(challenge.CodeHash), Encoding.UTF8.GetBytes(HashOtp(mobile, code))))
        {
            if (challenge.Attempts >= _otp.MaxAttempts) challenge.ConsumedAt = DateTime.UtcNow;
            await db.SaveChangesAsync(ct);
            throw ApiException.Unauthorized("Invalid OTP");
        }
        challenge.ConsumedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
    }

    /// <summary>Creates login accounts for people the school already registered with this mobile number.</summary>
    private async Task ProvisionAccountsAsync(string mobile, LoginPortal portal, CancellationToken ct)
    {
        var existing = await db.Users.IgnoreQueryFilters().Where(u => u.Mobile == mobile)
            .Select(u => new { u.SchoolId, u.Role }).ToListAsync(ct);
        bool Has(Guid school, UserRole role) => existing.Any(e => e.SchoolId == school && e.Role == role);

        if (portal == LoginPortal.Family)
        {
            var children = await db.Children.IgnoreQueryFilters()
                .Where(c => c.ParentPhone == mobile && c.Status == ChildStatus.Active)
                .Select(c => new { c.SchoolId, Name = c.ParentName }).ToListAsync(ct);
            var parents = children.DistinctBy(c => c.SchoolId);
            foreach (var p in parents.Where(p => !Has(p.SchoolId, UserRole.Parent)))
                db.Users.Add(new AppUser { SchoolId = p.SchoolId, Name = p.Name, Mobile = mobile, Role = UserRole.Parent });
        }
        else
        {
            var staff = await db.Staff.IgnoreQueryFilters().Where(s => s.Phone == mobile).ToListAsync(ct);
            foreach (var s in staff.Where(s => !Has(s.SchoolId, UserRole.Staff) && !Has(s.SchoolId, UserRole.SchoolAdmin)))
                db.Users.Add(new AppUser { SchoolId = s.SchoolId, Name = s.Name, Mobile = mobile, Role = UserRole.Staff, StaffId = s.Id });

            var drivers = await db.Drivers.IgnoreQueryFilters().Where(d => d.Phone == mobile).ToListAsync(ct);
            foreach (var d in drivers.Where(d => !Has(d.SchoolId, UserRole.Driver)))
                db.Users.Add(new AppUser { SchoolId = d.SchoolId, Name = d.Name, Mobile = mobile, Role = UserRole.Driver, DriverId = d.Id });
        }
        await db.SaveChangesAsync(ct);
    }

    private async Task MarkLoggedInAsync(AppUser user, CancellationToken ct)
    {
        var now = DateTime.UtcNow;
        user.LastLoginAt = now;
        switch (user.Role)
        {
            case UserRole.Parent:
                await db.Children.IgnoreQueryFilters().Where(c => c.SchoolId == user.SchoolId && c.ParentPhone == user.Mobile)
                    .ExecuteUpdateAsync(s => s.SetProperty(c => c.ParentLoggedIn, true), ct);
                break;
            case UserRole.Driver when user.DriverId is { } driverId:
                await db.Drivers.IgnoreQueryFilters().Where(d => d.Id == driverId)
                    .ExecuteUpdateAsync(s => s.SetProperty(d => d.LoggedIn, true).SetProperty(d => d.LastActiveAt, now), ct);
                break;
            default:
                if (user.StaffId is { } staffId)
                    await db.Staff.IgnoreQueryFilters().Where(st => st.Id == staffId)
                        .ExecuteUpdateAsync(s => s.SetProperty(st => st.LoggedIn, true).SetProperty(st => st.LastActiveAt, now), ct);
                break;
        }
        await db.SaveChangesAsync(ct);
    }

    private Task<List<AppUser>> AccountsAsync(string mobile, UserRole[] roles, CancellationToken ct) =>
        db.Users.IgnoreQueryFilters().Include(u => u.School)
            .Where(u => u.Mobile == mobile && u.IsActive && roles.Contains(u.Role)).ToListAsync(ct);

    private async Task<AuthResponse> BuildResponseAsync(AppUser user, CancellationToken ct)
    {
        var (token, expires) = tokens.Create(user);
        var schools = (await AccountsAsync(user.Mobile, RolesFor(PortalOf(user.Role)), ct))
            .Select(a => new SchoolOptionDto(a.SchoolId, a.School.Name, a.Role)).OrderBy(s => s.Name).ToList();
        return new AuthResponse(token, expires, ToSession(user), schools);
    }

    private static SessionUserDto ToSession(AppUser u) =>
        new(u.Id, u.Name, u.Mobile, u.Role, PortalOf(u.Role), u.SchoolId, u.School.Name, u.StaffId);

    private static LoginPortal PortalOf(UserRole role) => role == UserRole.Parent ? LoginPortal.Family : LoginPortal.School;

    private static UserRole[] RolesFor(LoginPortal portal) => portal == LoginPortal.Family
        ? [UserRole.Parent]
        : [UserRole.SchoolAdmin, UserRole.Staff, UserRole.Driver];

    private static string HashOtp(string mobile, string code) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes($"{mobile}:{code}")));
}
