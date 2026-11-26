import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { Icon } from '../shared/icon';
import { Empty, Modal } from '../shared/ui';
import { DataService, todayIso, uid } from '../core/data.service';
import { ToastService } from '../core/toast.service';
import { Expense, ExpenseStatus, Invoice, InvoiceStatus } from '../core/models';
import { downloadCsv, inr } from '../core/csv';

const INV_COLS: { key: InvoiceStatus; label: string }[] = [
  { key: 'due', label: 'Due' }, { key: 'overdue', label: 'Overdue' }, { key: 'paid', label: 'Paid' }, { key: 'partly', label: 'Partly paid' },
  { key: 'clearance', label: 'Clearance' }, { key: 'pending', label: 'Pending' }, { key: 'refund', label: 'Refund' },
];
const BADGE: Record<string, string> = {
  paid: 'badge-green', due: 'badge-amber', overdue: 'badge-red', partly: 'badge-blue', clearance: 'badge-cyan', pending: 'badge', refund: 'badge-purple', processing: 'badge-blue',
};

/* ===================== Fee Invoices ===================== */
@Component({
  selector: 'app-fee-invoices',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, FormsModule, DatePipe, Modal],
  styles: `
    .top { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)) 200px; gap: 14px; }
    .fc { --tone: var(--primary); --tone-bg: var(--primary-50); position: relative; background: var(--surface); border-radius: var(--radius-lg); box-shadow: var(--shadow-sm); border: 1px solid var(--border-2); overflow: hidden; transition: box-shadow var(--dur) var(--ease-out); }
    .fc:hover { box-shadow: var(--shadow); }
    .fc::before { content: ''; position: absolute; left: 18px; top: 0; width: 28px; height: 3px; border-radius: 0 0 3px 3px; background: var(--tone); }
    .fc .h { padding: 16px 18px; }
    .fc .lbl { font-weight: 600; letter-spacing: .06em; font-size: 11px; color: var(--muted); }
    .fc .val { font-family: var(--font-mono); font-size: 26px; font-weight: 560; letter-spacing: -.03em; margin-top: 10px; font-variant-numeric: tabular-nums; }
    .fc .ico { position: absolute; top: 14px; right: 14px; width: 34px; height: 34px; border-radius: var(--radius-sm); display: grid; place-items: center; background: var(--tone-bg); color: var(--tone); }
    .fc .ico app-icon { width: 18px; height: 18px; }
    .fc .f { padding: 10px 18px; border-top: 1px solid var(--border-2); background: var(--surface-2); color: var(--text-2); font-size: 12.5px; font-weight: 500; display: flex; flex-direction: column; gap: 6px; }
    .fc .f span { display: flex; align-items: center; gap: 8px; } .fc .f app-icon { width: 14px; height: 14px; color: var(--muted-2); }
    .t { --tone: var(--primary); --tone-bg: var(--primary-50); }
    .p { --tone: var(--green); --tone-bg: var(--green-50); }
    .d { --tone: var(--amber); --tone-bg: var(--amber-50); }
    .o { --tone: var(--red); --tone-bg: var(--red-50); }
    .side { display: flex; flex-direction: column; gap: 10px; }
    .side .lbl { font-size: 11px; font-weight: 600; color: var(--muted); letter-spacing: .06em; }
    .export { flex: 1; min-height: 40px; border-radius: var(--radius); border: 1px solid var(--green-100); background: var(--green-50); color: var(--green); font-weight: 580; font-size: 14px; transition: border-color var(--dur-fast); display: flex; align-items: center; justify-content: center; gap: 8px; }
    .export:hover { border-color: var(--green); }
    tr.prog td { cursor: pointer; } tr.prog:hover td { background: var(--primary-50); }
    .num { text-align: right; font-variant-numeric: tabular-nums; }
    @media (max-width: 1100px) { .top { grid-template-columns: repeat(2, 1fr); } }
    @media (max-width: 600px) { .top { grid-template-columns: 1fr; } }
  `,
  template: `
    <div class="page">
      <div class="top">
        <div class="fc t"><div class="h"><div class="lbl">TOTAL</div><div class="val">{{ fmt(sum().total) }}</div><span class="ico"><app-icon name="file" /></span></div>
          <div class="f"><span><app-icon name="file" />{{ sum().count }} invoices generated</span><span><app-icon name="grad" />{{ sum().kids }} children billed</span></div></div>
        <div class="fc p"><div class="h"><div class="lbl">PAID</div><div class="val">{{ fmt(sum().paid) }}</div><span class="ico"><app-icon name="checkCircle" /></span></div>
          <div class="f"><span><app-icon name="file" />{{ sum().nPaid }}/{{ sum().count }} invoices</span><span><app-icon name="grad" />{{ sum().kPaid }}/{{ sum().kids }} children</span></div></div>
        <div class="fc d"><div class="h"><div class="lbl">DUE</div><div class="val">{{ fmt(sum().due) }}</div><span class="ico"><app-icon name="clock" /></span></div>
          <div class="f"><span><app-icon name="file" />{{ sum().nDue }}/{{ sum().count }} invoices</span><span><app-icon name="grad" />{{ sum().kDue }}/{{ sum().kids }} children</span></div></div>
        <div class="fc o"><div class="h"><div class="lbl">OVERDUE</div><div class="val">{{ fmt(sum().overdue) }}</div><span class="ico"><app-icon name="info" /></span></div>
          <div class="f"><span><app-icon name="file" />{{ sum().nOver }}/{{ sum().count }} invoices</span><span><app-icon name="grad" />{{ sum().kOver }}/{{ sum().kids }} children</span></div></div>
        <div class="side">
          <span class="lbl">ACADEMIC YEAR</span>
          <select class="select" [ngModel]="year()" (ngModelChange)="year.set($event)"><option>2026-27</option><option>2025-26</option></select>
          <button class="export" (click)="export()"><app-icon name="excel" />Export to Excel</button>
        </div>
      </div>

      <div class="row between wrap">
        <div>
          <p class="row muted"><app-icon name="info" style="width:16px;height:16px" />All amounts are in <b style="color:var(--text-2)">INR</b></p>
          <label class="check" style="margin-top:8px"><input type="checkbox" [ngModel]="includeInactive()" (ngModelChange)="includeInactive.set($event)" />Include deactivated/deleted programs in total</label>
        </div>
        <button class="btn btn-primary" (click)="openNew()"><app-icon name="plus" />Create Invoice</button>
      </div>

      <div class="table-wrap">
        <table class="table">
          <thead><tr><th>Program</th>@for (c of cols; track c.key) { <th class="num">{{ c.label }}</th> }<th class="num">Total</th></tr></thead>
          <tbody>
            @for (r of rows(); track r.id) {
              <tr class="prog" (click)="open.set(open() === r.id ? null : r.id)">
                <td><b>{{ r.name }}</b><div class="muted small">{{ r.withInv }} / {{ r.kids }} students with invoices</div></td>
                @for (c of cols; track c.key) { <td class="num">{{ r.by[c.key] ? fmt(r.by[c.key]) : '—' }}</td> }
                <td class="num"><b>{{ r.total ? fmt(r.total) : '—' }}</b></td>
              </tr>
              @if (open() === r.id) {
                <tr><td [attr.colspan]="cols.length + 2" style="background:var(--surface-2);padding:0">
                  <table class="table">
                    <thead><tr><th>Invoice</th><th>Child</th><th>Title</th><th>Due date</th><th class="num">Amount</th><th>Status</th><th></th></tr></thead>
                    <tbody>
                      @for (i of invoicesOf(r.id); track i.id) {
                        <tr><td>{{ i.number }}</td><td>{{ data.childName(i.childId) }}</td><td>{{ i.title }}</td><td>{{ i.dueDate | date: 'd MMM y' }}</td>
                          <td class="num">₹{{ fmt(i.amount) }}</td><td><span class="badge" [class]="badge[i.status]">{{ statusLabel(i.status) }}</span></td>
                          <td>@if (i.status !== 'paid') { <button class="btn btn-sm btn-success-soft" (click)="markPaid(i.id)">Mark paid</button> }</td></tr>
                      } @empty { <tr><td colspan="7" class="muted">No invoices for this program.</td></tr> }
                    </tbody>
                  </table>
                </td></tr>
              }
            }
          </tbody>
        </table>
      </div>
    </div>
    @if (formOpen()) {
      <app-modal title="Create Invoice" (closed)="formOpen.set(false)">
        <div class="field"><label>Child <span class="req">*</span></label>
          <select class="select" [(ngModel)]="form.childId"><option value="">Select child</option>
            @for (c of data.activeChildren(); track c.id) { <option [value]="c.id">{{ c.name }} ({{ data.programName(c.programId) }})</option> }</select></div>
        <div class="form-grid">
          <div class="field"><label>Title</label><input class="input" [(ngModel)]="form.title" /></div>
          <div class="field"><label>Amount (₹) <span class="req">*</span></label><input class="input" type="number" min="1" [(ngModel)]="form.amount" /></div>
          <div class="field"><label>Due date</label><input class="input" type="date" [(ngModel)]="form.dueDate" /></div>
        </div>
        <ng-container footer><button class="btn btn-outline" (click)="formOpen.set(false)">Cancel</button><button class="btn btn-primary" (click)="create()">Create</button></ng-container>
      </app-modal>
    }
  `,
})
export class FeeInvoices {
  protected readonly data = inject(DataService);
  private readonly toast = inject(ToastService);
  protected readonly cols = INV_COLS;
  protected readonly badge = BADGE;
  protected readonly year = signal('2026-27');
  protected readonly includeInactive = signal(false);
  protected readonly open = signal<string | null>(null);
  protected readonly formOpen = signal(false);
  protected form = { childId: '', title: 'Term Fees', amount: 0, dueDate: todayIso() };

