using System.ComponentModel.DataAnnotations;
using Kridashala.Domain.Enums;

namespace Kridashala.Api.Contracts;

public record AttendanceSummaryDto(int Total, int In, int Out, int Absent, int Leave, int NotMarked);

public record AttendancePersonDto(Guid Id, string Name, string Sub, Guid? ProgramId, AttendanceStatus? Status, TimeOnly? Time);

public record AttendanceDayDto(DateOnly Date, AttendanceSummaryDto Summary, IReadOnlyList<AttendancePersonDto> People);

/// <summary>Status null = unmark. Date defaults to today, time to now.</summary>
public record MarkAttendanceRequest(DateOnly? Date, [Required, MinLength(1)] List<Guid> Ids, AttendanceStatus? Status, TimeOnly? Time);

public record AttendanceHistoryDto(DateOnly Date, AttendanceStatus? Status, TimeOnly? Time);

public record AttendanceReportRowDto(Guid PersonId, string Name, string Sub, DateOnly Date, AttendanceStatus Status, TimeOnly Time, string MarkedBy);
