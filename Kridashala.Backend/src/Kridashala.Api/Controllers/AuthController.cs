using Kridashala.Api.Contracts;
using Kridashala.Api.Infrastructure;
using Kridashala.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Kridashala.Api.Controllers;

[ApiController]
[Route("api/auth")]
[Produces("application/json")]
public class AuthController(AuthService auth, ICurrentUser currentUser) : ControllerBase
{
    /// <summary>Registers a new school together with its administrator account.</summary>
    [HttpPost("register"), AllowAnonymous]
    public async Task<ActionResult<AuthResponse>> Register(RegisterRequest request, CancellationToken ct) =>
        await auth.RegisterAsync(request, ct);

    [HttpPost("otp"), AllowAnonymous]
    public async Task<ActionResult<OtpResponse>> RequestOtp(OtpRequest request, CancellationToken ct) =>
        await auth.RequestOtpAsync(request.Mobile, ct);

    /// <summary>Login with password or OTP for the "Schools" or "Families" portal.</summary>
    [HttpPost("login"), AllowAnonymous]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest request, CancellationToken ct) =>
        await auth.LoginAsync(request, ct);

    [HttpGet("me"), Authorize]
    public async Task<ActionResult<SessionUserDto>> Me(CancellationToken ct) =>
        await auth.MeAsync(currentUser.UserId, ct);

    /// <summary>"Your schools" switcher: re-issues a token for the same mobile in another school.</summary>
    [HttpPost("switch-school"), Authorize]
    public async Task<ActionResult<AuthResponse>> SwitchSchool(SwitchSchoolRequest request, CancellationToken ct) =>
        await auth.SwitchSchoolAsync(currentUser.UserId, request.SchoolId, ct);

    [HttpPost("change-password"), Authorize]
    public async Task<IActionResult> ChangePassword(ChangePasswordRequest request, CancellationToken ct)
    {
        await auth.ChangePasswordAsync(currentUser.UserId, request, ct);
        return NoContent();
    }
}
