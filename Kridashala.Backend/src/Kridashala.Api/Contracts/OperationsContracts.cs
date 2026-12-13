using System.ComponentModel.DataAnnotations;
using Kridashala.Domain.Enums;

namespace Kridashala.Api.Contracts;

public record InvoiceDto(Guid Id, string Number, Guid ChildId, string ChildName, Guid ProgramId, string ProgramName, string Title,
    decimal Amount, decimal Paid, decimal Balance, InvoiceStatus Status, DateOnly DueDate, string AcademicYear);

public record CreateInvoiceRequest(Guid ChildId, [Required, StringLength(200)] string Title, [Range(0.01, 10_000_000)] decimal Amount, DateOnly DueDate,
    [Required, RegularExpression(@"^\d{4}-\d{2}$", ErrorMessage = "Academic year must look like 2026-27")] string AcademicYear);

public record RecordPaymentRequest([Range(0.01, 10_000_000)] decimal Amount, [StringLength(50)] string? Method, [StringLength(100)] string? Reference);

public record ProgramInvoiceSummaryDto(Guid ProgramId, string ProgramName, int Children, int ChildrenWithInvoices, IReadOnlyDictionary<InvoiceStatus, decimal> ByStatus, decimal Total);

public record InvoiceSummaryDto(string AcademicYear, IReadOnlyDictionary<InvoiceStatus, decimal> ByStatus, decimal Total, decimal Collected, IReadOnlyList<ProgramInvoiceSummaryDto> Programs);

public record ExpenseDto(Guid Id, DateOnly Date, string Name, decimal Amount, string Payee, string Category, string Account, string Method, ExpenseStatus Status);

public record SaveExpenseRequest(DateOnly Date, [Required, StringLength(200)] string Name, [Range(0.01, 10_000_000)] decimal Amount,
    string? Payee, string? Category, string? Account, string? Method, ExpenseStatus Status);

public record ExpenseStatusRequest(ExpenseStatus Status);

public record ExpenseSummaryDto(IReadOnlyDictionary<ExpenseStatus, int> Counts, IReadOnlyDictionary<ExpenseStatus, decimal> Amounts, decimal Total);

public record EnquiryDto(Guid Id, string ParentName, string ChildName, string Relation, string Phone, string Address,
    Guid? AssignedToStaffId, string? AssignedTo, Guid? ProgramInterestId, string? ProgramInterest, DateOnly? FollowupOn,
    EnquiryStatus Status, IReadOnlyList<string> Labels, DateTime CreatedAt, string Notes, Guid? EnrolledChildId);

public record SaveEnquiryRequest(
    [Required, StringLength(150)] string ParentName,
    [Required, StringLength(150)] string ChildName,
    [StringLength(30)] string? Relation,
    [Required, RegularExpression(Patterns.Mobile, ErrorMessage = Patterns.MobileMessage)] string Phone,
    [StringLength(500)] string? Address,
    Guid? AssignedToStaffId,
    Guid? ProgramInterestId,
    DateOnly? FollowupOn,
    List<string>? Labels,
    [StringLength(2000)] string? Notes);

public record EnquiryStatusRequest(EnquiryStatus Status, DateOnly? FollowupOn);

/// <summary>Converts an enquiry into a child profile.</summary>
public record EnrollEnquiryRequest(Guid? ProgramId, Gender Gender, DateOnly? DateOfBirth, string? BloodGroup);

public record EnquiryStatsDto(int Total, IReadOnlyDictionary<EnquiryStatus, int> ByStatus, double ConversionPercent);

public record CalendarEventDto(Guid Id, string Title, DateOnly Date, IReadOnlyList<Guid> ProgramIds, string Description, string Color);

public record SaveCalendarEventRequest([Required, StringLength(200)] string Title, DateOnly Date, List<Guid>? ProgramIds, [StringLength(2000)] string? Description,
    [RegularExpression("^#[0-9a-fA-F]{6}$")] string? Color);

public record InventoryItemDto(Guid Id, string Name, string Category, int Quantity, decimal CostPrice, decimal SellingPrice);

public record SaveInventoryItemRequest([Required, StringLength(200)] string Name, [StringLength(100)] string? Category, [Range(0, int.MaxValue)] int Quantity,
    [Range(0, 10_000_000)] decimal CostPrice, [Range(0, 10_000_000)] decimal SellingPrice);

public record AdjustStockRequest(int Delta);

public record TaskDto(Guid Id, string Title, DateOnly? DueDate, bool Done, Guid? AssigneeStaffId, string? Assignee);

public record SaveTaskRequest([Required, StringLength(300)] string Title, DateOnly? DueDate, Guid? AssigneeStaffId);

public record TaskDoneRequest(bool Done);
