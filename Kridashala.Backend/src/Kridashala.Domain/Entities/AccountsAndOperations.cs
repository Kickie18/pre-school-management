using Kridashala.Domain.Common;
using Kridashala.Domain.Enums;

namespace Kridashala.Domain.Entities;

public class Invoice : TenantEntity
{
    public string Number { get; set; } = string.Empty;
    public Guid ChildId { get; set; }
    public Child Child { get; set; } = null!;
    public Guid ProgramId { get; set; }
    public SchoolProgram Program { get; set; } = null!;
    public string Title { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public decimal Paid { get; set; }
    public InvoiceStatus Status { get; set; }
    public DateOnly DueDate { get; set; }
    public string AcademicYear { get; set; } = string.Empty;

    public ICollection<InvoicePayment> Payments { get; set; } = new List<InvoicePayment>();
}

public class InvoicePayment
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid InvoiceId { get; set; }
    public Invoice Invoice { get; set; } = null!;
    public decimal Amount { get; set; }
    public DateTime PaidAt { get; set; }
    public string Method { get; set; } = string.Empty;
    public string? Reference { get; set; }
}

public class Expense : TenantEntity
{
    public DateOnly Date { get; set; }
    public string Name { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public string Payee { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string Account { get; set; } = string.Empty;
    public string Method { get; set; } = string.Empty;
    public ExpenseStatus Status { get; set; }
}

public class Enquiry : TenantEntity
{
    public string ParentName { get; set; } = string.Empty;
    public string ChildName { get; set; } = string.Empty;
    public string Relation { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public Guid? AssignedToStaffId { get; set; }
    public Staff? AssignedToStaff { get; set; }
    public Guid? ProgramInterestId { get; set; }
    public SchoolProgram? ProgramInterest { get; set; }
    public DateOnly? FollowupOn { get; set; }
    public EnquiryStatus Status { get; set; } = EnquiryStatus.Open;
    public string Notes { get; set; } = string.Empty;
    public Guid? EnrolledChildId { get; set; }
    public Child? EnrolledChild { get; set; }

    public ICollection<EnquiryLabel> Labels { get; set; } = new List<EnquiryLabel>();
}

public class EnquiryLabel
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid EnquiryId { get; set; }
    public Enquiry Enquiry { get; set; } = null!;
    public string Value { get; set; } = string.Empty;
}

public class CalendarEvent : TenantEntity
{
    public string Title { get; set; } = string.Empty;
    public DateOnly Date { get; set; }
    public string Description { get; set; } = string.Empty;
    public string Color { get; set; } = "#8b5cf6";

    public ICollection<CalendarEventProgram> Programs { get; set; } = new List<CalendarEventProgram>();
}

public class CalendarEventProgram
{
    public Guid EventId { get; set; }
    public CalendarEvent Event { get; set; } = null!;
    public Guid ProgramId { get; set; }
    public SchoolProgram Program { get; set; } = null!;
}

public class InventoryItem : TenantEntity
{
    public string Name { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public decimal CostPrice { get; set; }
    public decimal SellingPrice { get; set; }
}

public class TaskItem : TenantEntity
{
    public string Title { get; set; } = string.Empty;
    public DateOnly? DueDate { get; set; }
    public bool Done { get; set; }
    public Guid? AssigneeStaffId { get; set; }
    public Staff? AssigneeStaff { get; set; }
}