  private readonly inYear = computed(() => this.data.invoices().filter((i) => i.year === this.year()));
  private readonly counted = computed(() => {
    const ids = new Set(this.data.activeChildren().map((c) => c.id));
    return this.inYear().filter((i) => this.includeInactive() || ids.has(i.childId));
  });

  protected readonly sum = computed(() => {
    const l = this.counted();
    const kidsWith = (pred: (i: Invoice) => boolean) => new Set(l.filter(pred).map((i) => i.childId)).size;
    const open = (s: InvoiceStatus) => l.filter((i) => i.status === s).reduce((a, i) => a + i.amount - i.paid, 0);
    return {
      total: l.reduce((a, i) => a + i.amount, 0), paid: l.reduce((a, i) => a + i.paid, 0), due: open('due') + open('partly') + open('pending'), overdue: open('overdue'),
      count: l.length, kids: kidsWith(() => true),
      nPaid: l.filter((i) => i.status === 'paid').length, kPaid: kidsWith((i) => i.status === 'paid'),
      nDue: l.filter((i) => ['due', 'partly', 'pending'].includes(i.status)).length, kDue: kidsWith((i) => ['due', 'partly', 'pending'].includes(i.status)),
      nOver: l.filter((i) => i.status === 'overdue').length, kOver: kidsWith((i) => i.status === 'overdue'),
    };
  });

