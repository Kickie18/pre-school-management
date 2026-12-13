using Kridashala.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Kridashala.Infrastructure.Persistence.Configurations;

internal sealed class InvoiceConfiguration : IEntityTypeConfiguration<Invoice>
{
    public void Configure(EntityTypeBuilder<Invoice> b)
    {
        b.ToTable("Invoices", t => t.HasCheckConstraint("CK_Invoices_Amounts", "[Amount] >= 0 AND [Paid] >= 0"));
        b.Property(x => x.Number).HasMaxLength(20).IsRequired();
        b.Property(x => x.Title).HasMaxLength(200).IsRequired();
        b.Property(x => x.AcademicYear).HasMaxLength(9).IsRequired();
        b.HasIndex(x => new { x.SchoolId, x.Number }).IsUnique();
        b.HasIndex(x => new { x.SchoolId, x.AcademicYear, x.Status });
        b.HasOne(x => x.School).WithMany().HasForeignKey(x => x.SchoolId);
        b.HasOne(x => x.Child).WithMany().HasForeignKey(x => x.ChildId);
        b.HasOne(x => x.Program).WithMany().HasForeignKey(x => x.ProgramId);
        b.HasMany(x => x.Payments).WithOne(p => p.Invoice).HasForeignKey(p => p.InvoiceId).OnDelete(DeleteBehavior.Cascade);
    }
}

internal sealed class InvoicePaymentConfiguration : IEntityTypeConfiguration<InvoicePayment>
{
    public void Configure(EntityTypeBuilder<InvoicePayment> b)
    {
        b.ToTable("InvoicePayments", t => t.HasCheckConstraint("CK_InvoicePayments_Amount", "[Amount] > 0"));
        b.Property(x => x.Method).HasMaxLength(50);
        b.Property(x => x.Reference).HasMaxLength(100);
    }
}

internal sealed class ExpenseConfiguration : IEntityTypeConfiguration<Expense>
{
    public void Configure(EntityTypeBuilder<Expense> b)
    {
        b.ToTable("Expenses", t => t.HasCheckConstraint("CK_Expenses_Amount", "[Amount] >= 0"));
        b.Property(x => x.Name).HasMaxLength(200).IsRequired();
        b.Property(x => x.Payee).HasMaxLength(150);
        b.Property(x => x.Category).HasMaxLength(100);
        b.Property(x => x.Account).HasMaxLength(100);
        b.Property(x => x.Method).HasMaxLength(50);
        b.HasIndex(x => new { x.SchoolId, x.Date });
        b.HasOne(x => x.School).WithMany().HasForeignKey(x => x.SchoolId);
    }
}

internal sealed class EnquiryConfiguration : IEntityTypeConfiguration<Enquiry>
{
    public void Configure(EntityTypeBuilder<Enquiry> b)
    {
        b.ToTable("Enquiries");
        b.Property(x => x.ParentName).HasMaxLength(150).IsRequired();
        b.Property(x => x.ChildName).HasMaxLength(150).IsRequired();
        b.Property(x => x.Relation).HasMaxLength(30);
        b.Property(x => x.Phone).HasMaxLength(15).IsRequired();
        b.Property(x => x.Address).HasMaxLength(500);
        b.Property(x => x.Notes).HasMaxLength(2000);
        b.HasIndex(x => new { x.SchoolId, x.Status });
        b.HasOne(x => x.School).WithMany().HasForeignKey(x => x.SchoolId);
        b.HasOne(x => x.AssignedToStaff).WithMany().HasForeignKey(x => x.AssignedToStaffId);
        b.HasOne(x => x.ProgramInterest).WithMany().HasForeignKey(x => x.ProgramInterestId);
        b.HasOne(x => x.EnrolledChild).WithMany().HasForeignKey(x => x.EnrolledChildId);
        b.HasMany(x => x.Labels).WithOne(l => l.Enquiry).HasForeignKey(l => l.EnquiryId).OnDelete(DeleteBehavior.Cascade);
    }
}

internal sealed class EnquiryLabelConfiguration : IEntityTypeConfiguration<EnquiryLabel>
{
    public void Configure(EntityTypeBuilder<EnquiryLabel> b)
    {
        b.ToTable("EnquiryLabels");
        b.Property(x => x.Value).HasMaxLength(50).IsRequired();
    }
}

internal sealed class CalendarEventConfiguration : IEntityTypeConfiguration<CalendarEvent>
{
    public void Configure(EntityTypeBuilder<CalendarEvent> b)
    {
        b.ToTable("CalendarEvents");
        b.Property(x => x.Title).HasMaxLength(200).IsRequired();
        b.Property(x => x.Description).HasMaxLength(2000);
        b.Property(x => x.Color).HasMaxLength(9);
        b.HasIndex(x => new { x.SchoolId, x.Date });
        b.HasOne(x => x.School).WithMany().HasForeignKey(x => x.SchoolId);
    }
}

internal sealed class CalendarEventProgramConfiguration : IEntityTypeConfiguration<CalendarEventProgram>
{
    public void Configure(EntityTypeBuilder<CalendarEventProgram> b)
    {
        b.ToTable("CalendarEventPrograms");
        b.HasKey(x => new { x.EventId, x.ProgramId });
        b.HasOne(x => x.Event).WithMany(e => e.Programs).HasForeignKey(x => x.EventId).OnDelete(DeleteBehavior.Cascade);
        b.HasOne(x => x.Program).WithMany().HasForeignKey(x => x.ProgramId);
    }
}

internal sealed class InventoryItemConfiguration : IEntityTypeConfiguration<InventoryItem>
{
    public void Configure(EntityTypeBuilder<InventoryItem> b)
    {
        b.ToTable("InventoryItems", t => t.HasCheckConstraint("CK_InventoryItems_Quantity", "[Quantity] >= 0"));
        b.Property(x => x.Name).HasMaxLength(200).IsRequired();
        b.Property(x => x.Category).HasMaxLength(100);
        b.HasOne(x => x.School).WithMany().HasForeignKey(x => x.SchoolId);
    }
}

internal sealed class TaskItemConfiguration : IEntityTypeConfiguration<TaskItem>
{
    public void Configure(EntityTypeBuilder<TaskItem> b)
    {
        b.ToTable("Tasks");
        b.Property(x => x.Title).HasMaxLength(300).IsRequired();
        b.HasOne(x => x.School).WithMany().HasForeignKey(x => x.SchoolId);
        b.HasOne(x => x.AssigneeStaff).WithMany().HasForeignKey(x => x.AssigneeStaffId);
    }
}
