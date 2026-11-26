import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { Icon } from '../shared/icon';
import { Empty, Modal } from '../shared/ui';
import { DataService, todayIso, uid } from '../core/data.service';
import { ToastService } from '../core/toast.service';
import { CalEvent, Enquiry, EnquiryStatus, InventoryItem } from '../core/models';
import { downloadCsv, inr } from '../core/csv';

/* ===================== Enquiries ===================== */
@Component({
  selector: 'app-enquiries',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, FormsModule, DatePipe, Modal, Empty],
  styles: `
    .st-open { background: var(--blue-50); color: var(--blue); } .st-enrolled { background: var(--green-50); color: var(--green); }
    .st-closed { background: var(--surface-2); color: var(--muted); } .st-followup { background: var(--amber-50); color: var(--amber); }
    select.pill { height: 28px; width: auto; font-size: 12px; font-weight: 700; border-radius: 999px; border: 0; padding: 0 10px; }
    .dot { width: 8px; height: 8px; border-radius: 50%; flex: none; }
    .dot.st-open { background: var(--blue); } .dot.st-followup { background: var(--amber); } .dot.st-enrolled { background: var(--green); } .dot.st-closed { background: var(--muted); }
    .lane-head span:first-child { display: inline-flex; align-items: center; gap: 8px; text-transform: capitalize; }
    .dc-open { all: unset; display: flex; flex-direction: column; gap: 6px; cursor: pointer; border-radius: var(--radius-xs); }
    .dc-open:focus-visible { outline: 2px solid var(--primary); outline-offset: 3px; }
    .data-card { gap: 6px; }
    .lane .empty-lane { padding: 18px 8px; text-align: center; color: var(--muted); font-size: 12.5px; }
    .conv { font-family: var(--font-mono); }
    .head-search { min-width: 220px; }
  `,
  template: `
    <div class="ws with-inspector">
      <aside class="ws-rail">
        <div class="rail-panel">
          <div class="rail-fields">
            <div class="field"><label>FROM</label><input class="input" type="date" [ngModel]="from()" (ngModelChange)="from.set($event)" /></div>
            <div class="field"><label>TO</label><input class="input" type="date" [ngModel]="to()" (ngModelChange)="to.set($event)" /></div>
            <div class="field"><label>SORT BY</label><select class="select" [ngModel]="sort()" (ngModelChange)="sort.set($event)"><option>Newest First</option><option>Oldest First</option><option>Name</option></select></div>
            <div class="field"><label>STATUS</label><select class="select" [ngModel]="status()" (ngModelChange)="status.set($event)">
              <option value="all">All</option>@for (s of statuses; track s) { <option [value]="s">{{ s }}</option> }</select></div>
          </div>
        </div>
        <div class="rail-panel">
          <div class="rail-list">
            <button class="rail-item" [class.active]="status() === 'all'" (click)="status.set('all')">All <span class="count">{{ stats().total }}</span></button>
            @for (s of statuses; track s) {
              <button class="rail-item" [class.active]="status() === s" (click)="status.set(s)"><span class="dot" [class]="'dot st-' + s"></span>{{ s }} <span class="count">{{ statusCounts()[s] }}</span></button>
            }
          </div>
        </div>
        <div class="rail-panel">
          <dl class="kv" style="padding:6px 8px">
            <dt>Total Enquiries</dt><dd>{{ stats().total }}</dd>
            <dt>Enrolled</dt><dd>{{ stats().enrolled }}</dd>
            <dt>Conversion</dt><dd class="conv">{{ stats().conv }}%</dd>
            <dt>Open</dt><dd>{{ stats().open }}</dd>
          </dl>
        </div>
      </aside>

      <section class="ws-canvas">
        <div class="canvas-head">
          <div class="search head-search grow"><app-icon name="search" /><input class="input" placeholder="Search name or phone" [ngModel]="q()" (ngModelChange)="q.set($event)" /></div>
          <div class="toolbar-float">
            <button class="btn btn-outline btn-sm" (click)="copyForm()"><app-icon name="file" />Enquiry Form</button>
            <select class="select" style="width:110px;height:32px"><option>2026-27</option></select>
            <button class="btn btn-outline btn-sm" (click)="export()"><app-icon name="download" />Actions</button>
            <button class="btn btn-primary btn-sm" (click)="openNew()"><app-icon name="plus" />Add Enquiry</button>
          </div>
        </div>
        <div class="kanban">
          @for (lane of lanes(); track lane.status) {
            <div class="lane">
              <div class="lane-head"><span><span [class]="'dot st-' + lane.status"></span>{{ lane.status }}</span><span class="count">{{ lane.items.length }}</span></div>
              @for (e of lane.items; track e.id) {
                <div class="data-card" [class.sel]="selected()?.id === e.id">
                  <button class="dc-open" (click)="selectedId.set(e.id)" [attr.aria-pressed]="selected()?.id === e.id">
                    <span class="dc-title">{{ e.name }} <span class="muted small">– {{ e.childName }}'s {{ e.relation }}</span></span>
                    <span class="dc-meta"><span>+91 {{ e.phone }}</span><span>Interested in {{ e.programInterest }} · {{ e.createdAt | date: 'd MMM y' }}</span></span>
                    <span class="dc-meta"><span><app-icon name="clock" /> {{ e.followup ? (e.followup | date: 'd MMM y') : '—' }}</span>
                      @for (l of e.labels; track l) { <span class="badge badge-purple">{{ l }}</span> }</span>
                  </button>
                  <div class="dc-foot">
                    <select class="pill" [class]="'pill st-' + e.status" aria-label="Status" [ngModel]="e.status" (ngModelChange)="patch(e.id, { status: $event })">@for (s of statuses; track s) { <option [value]="s">{{ s }}</option> }</select>
                    <button class="icon-btn" (click)="remove(e.id)" title="Delete"><app-icon name="trash" /></button>
                  </div>
                </div>
              } @empty { <div class="empty-lane">—</div> }
            </div>
          }
        </div>
        @if (!list().length) { <app-empty icon="phone" title="No enquiries found" text="Adjust filters or add a new enquiry." /> }
      </section>

      <aside class="ws-inspector">
        @if (selected(); as e) {
          <div class="inspector">
            <div class="pane-head"><div><h3>{{ e.name }}</h3><div class="muted small">– {{ e.childName }}'s {{ e.relation }}</div></div>
              <button class="icon-btn" (click)="remove(e.id)" title="Delete"><app-icon name="trash" /></button></div>
            <div class="pane-body">
              <div class="muted small">Interested in {{ e.programInterest }} · {{ e.createdAt | date: 'd MMM y' }}</div>
              <dl class="kv">
                <dt>Name</dt><dd>{{ e.name }}</dd>
                <dt>Phone</dt><dd>+91 {{ e.phone }}</dd>
                <dt>Address</dt><dd>{{ e.address }}</dd>
                <dt>Assigned to</dt><dd>{{ e.assignedTo }}</dd>
                <dt>Followup date</dt><dd>{{ e.followup ? (e.followup | date: 'd MMM y') : '—' }}</dd>
                <dt>Labels</dt><dd>@for (l of e.labels; track l) { <span class="badge badge-purple">{{ l }}</span> } @empty { — }</dd>
                <dt>Status</dt><dd><select class="pill" [class]="'pill st-' + e.status" aria-label="Status" [ngModel]="e.status" (ngModelChange)="patch(e.id, { status: $event })">@for (s of statuses; track s) { <option [value]="s">{{ s }}</option> }</select></dd>
                <dt>Notes</dt><dd style="white-space:pre-wrap">{{ e.notes || '—' }}</dd>
              </dl>
            </div>
          </div>
        } @else {
          <div class="inspector"><app-empty icon="phone" title="No enquiries found" text="Adjust filters or add a new enquiry." /></div>
        }
      </aside>
    </div>
    @if (formOpen()) {
      <app-modal title="Add Enquiry" (closed)="formOpen.set(false)">
        <div class="form-grid">
          <div class="field"><label>Parent name <span class="req">*</span></label><input class="input" [(ngModel)]="form.name" /></div>
          <div class="field"><label>Relation</label><select class="select" [(ngModel)]="form.relation"><option>Mother</option><option>Father</option><option>Guardian</option></select></div>
          <div class="field"><label>Child name <span class="req">*</span></label><input class="input" [(ngModel)]="form.childName" /></div>
          <div class="field"><label>Phone <span class="req">*</span></label><input class="input" maxlength="10" [(ngModel)]="form.phone" /></div>
          <div class="field full"><label>Address</label><input class="input" [(ngModel)]="form.address" /></div>
          <div class="field"><label>Program of interest</label><select class="select" [(ngModel)]="form.programInterest">@for (p of data.programs(); track p.id) { <option>{{ p.name }}</option> }</select></div>
          <div class="field"><label>Assign to</label><select class="select" [(ngModel)]="form.assignedTo">@for (s of data.staff(); track s.id) { <option>{{ s.name }}</option> }</select></div>
          <div class="field"><label>Follow-up date</label><input class="input" type="date" [(ngModel)]="form.followup" /></div>
        </div>
        <ng-container footer><button class="btn btn-outline" (click)="formOpen.set(false)">Cancel</button><button class="btn btn-primary" (click)="save()">Save</button></ng-container>
      </app-modal>
    }
  `,
})
export class Enquiries {
  protected readonly data = inject(DataService);
  private readonly toast = inject(ToastService);
  protected readonly statuses: EnquiryStatus[] = ['open', 'followup', 'enrolled', 'closed'];
  protected readonly from = signal(''); protected readonly to = signal('');
  protected readonly sort = signal('Newest First'); protected readonly status = signal('all'); protected readonly q = signal('');
  protected readonly formOpen = signal(false);
  protected readonly selectedId = signal<string | null>(null);
  protected form = this.blank();