  protected readonly rows = computed(() => this.data.programs().map((p) => {
    const inv = this.counted().filter((i) => i.programId === p.id);
    const by: Record<string, number> = {};
    for (const i of inv) by[i.status] = (by[i.status] ?? 0) + i.amount;
    return { id: p.id, name: p.name, kids: this.data.childrenIn(p.id).length, withInv: new Set(inv.map((i) => i.childId)).size, by, total: inv.reduce((a, i) => a + i.amount, 0) };
  }));

  fmt = inr;
  statusLabel(s: string) { return INV_COLS.find((c) => c.key === s)?.label ?? s; }
  invoicesOf(pid: string) { return this.counted().filter((i) => i.programId === pid); }
  markPaid(id: string) {
    this.data.invoices.update((l) => l.map((i) => (i.id === id ? { ...i, status: 'paid', paid: i.amount } : i)));
    this.toast.show('Invoice marked as paid');
  }
  openNew() { this.form = { childId: '', title: 'Term Fees', amount: 0, dueDate: todayIso() }; this.formOpen.set(true); }
  create() {
    const c = this.data.children().find((x) => x.id === this.form.childId);
    if (!c || !c.programId || !(this.form.amount > 0)) { this.toast.error('Select a child (in a program) and enter an amount'); return; }
    const n = this.data.invoices().length + 1;
    this.data.invoices.update((l) => [...l, { id: uid('inv'), number: `INV-${String(n).padStart(4, '0')}`, childId: c.id, programId: c.programId!, title: this.form.title,
      amount: +this.form.amount, paid: 0, status: this.form.dueDate < todayIso() ? 'overdue' : 'due', dueDate: this.form.dueDate, year: this.year() }]);
    this.formOpen.set(false); this.toast.show('Invoice created');
  }
  export() {
    downloadCsv(`fee-invoices-${this.year()}.csv`, [
      ['Invoice', 'Child', 'Program', 'Title', 'Due date', 'Amount', 'Paid', 'Status'],
      ...this.counted().map((i) => [i.number, this.data.childName(i.childId), this.data.programName(i.programId), i.title, i.dueDate, i.amount, i.paid, this.statusLabel(i.status)]),
    ]);
    this.toast.show('Exported to Excel (CSV)');
  }
}

