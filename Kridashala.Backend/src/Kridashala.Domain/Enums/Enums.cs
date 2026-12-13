namespace Kridashala.Domain.Enums;

public enum UserRole { SchoolAdmin, Staff, Driver, Parent }

/// <summary>Login tab on the sign-in screen: "Schools" or "Families".</summary>
public enum LoginPortal { School, Family }

public enum Gender { Male, Female }

public enum ParentRelation { Father, Mother, Guardian }

public enum ChildStatus { Active, Deactivated, Graduated, Archived }

public enum AttendanceStatus { In, Out, Absent, Leave }

public enum AttendanceKind { Child, Staff }

public enum ActivityType { Attendance, Diary, Photos, Videos, PlayAndLearn, Observation, Star, Food, Sleep, Potty, Health }

public enum ConversationKind { Direct, Group, Broadcast }

public enum InvoiceStatus { Paid, Due, Overdue, Partly, Clearance, Pending, Refund }

public enum ExpenseStatus { Paid, Due, Overdue, Pending, Processing, Clearance }

public enum EnquiryStatus { Open, Followup, Enrolled, Closed }

public enum LessonPlanStatus { Draft, Published }

public enum InviteTarget { Parent, Staff, Driver }