  protected readonly stats = computed(() => {
    const e = this.data.enquiries(); const en = e.filter((x) => x.status === 'enrolled').length;
    return { total: e.length, enrolled: en, open: e.filter((x) => x.status === 'open' || x.status === 'followup').length, conv: e.length ? Math.round((en / e.length) * 100) : 0 };
  });
  protected readonly list = computed(() => {
    const q = this.q().toLowerCase();
    const l = this.data.enquiries().filter((e) => (this.status() === 'all' || e.status === this.status())
      && (!this.from() || e.createdAt.slice(0, 10) >= this.from()) && (!this.to() || e.createdAt.slice(0, 10) <= this.to())
      && (e.name.toLowerCase().includes(q) || e.phone.includes(q) || e.childName.toLowerCase().includes(q)));
    const s = this.sort();
    return [...l].sort((a, b) => s === 'Name' ? a.name.localeCompare(b.name) : s === 'Oldest First' ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt));
  });
  protected readonly statusCounts = computed(() => {
    const c: Record<string, number> = {};
    for (const s of this.statuses) c[s] = 0;
    for (const e of this.data.enquiries()) c[e.status] = (c[e.status] ?? 0) + 1;
    return c;
  });
  protected readonly lanes = computed(() => this.statuses.map((s) => ({ status: s, items: this.list().filter((e) => e.status === s) })));
  protected readonly selected = computed(() => { const l = this.list(); return l.find((e) => e.id === this.selectedId()) ?? l[0] ?? null; });

  blank() { return { name: '', relation: 'Mother', childName: '', phone: '', address: '', programInterest: this.data.programs()[0]?.name ?? '', assignedTo: this.data.staff()[0]?.name ?? '', followup: '' }; }
  openNew() { this.form = this.blank(); this.formOpen.set(true); }
  save() {
    const f = this.form;
    if (!f.name.trim() || !f.childName.trim() || !/^\d{10}$/.test(f.phone)) { this.toast.error('Parent name, child name and a valid 10-digit phone are required'); return; }
    const e: Enquiry = { id: uid('q'), ...f, status: 'open', labels: [], createdAt: new Date().toISOString(), notes: '' };
    this.data.enquiries.update((l) => [e, ...l]);
    this.formOpen.set(false); this.toast.show('Enquiry added');
  }
  patch(id: string, p: Partial<Enquiry>) { this.data.enquiries.update((l) => l.map((e) => (e.id === id ? { ...e, ...p } : e))); this.toast.show('Status updated'); }
  remove(id: string) { if (confirm('Delete this enquiry?')) this.data.enquiries.update((l) => l.filter((e) => e.id !== id)); }
  copyForm() {
    const link = `${location.origin}/enquiry-form`;
    navigator.clipboard?.writeText(link).then(() => this.toast.show('Enquiry form link copied'), () => this.toast.info(link));
  }
  export() {
    downloadCsv('enquiries.csv', [['Name', 'Child', 'Relation', 'Phone', 'Address', 'Assigned to', 'Followup', 'Status', 'Created'],
      ...this.list().map((e) => [e.name, e.childName, e.relation, e.phone, e.address, e.assignedTo, e.followup, e.status, e.createdAt.slice(0, 10)])]);
    this.toast.show('Enquiries exported');
  }
}