/* ===================== Expenses ===================== */
@Component({
  selector: 'app-expenses',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, FormsModule, DatePipe, Modal, Empty],
  styles: `.num { text-align: right; } .filters { display: flex; gap: 12px; flex-wrap: wrap; align-items: flex-end; } .filters .field { min-width: 150px; }
    .group-h td { background: var(--surface-3); font-weight: 620; color: var(--text); }`,
  template: `
    <div class="page">
      <div class="page-head"><h1 class="page-title">Expenses</h1>
        <div class="row"><button class="btn btn-outline" (click)="export()"><app-icon name="download" />Actions</button>
          <button class="btn btn-primary" (click)="openNew()"><app-icon name="plus" />Add Expense</button></div></div>
      <div class="card">
        <div class="filters">
          <div class="field"><label>Group By</label><select class="select" [ngModel]="groupBy()" (ngModelChange)="groupBy.set($event)"><option>Default</option><option>Category</option><option>Payee</option><option>Method</option></select></div>
          <div class="field"><label>Date Range</label><select class="select" [ngModel]="range()" (ngModelChange)="range.set($event)"><option>All</option><option>Last 7 days</option><option>Last 30 days</option></select></div>
          <div class="field"><label>Academic Year</label><select class="select"><option>2026-27</option></select></div>
          <div class="seg">@for (s of statuses; track s) { <button [class.active]="status() === s" (click)="status.set(s)">{{ s }}</button> }</div>
        </div>
      </div>
      <div class="table-wrap">
        <table class="table">
          <thead><tr><th>Date</th><th>Expense</th><th class="num">Amount</th><th>Payee</th><th>Category</th><th>Account</th><th>Method</th><th>Status</th><th></th></tr></thead>
          <tbody>
            @for (g of grouped(); track g.key) {
              @if (g.key) { <tr class="group-h"><td colspan="9">{{ g.key }} · INR {{ fmt(g.total) }}</td></tr> }
              @for (e of g.items; track e.id) {
                <tr><td>{{ e.date | date: 'd MMM y' }}</td><td><b>{{ e.name }}</b></td><td class="num">INR {{ fmt(e.amount) }}</td><td>{{ e.payee }}</td><td>{{ e.category }}</td>
                  <td>{{ e.account }}</td><td>{{ e.method }}</td><td><span class="badge" [class]="badge[e.status]">{{ e.status }}</span></td>
                  <td><div class="row" style="gap:2px">
                    @if (e.status !== 'paid') { <button class="icon-btn" title="Mark paid" (click)="patch(e.id, 'paid')"><app-icon name="checkCircle" /></button> }
                    <button class="icon-btn" title="Delete" (click)="remove(e.id)"><app-icon name="trash" /></button></div></td></tr>
              }
            }
          </tbody>
        </table>
        @if (!filtered().length) { <app-empty icon="wallet" title="No expenses found" text="Try a different filter or add an expense." /> }
      </div>
    </div>
    @if (formOpen()) {
      <app-modal title="Add Expense" (closed)="formOpen.set(false)">
        <div class="form-grid">
          <div class="field full"><label>Expense <span class="req">*</span></label><input class="input" [(ngModel)]="form.name" /></div>
          <div class="field"><label>Amount (INR) <span class="req">*</span></label><input class="input" type="number" min="1" [(ngModel)]="form.amount" /></div>
          <div class="field"><label>Date</label><input class="input" type="date" [(ngModel)]="form.date" /></div>
          <div class="field"><label>Payee</label><input class="input" [(ngModel)]="form.payee" /></div>
          <div class="field"><label>Category</label><select class="select" [(ngModel)]="form.category">@for (c of ['Stationery','Food','Utilities','Maintenance','Salary','Other']; track c) { <option>{{ c }}</option> }</select></div>
          <div class="field"><label>Account</label><select class="select" [(ngModel)]="form.account"><option>Main Account</option><option>Petty Cash</option></select></div>
          <div class="field"><label>Method</label><select class="select" [(ngModel)]="form.method">@for (m of ['UPI','Cash','Bank Transfer','Card','Cheque']; track m) { <option>{{ m }}</option> }</select></div>
          <div class="field"><label>Status</label><select class="select" [(ngModel)]="form.status">@for (s of statuses.slice(1); track s) { <option [value]="s.toLowerCase()">{{ s }}</option> }</select></div>
        </div>
        <ng-container footer><button class="btn btn-outline" (click)="formOpen.set(false)">Cancel</button><button class="btn btn-primary" (click)="save()">Save</button></ng-container>
      </app-modal>
    }
  `,
})
export class Expenses {
  protected readonly data = inject(DataService);
  private readonly toast = inject(ToastService);
  protected readonly badge = BADGE;
  protected readonly statuses = ['All', 'Paid', 'Due', 'Overdue', 'Pending', 'Processing', 'Clearance'];
  protected readonly status = signal('All');
  protected readonly groupBy = signal('Default');
  protected readonly range = signal('All');
  protected readonly formOpen = signal(false);
  protected form = this.blank();
  fmt = inr;

