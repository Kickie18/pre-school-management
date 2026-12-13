namespace Kridashala.Api.Contracts;

public record ParentsOnAppDto(int LoggedIn, int Total, double Percent);

public record FeeSnapshotDto(decimal Paid, decimal Due, decimal Overdue, decimal Total);

public record DashboardDto(
    DateOnly Date,
    AttendanceSummaryDto ChildAttendance,
    AttendanceSummaryDto StaffAttendance,
    ParentsOnAppDto ParentsOnApp,
    FeeSnapshotDto Fees,
    EnquiryStatsDto Enquiries,
    IReadOnlyList<CalendarEventDto> UpcomingEvents,
    IReadOnlyList<ActivityLogDto> RecentActivity,
    int UnansweredParentNotes,
    int OpenTasks,
    int ActiveNotices);