/* ===================== Calendar ===================== */
@Component({
  selector: 'app-calendar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, FormsModule, DatePipe, Modal],
  styles: `
    .grid-card { background: var(--surface); border: 1px solid var(--border-2); border-radius: var(--radius-lg); box-shadow: var(--shadow-sm); overflow: hidden; }
    .cal { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); }
    .dow { background: var(--surface-2); font-size: 11px; font-weight: 600; letter-spacing: .06em; color: var(--muted); padding: 10px 4px; text-align: center; border-right: 1px solid var(--border-2); border-bottom: 1px solid var(--border-2); overflow: hidden; text-overflow: ellipsis; }
    .cell { min-height: 110px; padding: 8px; border-right: 1px solid var(--border-2); border-bottom: 1px solid var(--border-2); background: var(--surface); cursor: pointer; display: flex; flex-direction: column; gap: 4px; min-width: 0; }
    .cal > :nth-child(7n) { border-right: 0; }
    .cell:hover { background: var(--surface-2); }
    .cell.other { background: var(--surface-2); color: var(--muted); }
    .cell .d { font-weight: 700; font-size: 13px; width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; }
    .cell.today .d { background: var(--primary); color: var(--on-primary); }
    .ev { font-size: 12px; font-weight: 560; color: var(--on-primary); border-radius: 6px; padding: 3px 6px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: flex; gap: 4px; align-items: center; }
    .ev input { margin: 0; }
    .month { font-size: 16px; font-weight: 650; min-width: 150px; text-align: center; }
    .agenda-item { align-items: flex-start; }
    .agenda-item .sw { width: 10px; height: 10px; border-radius: 3px; margin-top: 4px; flex: none; }
    .agenda-item .ai { display: flex; flex-direction: column; min-width: 0; }
    .agenda-item .ai b { font-weight: 560; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .agenda-item.picked { background: var(--red-50); }
    @media (max-width: 600px) { .cell { min-height: 64px; padding: 4px; } .dow { font-size: 9px; letter-spacing: 0; } .ev { font-size: 10px; padding: 2px 3px; } }
  `,
  template: `
    <div class="ws">
      <aside class="ws-rail">
        <div class="rail-panel">
          <div class="rail-list">
            <button class="rail-item" [class.active]="prog() === 'all'" (click)="prog.set('all')"><app-icon name="calendar" />All</button>
            @for (p of data.programs(); track p.id) { <button class="rail-item" [class.active]="prog() === p.id" (click)="prog.set(p.id)">{{ p.name }}</button> }
          </div>
        </div>
        <div class="rail-panel">
          <div class="rail-title">Upcoming events <span>{{ upcoming().length }}</span></div>
          <div class="rail-list">
            @for (e of upcoming(); track e.id) {
              <button class="rail-item agenda-item" [class.picked]="deleting() && picked().includes(e.id)" (click)="deleting() ? togglePick(e.id) : edit(e)">
                <span class="sw" [style.background]="e.color"></span>
                <span class="ai"><b>{{ e.title }}</b><span class="muted small">{{ e.date | date: 'EEE, d MMM' }}</span></span>
              </button>
            } @empty { <div class="muted small" style="padding:6px 8px">—</div> }
          </div>
        </div>
      </aside>

      <section class="ws-canvas">
        <div class="canvas-head">
          <div class="ch-title"><h1>Calendar</h1></div>
          <div class="toolbar-float">
            <button class="icon-btn" (click)="shift(-1)" aria-label="Previous month"><app-icon name="chevronLeft" /></button>
            <span class="month">{{ monthLabel() }}</span>
            <button class="icon-btn" (click)="shift(1)" aria-label="Next month"><app-icon name="chevronRight" /></button>
            <button class="btn btn-outline btn-sm" (click)="goToday()">Today</button>
          </div>
          <div class="toolbar-float">
            <button class="btn btn-danger-soft btn-sm" (click)="toggleDelete()"><app-icon name="trash" />{{ deleting() ? 'Delete (' + picked().length + ')' : 'Delete Events' }}</button>
            @if (deleting()) { <button class="btn btn-outline btn-sm" (click)="deleting.set(false); picked.set([])">Cancel</button> }
            <button class="btn btn-primary btn-sm" (click)="openNew(todayStr)"><app-icon name="plus" />Add Event</button>
          </div>
        </div>
        <div class="grid-card">
          <div class="cal">
            @for (d of dows; track d) { <div class="dow">{{ d }}</div> }
            @for (c of cells(); track c.iso) {
              <div class="cell" [class.other]="!c.inMonth" [class.today]="c.iso === todayStr" (click)="!deleting() && openNew(c.iso)">
                <span class="d">{{ c.day }}</span>
                @for (e of eventsOn(c.iso); track e.id) {
                  <span class="ev" [style.background]="e.color" [title]="e.title + (e.description ? ' — ' + e.description : '')" (click)="$event.stopPropagation(); deleting() ? togglePick(e.id) : edit(e)">
                    @if (deleting()) { <input type="checkbox" [checked]="picked().includes(e.id)" /> }{{ e.title }}</span>
                }
              </div>
            }
          </div>
        </div>
        @if (deleting() && picked().length) {
          <div class="action-bar">
            <span class="ab-count">{{ picked().length }} selected</span>
            <button class="btn btn-outline btn-sm" (click)="deleting.set(false); picked.set([])">Cancel</button>
            <button class="btn btn-primary btn-sm" (click)="toggleDelete()"><app-icon name="trash" />{{ 'Delete (' + picked().length + ')' }}</button>
          </div>
        }
      </section>
    </div>
    @if (formOpen()) {
      <app-modal [title]="editingId ? 'Edit Event' : 'Add Event'" (closed)="formOpen.set(false)">
        <div class="field"><label>Title <span class="req">*</span></label><input class="input" [(ngModel)]="form.title" /></div>
        <div class="form-grid">
          <div class="field"><label>Date</label><input class="input" type="date" [(ngModel)]="form.date" /></div>
          <div class="field"><label>Colour</label><div class="row">@for (c of colors; track c) {
            <button class="icon-btn" [style.background]="c" style="width:28px;height:28px;border-radius:50%" [style.outline]="form.color === c ? '3px solid ' + c + '55' : ''" (click)="form.color = c"></button> }</div></div>
        </div>
        <div class="field"><label>Programs</label><div class="row wrap">@for (p of data.programs(); track p.id) {
          <button class="chip" [class.active]="form.programIds.includes(p.id)" (click)="toggleProg(p.id)">{{ p.name }}</button> }</div></div>
        <div class="field"><label>Description</label><textarea class="textarea" [(ngModel)]="form.description"></textarea></div>
        <ng-container footer>
          @if (editingId) { <button class="btn btn-danger-soft" (click)="removeOne()"><app-icon name="trash" />Delete</button><span class="grow"></span> }
          <button class="btn btn-outline" (click)="formOpen.set(false)">Cancel</button><button class="btn btn-primary" (click)="save()">Save</button></ng-container>
      </app-modal>
    }
  `,
})
export class Calendar {
  protected readonly data = inject(DataService);
  private readonly toast = inject(ToastService);
  protected readonly dows = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
  protected readonly colors = ['#8b5cf6', '#0891b2', '#059669', '#d97706', '#e11d48', '#2563eb'];
  protected readonly todayStr = todayIso();
  protected readonly cursor = signal(this.firstOfMonth(new Date()));
  protected readonly prog = signal('all');
  protected readonly deleting = signal(false);
  protected readonly picked = signal<string[]>([]);
  protected readonly formOpen = signal(false);
  protected editingId: string | null = null;
  protected form = { title: '', date: '', programIds: [] as string[], description: '', color: '#8b5cf6' };