  protected readonly filtered = computed(() => {
    const days = this.range() === 'Last 7 days' ? 7 : this.range() === 'Last 30 days' ? 30 : 0;
    const min = days ? new Date(Date.now() - days * 864e5).toLocaleDateString('en-CA') : '';
    return this.data.expenses().filter((e) => (this.status() === 'All' || e.status === this.status().toLowerCase()) && (!min || e.date >= min))
      .sort((a, b) => b.date.localeCompare(a.date));
  });
  protected readonly grouped = computed(() => {
    const key = ({ Category: 'category', Payee: 'payee', Method: 'method' } as Record<string, keyof Expense>)[this.groupBy()];
    if (!key) return [{ key: '', items: this.filtered(), total: 0 }];
    const m = new Map<string, Expense[]>();
    for (const e of this.filtered()) { const k = String(e[key]); m.set(k, [...(m.get(k) ?? []), e]); }
    return [...m.entries()].map(([k, items]) => ({ key: k, items, total: items.reduce((s, e) => s + e.amount, 0) }));
  });

  blank() { return { name: '', amount: 0, date: todayIso(), payee: '', category: 'Stationery', account: 'Main Account', method: 'UPI', status: 'paid' as ExpenseStatus }; }
  openNew() { this.form = this.blank(); this.formOpen.set(true); }
  save() {
    if (!this.form.name.trim() || !(this.form.amount > 0)) { this.toast.error('Expense name and amount are required'); return; }
    this.data.expenses.update((l) => [{ id: uid('ex'), ...this.form, amount: +this.form.amount }, ...l]);
    this.formOpen.set(false); this.toast.show('Expense added');
  }
  patch(id: string, status: ExpenseStatus) { this.data.expenses.update((l) => l.map((e) => (e.id === id ? { ...e, status } : e))); }
  remove(id: string) { if (confirm('Delete this expense?')) this.data.expenses.update((l) => l.filter((e) => e.id !== id)); }
  export() {
    downloadCsv('expenses.csv', [['Date', 'Expense', 'Amount', 'Payee', 'Category', 'Account', 'Method', 'Status'],
      ...this.filtered().map((e) => [e.date, e.name, e.amount, e.payee, e.category, e.account, e.method, e.status])]);
    this.toast.show('Expenses exported');
  }
}
