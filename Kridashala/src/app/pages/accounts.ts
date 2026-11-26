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
    .sumrow { --tone: var(--primary); --tone-bg: var(--primary-50); display: grid; grid-template-columns: 28px 1fr; gap: 2px 10px; padding: 10px 8px; border-radius: var(--radius-sm); }
    .sumrow + .sumrow { border-top: 1px solid var(--border-2); border-radius: 0; }
    .sumrow .ico { grid-row: span 3; width: 28px; height: 28px; border-radius: var(--radius-sm); display: grid; place-items: center; background: var(--tone-bg); color: var(--tone); }
    .sumrow .ico app-icon { width: 15px; height: 15px; }
    .sumrow .lbl { font-weight: 600; letter-spacing: .06em; font-size: 11px; color: var(--muted); display: flex; justify-content: space-between; gap: 8px; }
    .sumrow .val { font-family: var(--font-mono); font-size: 13px; font-weight: 560; color: var(--text); font-variant-numeric: tabular-nums; letter-spacing: 0; }
    .sumrow .f { grid-column: 2; display: flex; flex-direction: column; gap: 2px; color: var(--text-2); font-size: 12px; }
    .sumrow .f span { display: flex; align-items: center; gap: 6px; } .sumrow .f app-icon { width: 12px; height: 12px; color: var(--muted); }
    .t { --tone: var(--primary); --tone-bg: var(--primary-50); }
    .p { --tone: var(--green); --tone-bg: var(--green-50); }
    .d { --tone: var(--amber); --tone-bg: var(--amber-50); }
    .o { --tone: var(--red); --tone-bg: var(--red-50); }
    .export { min-height: 38px; border-radius: var(--radius); border: 1px solid var(--green-100); background: var(--green-50); color: var(--green); font-weight: 580; font-size: 14px; transition: border-color var(--dur-fast); display: flex; align-items: center; justify-content: center; gap: 8px; }
    .export:hover { border-color: var(--green); }
    .note { display: flex; align-items: center; gap: 6px; font-size: 13px; }
    .mi-top { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
    .mi-total { font-family: var(--font-mono); font-size: 13px; font-variant-numeric: tabular-nums; }
    .breakdown { display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 8px; }
    .bd { padding: 8px 10px; border: 1px solid var(--border-2); border-radius: var(--radius-sm); background: var(--surface-2); display: flex; flex-direction: column; gap: 2px; }
    .bd span { font-size: 12px; color: var(--muted); } .bd b { font-family: var(--font-mono); font-size: 13.5px; font-weight: 560; font-variant-numeric: tabular-nums; }
    .bd.tot { background: var(--primary-50); border-color: var(--primary-100); }
    .num { text-align: right; font-variant-numeric: tabular-nums; }
  `,
  template: `
    <div class="ws">
      <aside class="ws-rail">
        <div class="rail-panel">
          <div class="sumrow t"><span class="ico"><app-icon name="file" /></span>
            <div class="lbl">TOTAL <span class="val">{{ fmt(sum().total) }}</span></div>
            <div class="f"><span><app-icon name="file" />{{ sum().count }} invoices generated</span><span><app-icon name="grad" />{{ sum().kids }} children billed</span></div></div>
          <div class="sumrow p"><span class="ico"><app-icon name="checkCircle" /></span>
            <div class="lbl">PAID <span class="val">{{ fmt(sum().paid) }}</span></div>
            <div class="f"><span><app-icon name="file" />{{ sum().nPaid }}/{{ sum().count }} invoices</span><span><app-icon name="grad" />{{ sum().kPaid }}/{{ sum().kids }} children</span></div></div>
          <div class="sumrow d"><span class="ico"><app-icon name="clock" /></span>
            <div class="lbl">DUE <span class="val">{{ fmt(sum().due) }}</span></div>
            <div class="f"><span><app-icon name="file" />{{ sum().nDue }}/{{ sum().count }} invoices</span><span><app-icon name="grad" />{{ sum().kDue }}/{{ sum().kids }} children</span></div></div>
          <div class="sumrow o"><span class="ico"><app-icon name="info" /></span>
            <div class="lbl">OVERDUE <span class="val">{{ fmt(sum().overdue) }}</span></div>
            <div class="f"><span><app-icon name="file" />{{ sum().nOver }}/{{ sum().count }} invoices</span><span><app-icon name="grad" />{{ sum().kOver }}/{{ sum().kids }} children</span></div></div>
        </div>
        <div class="rail-panel">
          <div class="rail-fields">
            <label class="rail-title" for="fi-year" style="padding:0">ACADEMIC YEAR</label>
            <select id="fi-year" class="select" [ngModel]="year()" (ngModelChange)="year.set($event)"><option>2026-27</option><option>2025-26</option></select>
            <button class="export" (click)="export()"><app-icon name="excel" />Export to Excel</button>
            <p class="note muted"><app-icon name="info" style="width:16px;height:16px" />All amounts are in <b style="color:var(--text-2)">INR</b></p>
            <label class="check small"><input type="checkbox" [ngModel]="includeInactive()" (ngModelChange)="includeInactive.set($event)" />Include deactivated/deleted programs in total</label>
          </div>
        </div>
      </aside>

      <section class="ws-canvas">
        <div class="canvas-head">
          <div class="ch-title"><h2>Program</h2></div>
          <div class="toolbar-float"><button class="btn btn-primary" (click)="openNew()"><app-icon name="plus" />Create Invoice</button></div>
        </div>
        <div class="split">
          <div class="master">
            @for (r of rows(); track r.id) {
              <button class="master-item" [class.active]="sel()?.id === r.id" [attr.aria-pressed]="sel()?.id === r.id" (click)="open.set(r.id)">
                <span class="mi-top"><b>{{ r.name }}</b><span class="mi-total">{{ r.total ? fmt(r.total) : '—' }}</span></span>
                <span class="muted small">{{ r.withInv }} / {{ r.kids }} students with invoices</span>
              </button>
            }
          </div>
          @if (sel(); as r) {
            <div class="detail-pane">
              <div class="pane-head">
                <div><h3>{{ r.name }}</h3><div class="muted small">{{ r.withInv }} / {{ r.kids }} students with invoices</div></div>
              </div>
              <div class="pane-body">
                <div class="breakdown">
                  @for (c of cols; track c.key) { <div class="bd"><span>{{ c.label }}</span><b>{{ r.by[c.key] ? fmt(r.by[c.key]) : '—' }}</b></div> }
                  <div class="bd tot"><span>Total</span><b>{{ r.total ? fmt(r.total) : '—' }}</b></div>
                </div>
                <div class="table-wrap">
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
                </div>
              </div>
            </div>
          }
        </div>
      </section>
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
  protected readonly sel = computed(() => this.rows().find((r) => r.id === this.open()) ?? this.rows()[0] ?? null);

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
  styles: `.num { text-align: right; }
    .grp { display: flex; flex-direction: column; gap: 10px; }
    .grp-h { display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 620; color: var(--text); padding: 6px 2px; border-bottom: 1px solid var(--border-2); }
    .data-card { cursor: pointer; } .data-card:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
    .amt { font-family: var(--font-mono); font-size: 13.5px; font-weight: 560; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .rail-item .badge { margin-left: auto; }`,
  template: `
    <div class="ws" [class.with-inspector]="!!selected()">
      <aside class="ws-rail">
        <div class="rail-panel">
          <div class="rail-fields">
            <div class="field"><label>Group By</label><select class="select" [ngModel]="groupBy()" (ngModelChange)="groupBy.set($event)"><option>Default</option><option>Category</option><option>Payee</option><option>Method</option></select></div>
            <div class="field"><label>Date Range</label><select class="select" [ngModel]="range()" (ngModelChange)="range.set($event)"><option>All</option><option>Last 7 days</option><option>Last 30 days</option></select></div>
            <div class="field"><label>Academic Year</label><select class="select"><option>2026-27</option></select></div>
          </div>
        </div>
        <div class="rail-panel">
          <div class="rail-list" role="group" aria-label="Status">
            @for (s of statuses; track s) {
              <button class="rail-item" [class.active]="status() === s" [attr.aria-pressed]="status() === s" (click)="status.set(s)">{{ s }}<span class="count">{{ statusCounts()[s] }}</span></button>
            }
          </div>
        </div>
        @if (groupBy() !== 'Default') {
          <div class="rail-panel">
            <div class="rail-title">{{ groupBy() }}</div>
            <div class="rail-list">
              @for (g of grouped(); track g.key) { <div class="rail-item">{{ g.key }}<span class="count">INR {{ fmt(g.total) }}</span></div> }
            </div>
          </div>
        }
      </aside>

      <section class="ws-canvas">
        <div class="canvas-head">
          <div class="ch-title"><h2>Expenses</h2></div>
          <div class="toolbar-float"><button class="btn btn-outline" (click)="export()"><app-icon name="download" />Actions</button>
            <button class="btn btn-primary" (click)="openNew()"><app-icon name="plus" />Add Expense</button></div>
        </div>
        @for (g of grouped(); track g.key) {
          @if (g.items.length) {
            <div class="grp">
              @if (g.key) { <div class="grp-h">{{ g.key }} · INR {{ fmt(g.total) }}</div> }
              <div class="card-grid" style="--card-min: 250px">
                @for (e of g.items; track e.id) {
                  <div class="data-card" role="button" tabindex="0" [class.sel]="selectedId() === e.id" [attr.aria-pressed]="selectedId() === e.id"
                    (click)="select(e.id)" (keydown.enter)="select(e.id)" (keydown.space)="$event.preventDefault(); select(e.id)">
                    <div class="dc-head"><span class="dc-title">{{ e.name }}</span><span class="amt">INR {{ fmt(e.amount) }}</span></div>
                    <div class="dc-meta"><span>{{ e.date | date: 'd MMM y' }}</span><span>{{ e.payee }}</span><span>{{ e.category }}</span><span>{{ e.account }}</span><span>{{ e.method }}</span></div>
                    <div class="dc-foot"><span class="badge" [class]="badge[e.status]">{{ e.status }}</span>
                      <div class="row" style="gap:2px">
                        @if (e.status !== 'paid') { <button class="icon-btn" title="Mark paid" (click)="$event.stopPropagation(); patch(e.id, 'paid')"><app-icon name="checkCircle" /></button> }
                        <button class="icon-btn" title="Delete" (click)="$event.stopPropagation(); remove(e.id)"><app-icon name="trash" /></button></div></div>
                  </div>
                }
              </div>
            </div>
          }
        }
        @if (!filtered().length) { <app-empty icon="wallet" title="No expenses found" text="Try a different filter or add an expense." /> }
      </section>

      @if (selected(); as e) {
        <aside class="ws-inspector">
          <div class="inspector">
            <div class="pane-head"><h3>{{ e.name }}</h3><button class="icon-btn" aria-label="Close" (click)="selectedId.set(null)"><app-icon name="close" /></button></div>
            <div class="pane-body">
              <dl class="kv">
                <dt>Date</dt><dd>{{ e.date | date: 'd MMM y' }}</dd>
                <dt>Expense</dt><dd>{{ e.name }}</dd>
                <dt>Amount</dt><dd class="amt">INR {{ fmt(e.amount) }}</dd>
                <dt>Payee</dt><dd>{{ e.payee }}</dd>
                <dt>Category</dt><dd>{{ e.category }}</dd>
                <dt>Account</dt><dd>{{ e.account }}</dd>
                <dt>Method</dt><dd>{{ e.method }}</dd>
                <dt>Status</dt><dd><span class="badge" [class]="badge[e.status]">{{ e.status }}</span></dd>
              </dl>
              <div class="row" style="gap:6px">
                @if (e.status !== 'paid') { <button class="btn btn-sm btn-success-soft" title="Mark paid" (click)="patch(e.id, 'paid')"><app-icon name="checkCircle" />Mark paid</button> }
                <button class="btn btn-sm btn-danger-soft" title="Delete" (click)="remove(e.id)"><app-icon name="trash" />Delete</button>
              </div>
            </div>
          </div>
        </aside>
      }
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
  protected readonly selectedId = signal<string | null>(null);
  protected readonly selected = computed(() => this.filtered().find((e) => e.id === this.selectedId()) ?? null);
  protected readonly statusCounts = computed(() => {
    const days = this.range() === 'Last 7 days' ? 7 : this.range() === 'Last 30 days' ? 30 : 0;
    const min = days ? new Date(Date.now() - days * 864e5).toLocaleDateString('en-CA') : '';
    const l = this.data.expenses().filter((e) => !min || e.date >= min);
    return Object.fromEntries(this.statuses.map((s) => [s, s === 'All' ? l.length : l.filter((e) => e.status === s.toLowerCase()).length])) as Record<string, number>;
  });
  select(id: string) { this.selectedId.set(this.selectedId() === id ? null : id); }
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