  protected readonly monthLabel = computed(() => this.cursor().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }));
  protected readonly cells = computed(() => {
    const first = this.cursor(); const start = new Date(first); start.setDate(1 - first.getDay());
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start); d.setDate(start.getDate() + i);
      return { iso: d.toLocaleDateString('en-CA'), day: d.getDate(), inMonth: d.getMonth() === first.getMonth() };
    });
  });
  private readonly visible = computed(() => this.data.events().filter((e) => this.prog() === 'all' || e.programIds.includes(this.prog())));
  protected readonly upcoming = computed(() => this.visible().filter((e) => e.date >= this.todayStr).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 8));

  firstOfMonth(d: Date) { return new Date(d.getFullYear(), d.getMonth(), 1); }
  goToday() { this.cursor.set(this.firstOfMonth(new Date())); }
  shift(n: number) { const c = this.cursor(); this.cursor.set(new Date(c.getFullYear(), c.getMonth() + n, 1)); }
  eventsOn(iso: string) { return this.visible().filter((e) => e.date === iso); }
  toggleProg(id: string) { const s = this.form.programIds; this.form.programIds = s.includes(id) ? s.filter((x) => x !== id) : [...s, id]; }
  togglePick(id: string) { this.picked.update((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id])); }
  openNew(date: string) { this.editingId = null; this.form = { title: '', date, programIds: this.prog() !== 'all' ? [this.prog()] : this.data.programs().map((p) => p.id), description: '', color: '#8b5cf6' }; this.formOpen.set(true); }
  edit(e: CalEvent) { this.editingId = e.id; this.form = { title: e.title, date: e.date, programIds: [...e.programIds], description: e.description, color: e.color }; this.formOpen.set(true); }
  save() {
    if (!this.form.title.trim() || !this.form.date) { this.toast.error('Title and date are required'); return; }
    if (this.editingId) this.data.events.update((l) => l.map((e) => (e.id === this.editingId ? { ...e, ...this.form } : e)));
    else this.data.events.update((l) => [...l, { id: uid('ev'), ...this.form, title: this.form.title.trim() }]);
    this.formOpen.set(false); this.toast.show(this.editingId ? 'Event updated' : 'Event added');
  }
  removeOne() { this.data.events.update((l) => l.filter((e) => e.id !== this.editingId)); this.formOpen.set(false); this.toast.show('Event deleted'); }
  toggleDelete() {
    if (!this.deleting()) { this.deleting.set(true); this.toast.info('Click events to select them for deletion'); return; }
    const ids = this.picked();
    if (!ids.length) { this.toast.error('No events selected'); return; }
    this.data.events.update((l) => l.filter((e) => !ids.includes(e.id)));
    this.picked.set([]); this.deleting.set(false); this.toast.show(`${ids.length} event(s) deleted`);
  }
}

