using System.Linq.Expressions;
using Kridashala.Api.Contracts;
using Kridashala.Api.Infrastructure;
using Kridashala.Domain.Entities;
using Kridashala.Domain.Enums;
using Kridashala.Infrastructure.Persistence;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Kridashala.Api.Controllers;

/// <summary>Program fee invoices: summary by program, create, record payments, mark paid.</summary>
[Route("api/invoices")]
public class InvoicesController(KridashalaDbContext db) : SchoolControllerBase
{
    internal static readonly Expression<Func<Invoice, InvoiceDto>> ToDto = i => new InvoiceDto(
        i.Id, i.Number, i.ChildId, i.Child.Name, i.ProgramId, i.Program.Name, i.Title, i.Amount, i.Paid, i.Amount - i.Paid, i.Status, i.DueDate, i.AcademicYear);

    [HttpGet]
    public async Task<IReadOnlyList<InvoiceDto>> List([FromQuery] string? year, [FromQuery] Guid? programId, [FromQuery] InvoiceStatus? status,
        [FromQuery] Guid? childId, CancellationToken ct)
    {
        await RefreshOverdueAsync(ct);
        var query = db.Invoices.AsQueryable();
        if (!string.IsNullOrWhiteSpace(year)) query = query.Where(i => i.AcademicYear == year);
        if (programId is not null) query = query.Where(i => i.ProgramId == programId);
        if (status is not null) query = query.Where(i => i.Status == status);
        if (childId is not null) query = query.Where(i => i.ChildId == childId);
        return await query.OrderBy(i => i.Number).Select(ToDto).ToListAsync(ct);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<InvoiceDto>> Get(Guid id, CancellationToken ct) =>
        await db.Invoices.Where(i => i.Id == id).Select(ToDto).FirstOrDefaultAsync(ct) ?? throw ApiException.NotFound("Invoice");

    /// <summary>Paid / Due / Overdue ... totals for the year, broken down per program.</summary>
    [HttpGet("summary")]
    public async Task<InvoiceSummaryDto> Summary([FromQuery] string year, CancellationToken ct)
    {
        await RefreshOverdueAsync(ct);
        var rows = await db.Invoices.Where(i => i.AcademicYear == year)
            .Select(i => new { i.ProgramId, i.ChildId, i.Status, i.Amount, i.Paid }).ToListAsync(ct);
        var programs = await db.Programs.OrderBy(p => p.Name)
            .Select(p => new { p.Id, p.Name, Children = p.Children.Count(c => c.Status == ChildStatus.Active) }).ToListAsync(ct);

        var perProgram = programs.Select(p =>
        {
            var inv = rows.Where(r => r.ProgramId == p.Id).ToList();
            return new ProgramInvoiceSummaryDto(p.Id, p.Name, p.Children, inv.Select(r => r.ChildId).Distinct().Count(),
                inv.GroupBy(r => r.Status).ToDictionary(g => g.Key, g => g.Sum(r => r.Amount)), inv.Sum(r => r.Amount));
        }).ToList();
        return new InvoiceSummaryDto(year, rows.GroupBy(r => r.Status).ToDictionary(g => g.Key, g => g.Sum(r => r.Amount)),
            rows.Sum(r => r.Amount), rows.Sum(r => r.Paid), perProgram);
    }

    [HttpPost]
    public async Task<ActionResult<InvoiceDto>> Create(CreateInvoiceRequest r, CancellationToken ct)
    {
        var child = await db.Children.FirstOrDefaultAsync(c => c.Id == r.ChildId, ct);
        if (child?.ProgramId is null) throw ApiException.BadRequest("Select a child (in a program) and enter an amount");

        var invoice = new Invoice
        {
            Number = await NextNumberAsync(ct), ChildId = child.Id, ProgramId = child.ProgramId.Value, Title = r.Title.Trim(),
            Amount = r.Amount, Paid = 0, DueDate = r.DueDate, AcademicYear = r.AcademicYear,
            Status = r.DueDate < Today ? InvoiceStatus.Overdue : InvoiceStatus.Due,
        };
        db.Invoices.Add(invoice);
        await db.SaveChangesAsync(ct);
        return CreatedAtAction(nameof(Get), new { id = invoice.Id }, (await Get(invoice.Id, ct)).Value);
    }

    /// <summary>Record a (partial) payment; status becomes Partly or Paid.</summary>
    [HttpPost("{id:guid}/payments")]
    public async Task<ActionResult<InvoiceDto>> RecordPayment(Guid id, RecordPaymentRequest r, CancellationToken ct)
    {
        var invoice = await db.Invoices.FindAsync([id], ct) ?? throw ApiException.NotFound("Invoice");
        var balance = invoice.Amount - invoice.Paid;
        if (balance <= 0) throw ApiException.Conflict("Invoice is already fully paid");
        if (r.Amount > balance) throw ApiException.BadRequest($"Payment exceeds the outstanding balance of {balance:0.00}");
        ApplyPayment(invoice, r.Amount, r.Method, r.Reference);
        await db.SaveChangesAsync(ct);
        return await Get(id, ct);
    }

    [HttpPost("{id:guid}/mark-paid")]
    public async Task<ActionResult<InvoiceDto>> MarkPaid(Guid id, CancellationToken ct)
    {
        var invoice = await db.Invoices.FindAsync([id], ct) ?? throw ApiException.NotFound("Invoice");
        var balance = invoice.Amount - invoice.Paid;
        if (balance > 0) ApplyPayment(invoice, balance, "Manual", null);
        invoice.Status = InvoiceStatus.Paid;
        await db.SaveChangesAsync(ct);
        return await Get(id, ct);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        var invoice = await db.Invoices.FindAsync([id], ct) ?? throw ApiException.NotFound("Invoice");
        if (invoice.Paid > 0) throw ApiException.Conflict("Invoices with payments cannot be deleted");
        db.Invoices.Remove(invoice);
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    private void ApplyPayment(Invoice invoice, decimal amount, string? method, string? reference)
    {
        db.InvoicePayments.Add(new InvoicePayment { InvoiceId = invoice.Id, Amount = amount, PaidAt = DateTime.UtcNow, Method = method ?? "Cash", Reference = reference });
        invoice.Paid += amount;
        invoice.Status = invoice.Paid >= invoice.Amount ? InvoiceStatus.Paid : InvoiceStatus.Partly;
    }

    /// <summary>Due invoices past their due date become overdue.</summary>
    private Task RefreshOverdueAsync(CancellationToken ct)
    {
        var today = Today;
        return db.Invoices.Where(i => i.Status == InvoiceStatus.Due && i.DueDate < today)
            .ExecuteUpdateAsync(s => s.SetProperty(i => i.Status, InvoiceStatus.Overdue), ct);
    }

    private async Task<string> NextNumberAsync(CancellationToken ct)
    {
        var numbers = await db.Invoices.Select(i => i.Number).ToListAsync(ct);
        var max = numbers.Select(n => int.TryParse(n.AsSpan(4), out var v) ? v : 0).DefaultIfEmpty(0).Max();
        return $"INV-{max + 1:0000}";
    }
}

[Route("api/expenses")]
public class ExpensesController(KridashalaDbContext db) : SchoolControllerBase
{
    private static readonly Expression<Func<Expense, ExpenseDto>> ToDto = e =>
        new ExpenseDto(e.Id, e.Date, e.Name, e.Amount, e.Payee, e.Category, e.Account, e.Method, e.Status);

    [HttpGet]
    public async Task<IReadOnlyList<ExpenseDto>> List([FromQuery] ExpenseStatus? status, [FromQuery] DateOnly? from, [FromQuery] DateOnly? to, [FromQuery] string? q, CancellationToken ct) =>
        await Filter(from, to, q).Where(e => status == null || e.Status == status).OrderByDescending(e => e.Date).Select(ToDto).ToListAsync(ct);

    [HttpGet("summary")]
    public async Task<ExpenseSummaryDto> Summary([FromQuery] DateOnly? from, [FromQuery] DateOnly? to, CancellationToken ct)
    {
        var rows = await Filter(from, to, null).Select(e => new { e.Status, e.Amount }).ToListAsync(ct);
        return new ExpenseSummaryDto(
            rows.GroupBy(r => r.Status).ToDictionary(g => g.Key, g => g.Count()),
            rows.GroupBy(r => r.Status).ToDictionary(g => g.Key, g => g.Sum(r => r.Amount)),
            rows.Sum(r => r.Amount));
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ExpenseDto>> Get(Guid id, CancellationToken ct) =>
        await db.Expenses.Where(e => e.Id == id).Select(ToDto).FirstOrDefaultAsync(ct) ?? throw ApiException.NotFound("Expense");

    [HttpPost]
    public async Task<ActionResult<ExpenseDto>> Create(SaveExpenseRequest r, CancellationToken ct)
    {
        var expense = new Expense();
        Apply(expense, r);
        db.Expenses.Add(expense);
        await db.SaveChangesAsync(ct);
        return CreatedAtAction(nameof(Get), new { id = expense.Id }, (await Get(expense.Id, ct)).Value);
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<ExpenseDto>> Update(Guid id, SaveExpenseRequest r, CancellationToken ct)
    {
        var expense = await db.Expenses.FindAsync([id], ct) ?? throw ApiException.NotFound("Expense");
        Apply(expense, r);
        await db.SaveChangesAsync(ct);
        return await Get(id, ct);
    }

    [HttpPut("{id:guid}/status")]
    public async Task<ActionResult<ExpenseDto>> SetStatus(Guid id, ExpenseStatusRequest r, CancellationToken ct)
    {
        var expense = await db.Expenses.FindAsync([id], ct) ?? throw ApiException.NotFound("Expense");
        expense.Status = r.Status;
        await db.SaveChangesAsync(ct);
        return await Get(id, ct);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        var expense = await db.Expenses.FindAsync([id], ct) ?? throw ApiException.NotFound("Expense");
        db.Expenses.Remove(expense);
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    private IQueryable<Expense> Filter(DateOnly? from, DateOnly? to, string? q)
    {
        var query = db.Expenses.AsQueryable();
        if (from is not null) query = query.Where(e => e.Date >= from);
        if (to is not null) query = query.Where(e => e.Date <= to);
        if (!string.IsNullOrWhiteSpace(q)) query = query.Where(e => e.Name.Contains(q) || e.Payee.Contains(q));
        return query;
    }

    private static void Apply(Expense e, SaveExpenseRequest r)
    {
        e.Date = r.Date;
        e.Name = r.Name.Trim();
        e.Amount = r.Amount;
        e.Payee = r.Payee?.Trim() ?? string.Empty;
        e.Category = r.Category?.Trim() ?? string.Empty;
        e.Account = r.Account?.Trim() ?? string.Empty;
        e.Method = r.Method?.Trim() ?? string.Empty;
        e.Status = r.Status;
    }
}
