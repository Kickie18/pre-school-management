using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Kridashala.Domain.Entities;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace Kridashala.Api.Infrastructure;

public sealed class JwtOptions
{
    public const string Section = "Jwt";
    public string Key { get; set; } = string.Empty;
    public string Issuer { get; set; } = "Kridashala.Api";
    public string Audience { get; set; } = "Kridashala.Client";
    public int AccessTokenMinutes { get; set; } = 480;
}

public sealed class TokenService(IOptions<JwtOptions> options)
{
    private readonly JwtOptions _options = options.Value;

    public (string Token, DateTime ExpiresAt) Create(AppUser user)
    {
        var expires = DateTime.UtcNow.AddMinutes(_options.AccessTokenMinutes);
        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new(ClaimTypes.Name, user.Name),
            new(ClaimTypes.Role, user.Role.ToString()),
            new(KridashalaClaims.SchoolId, user.SchoolId.ToString()),
            new(KridashalaClaims.Mobile, user.Mobile),
        };
        if (user.StaffId is { } staffId) claims.Add(new Claim(KridashalaClaims.StaffId, staffId.ToString()));

        var credentials = new SigningCredentials(new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_options.Key)), SecurityAlgorithms.HmacSha256);
        var token = new JwtSecurityToken(_options.Issuer, _options.Audience, claims, expires: expires, signingCredentials: credentials);
        return (new JwtSecurityTokenHandler().WriteToken(token), expires);
    }
}