/* ===================== Inventory ===================== */
@Component({
  selector: 'app-inventory',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, FormsModule, Modal, Empty],
  styles: `.num { text-align: right; font-family: var(--font-mono); } .qty { display: inline-flex; align-items: center; gap: 6px; }
    .qty button { width: 28px; height: 28px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface); font-weight: 650; color: var(--text); }
    .qty button:hover { background: var(--surface-3); }
    .qty span { min-width: 28px; text-align: center; font-family: var(--font-mono); font-weight: 600; }
    .low { color: var(--red); font-weight: 650; }
    .data-card .kv { font-size: 12.5px; }
    .rail-panel .search { width: 100%; }`,
  template: `
    <div class="ws">
      <aside class="ws-rail">
        <div class="rail-panel">
          <div class="rail-list">
            @for (t of ['Stocks', 'Bundles & Stocks']; track t) { <button class="rail-item" [class.active]="tab() === t" (click)="tab.set(t)"><app-icon [name]="t === 'Stocks' ? 'box' : 'layers'" />{{ t }}</button> }
          </div>
        </div>
        @if (tab() === 'Stocks') {
          <div class="rail-panel">
            <div class="rail-fields"><div class="search"><app-icon name="search" /><input class="input" placeholder="Search items" [ngModel]="q()" (ngModelChange)="q.set($event)" /></div></div>
            <div class="rail-list" style="margin-top:6px">
              <button class="rail-item" [class.active]="cat() === 'all'" (click)="cat.set('all')">All <span class="count">{{ list().length }}</span></button>
              @for (c of categories(); track c.name) {
                <button class="rail-item" [class.active]="cat() === c.name" (click)="cat.set(c.name)">{{ c.name }} <span class="count">{{ c.count }}</span></button>
              }
            </div>
          </div>
        }
      </aside>

      <section class="ws-canvas">
        <div class="canvas-head">
          <div class="ch-title"><h1>Current Stock</h1><p>Track and manage your inventory stock levels</p></div>
          <div class="toolbar-float">
            <button class="btn btn-success-soft btn-sm" (click)="export()"><app-icon name="excel" />Export to Excel</button>
            <button class="btn btn-primary btn-sm" (click)="openNew()"><app-icon name="plus" />Add Item</button>
          </div>
        </div>
        @if (tab() === 'Stocks') {
          <div class="card-grid" style="--card-min: 240px">
            @for (i of shown(); track i.id) {
              <div class="data-card">
                <div class="dc-head"><div class="dc-title" title="Item Name">{{ i.name }}</div><span class="badge badge-purple" title="Category">{{ i.category }}</span></div>
                <dl class="kv">
                  <dt>Quantity</dt><dd><span class="qty"><button (click)="adjust(i, -1)" aria-label="Decrease">−</button><span [class.low]="i.qty === 0">{{ i.qty }}</span><button (click)="adjust(i, 1)" aria-label="Increase">+</button></span></dd>
                  <dt>Cost Price (INR)</dt><dd class="num">{{ fmt(i.cost) }}</dd>
                  <dt>Selling Price (INR)</dt><dd class="num">{{ fmt(i.sell) }}</dd>
                </dl>
                <div class="dc-foot"><span class="muted small">Actions</span>
                  <span><button class="icon-btn" (click)="edit(i)" aria-label="Edit"><app-icon name="edit" /></button><button class="icon-btn" (click)="remove(i.id)" aria-label="Delete"><app-icon name="trash" /></button></span></div>
              </div>
            }
          </div>
          @if (!shown().length) { <div class="card"><app-empty icon="box" title="No items found" /></div> }
        } @else {
          <div class="card"><app-empty icon="layers" title="No bundles created yet" text="Bundles let you group stock items (e.g. a starter kit) and sell them together." /></div>
        }
      </section>
    </div>
    @if (formOpen()) {
      <app-modal [title]="editingId ? 'Edit Item' : 'Add Item'" (closed)="formOpen.set(false)">
        <div class="form-grid">
          <div class="field full"><label>Item name <span class="req">*</span></label><input class="input" [(ngModel)]="form.name" /></div>
          <div class="field"><label>Category</label><select class="select" [(ngModel)]="form.category">@for (c of ['Stationery','Uniform','Accessories','Toys','Books']; track c) { <option>{{ c }}</option> }</select></div>
          <div class="field"><label>Quantity</label><input class="input" type="number" min="0" [(ngModel)]="form.qty" /></div>
          <div class="field"><label>Cost price</label><input class="input" type="number" min="0" [(ngModel)]="form.cost" /></div>
          <div class="field"><label>Selling price</label><input class="input" type="number" min="0" [(ngModel)]="form.sell" /></div>
        </div>
        <ng-container footer><button class="btn btn-outline" (click)="formOpen.set(false)">Cancel</button><button class="btn btn-primary" (click)="save()">Save</button></ng-container>
      </app-modal>
    }
  `,
})
export class Inventory {
  protected readonly data = inject(DataService);
  private readonly toast = inject(ToastService);
  protected readonly tab = signal('Stocks');
  protected readonly q = signal('');
  protected readonly cat = signal('all');
  protected readonly formOpen = signal(false);
  protected editingId: string | null = null;
  protected form = { name: '', category: 'Stationery', qty: 0, cost: 0, sell: 0 };
  fmt = inr;
  protected readonly list = computed(() => this.data.inventory().filter((i) => i.name.toLowerCase().includes(this.q().toLowerCase())));
  protected readonly categories = computed(() => {
    const m = new Map<string, number>();
    for (const i of this.data.inventory()) m.set(i.category, 0);
    for (const i of this.list()) m.set(i.category, (m.get(i.category) ?? 0) + 1);
    return [...m].map(([name, count]) => ({ name, count }));
  });
  protected readonly shown = computed(() => this.list().filter((i) => this.cat() === 'all' || i.category === this.cat()));

