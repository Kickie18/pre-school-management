using System.ComponentModel.DataAnnotations;
using Kridashala.Domain.Enums;

namespace Kridashala.Api.Contracts;

public record SchoolProfileDto(
    Guid Id, string Name, string RegisteredName, string Phone, string Email, string Address, string Website,
    string Locality, string City, string State, string Pincode, string Country, string? LogoUrl);

public record UpdateSchoolProfileRequest(
    [Required, StringLength(200)] string Name, [StringLength(200)] string? RegisteredName,
    [RegularExpression(@"^\d{10}$", ErrorMessage = Patterns.MobileMessage)] string? Phone,
    [EmailAddress] string? Email, [StringLength(500)] string? Address, [StringLength(256)] string? Website,
    string? Locality, string? City, string? State, [StringLength(12)] string? Pincode, string? Country, string? LogoUrl);

public record ProgramDto(Guid Id, string Name, int ActiveChildren, int StaffCount);

public record SaveProgramRequest([Required, StringLength(100)] string Name);

public record ChildDto(
    Guid Id, string RegId, string Name, Gender Gender, DateOnly? DateOfBirth, string BloodGroup,
    Guid? ProgramId, string ProgramName, string ParentName, ParentRelation ParentRelation, string ParentPhone, bool ParentLoggedIn,
    ChildStatus Status, DateOnly? DeactivatedOn, DateOnly? GraduatedOn, string? GraduatedFrom, DateOnly? ArchivedOn);

public record SaveChildRequest(
    [Required, StringLength(150)] string Name,
    Gender Gender,
    DateOnly? DateOfBirth,
    Guid? ProgramId,
    [StringLength(5)] string? BloodGroup,
    [Required, StringLength(150)] string ParentName,
    ParentRelation ParentRelation,
    [Required, RegularExpression(Patterns.Mobile, ErrorMessage = Patterns.MobileMessage)] string ParentPhone);

public record MoveChildRequest(Guid? ProgramId);

public record ChangeChildStatusRequest(ChildStatus Status);

public record IdsRequest([Required, MinLength(1)] List<Guid> Ids);

public record StaffDto(
    Guid Id, string Name, string Phone, string Email, string Designation, IReadOnlyList<Guid> ProgramIds,
    IReadOnlyList<string> ProgramNames, bool LoggedIn, DateTime? LastActiveAt);

public record SaveStaffRequest(
    [Required, StringLength(150)] string Name,
    [Required, RegularExpression(Patterns.Mobile, ErrorMessage = Patterns.MobileMessage)] string Phone,
    [EmailAddress] string? Email,
    [Required, StringLength(100)] string Designation,
    List<Guid>? ProgramIds);

public record DriverDto(Guid Id, string Name, string Phone, string License, bool CallParents, IReadOnlyList<string> Routes, bool LoggedIn, DateTime? LastActiveAt);

public record SaveDriverRequest(
    [Required, StringLength(150)] string Name,
    [Required, RegularExpression(Patterns.Mobile, ErrorMessage = Patterns.MobileMessage)] string Phone,
    [StringLength(50)] string? License,
    List<string>? Routes);

public record CallParentsRequest(bool Allowed);

public record InviteRowDto(Guid Id, string Name, string Sub, string Phone, string Extra, bool LoggedIn, DateTime? LastActiveAt, DateTime? LastInvitedAt);

public record InviteSummaryDto(int Total, int LoggedIn, int NotLoggedIn, IReadOnlyList<InviteRowDto> Rows);

public record BulkInviteRequest(bool Reinvite);

public record InviteResultDto(int Sent, string Message);