  adjust(i: InventoryItem, d: number) { this.data.inventory.update((l) => l.map((x) => (x.id === i.id ? { ...x, qty: Math.max(0, x.qty + d) } : x))); }
  openNew() { this.editingId = null; this.form = { name: '', category: 'Stationery', qty: 0, cost: 0, sell: 0 }; this.formOpen.set(true); }
  edit(i: InventoryItem) { this.editingId = i.id; this.form = { name: i.name, category: i.category, qty: i.qty, cost: i.cost, sell: i.sell }; this.formOpen.set(true); }
  save() {
    if (!this.form.name.trim()) { this.toast.error('Item name is required'); return; }
    const v = { ...this.form, qty: +this.form.qty, cost: +this.form.cost, sell: +this.form.sell };
    if (this.editingId) this.data.inventory.update((l) => l.map((x) => (x.id === this.editingId ? { ...x, ...v } : x)));
    else this.data.inventory.update((l) => [...l, { id: uid('inv'), ...v }]);
    this.formOpen.set(false); this.toast.show('Item saved');
  }
  remove(id: string) { if (confirm('Delete this item?')) this.data.inventory.update((l) => l.filter((x) => x.id !== id)); }
  export() {
    downloadCsv('inventory.csv', [['Item', 'Category', 'Quantity', 'Cost', 'Selling'], ...this.list().map((i) => [i.name, i.category, i.qty, i.cost, i.sell])]);
    this.toast.show('Inventory exported');
  }
}
