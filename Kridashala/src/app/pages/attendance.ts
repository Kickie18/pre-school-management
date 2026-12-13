import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { Icon } from '../shared/icon';
import { Modal, ProgramTabs } from '../shared/ui';
import { DataService, todayIso } from '../core/data.service';
import { ToastService } from '../core/toast.service';
import { AttStatus } from '../core/models';
import { downloadCsv } from '../core/csv';

const LABEL: Record<AttStatus, string> = { in: 'In', out: 'Out', absent: 'Absent', leave: 'On Leave' };

@Component({
  selector: 'app-attendance',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, ProgramTabs, FormsModule, Modal, DatePipe],
  styles: `
    .today .rail-item { cursor: default; }
    .today .rail-item:hover { background: transparent; color: var(--text-2); }
    .today .pct { font-family: var(--font-mono); font-size: 11px; color: var(--muted); min-width: 34px; text-align: right; }
    .today .count { color: var(--text); font-weight: 600; }
    .today .t-in app-icon { color: var(--green); } .today .t-out app-icon { color: var(--cyan); }
    .today .t-absent app-icon { color: var(--red); } .today .t-leave app-icon { color: var(--amber); }
    .today .t-total app-icon { color: var(--primary); } .today .t-none app-icon { color: var(--muted); }
    .today .bar { display: flex; height: 6px; margin: 4px 8px 8px; border-radius: 999px; overflow: hidden; background: var(--surface-3); }
    .today .bar i { display: block; height: 100%; }
    .rail-acts { display: flex; flex-direction: column; gap: 8px; padding: 4px; }
    .rail-acts .btn { width: 100%; justify-content: flex-start; }
    .canvas-head .search { flex: 1 1 260px; max-width: 420px; }
    .when label { display: flex; align-items: center; gap: 8px; height: 32px; padding: 0 10px; border-radius: var(--radius-sm); font-weight: 520; color: var(--text-2); }
    .when label:focus-within { box-shadow: 0 0 0 2px var(--primary-100); }
    .when input { border: 0; outline: none; font-weight: 520; background: transparent; color: var(--text); font-variant-numeric: tabular-nums; }
    .when app-icon { width: 18px; height: 18px; color: var(--primary); }
    .people { --card-min: 168px; }
    .person { position: relative; align-items: center; gap: 9px; padding: 20px 12px 14px; text-align: center; }
    .person:hover { transform: translateY(-1px); }
    .person.sel { background: var(--primary-50); }
    .person .name { font-weight: 560; color: var(--text); font-size: 14px; }
    .person .info { position: absolute; top: 8px; left: 8px; width: 20px; height: 20px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); font-size: 11px; font-weight: 600; color: var(--muted); display: grid; place-items: center; }
    .person .avatar { width: 48px; height: 48px; font-size: 18px; border-radius: 14px; }
    .person .tick { position: absolute; top: 8px; right: 8px; width: 20px; height: 20px; border-radius: 6px; background: var(--primary); color: var(--on-primary); animation: pop var(--dur) var(--ease-out); display: grid; place-items: center; }
    .person .tick app-icon { width: 14px; height: 14px; }
    .st { font-size: 11.5px; font-weight: 560; padding: 2px 8px; border-radius: 6px; font-variant-numeric: tabular-nums; }
    .st.in { background: var(--green-50); color: var(--green); } .st.out { background: var(--cyan-50); color: var(--cyan); }
    .st.absent { background: var(--red-50); color: var(--red); } .st.leave { background: var(--amber-50); color: var(--amber); }
    .st.none { background: var(--surface-2); color: var(--muted); }
    .person.m-in .avatar { background: var(--green-50); color: var(--green); box-shadow: inset 0 0 0 1px var(--green-100); }
    .person.m-out .avatar { background: var(--cyan-50); color: var(--cyan); box-shadow: inset 0 0 0 1px var(--cyan-100); }
    .person.m-absent .avatar { background: var(--red-50); color: var(--red); box-shadow: inset 0 0 0 1px var(--red-100); }
    .person.m-leave .avatar { background: var(--amber-50); color: var(--amber); box-shadow: inset 0 0 0 1px var(--amber-100); }
    .person.m-none .avatar { background: var(--surface-3); color: var(--muted); box-shadow: inset 0 0 0 1px var(--border); }
    .action-bar .act app-icon { width: 16px; height: 16px; }
    .action-bar .act:disabled { opacity: .45; cursor: not-allowed; }
    .action-bar .act.in app-icon { color: var(--green-100); } .action-bar .act.out app-icon { color: var(--cyan-100); }
    .action-bar .act.absent app-icon { color: var(--red-100); } .action-bar .act.leave app-icon { color: var(--amber-100); }
    .hist { display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px; }
    .hist div { text-align: center; border-radius: var(--radius-sm); padding: 8px 4px; background: var(--surface-2); border: 1px solid var(--border-2); font-size: 12px; font-variant-numeric: tabular-nums; }
  `,
  template: `
    <div class="ws">
      <aside class="ws-rail">
        @if (kind() === 'child') { <app-program-tabs vertical [(value)]="program" /> }

        <div class="rail-panel today">
          <div class="rail-title">Today</div>
          @if (people().length) {
            <div class="bar" aria-hidden="true">
              <i [style.width.%]="pct(counts().in)" style="background:var(--green)"></i>
              <i [style.width.%]="pct(counts().out)" style="background:var(--cyan)"></i>
              <i [style.width.%]="pct(counts().absent)" style="background:var(--red)"></i>
              <i [style.width.%]="pct(counts().leave)" style="background:var(--amber)"></i>
            </div>
          }
          <div class="rail-list">
            <div class="rail-item t-total"><app-icon name="users" />Total<span class="count">{{ people().length }}</span></div>
            <div class="rail-item t-in"><app-icon name="login" />Present<span class="count">{{ counts().in }}</span><span class="pct">{{ pct(counts().in) }}%</span></div>
            <div class="rail-item t-out"><app-icon name="logout" />Out<span class="count">{{ counts().out }}</span><span class="pct">{{ pct(counts().out) }}%</span></div>
            <div class="rail-item t-absent"><app-icon name="userX" />Absent<span class="count">{{ counts().absent }}</span><span class="pct">{{ pct(counts().absent) }}%</span></div>
            <div class="rail-item t-leave"><app-icon name="userClock" />On Leave<span class="count">{{ counts().leave }}</span><span class="pct">{{ pct(counts().leave) }}%</span></div>
            <div class="rail-item t-none"><app-icon name="clock" />Not Marked<span class="count">{{ counts().none }}</span><span class="pct">{{ pct(counts().none) }}%</span></div>
          </div>
        </div>

        <div class="rail-panel">
          <div class="rail-acts">
            <button class="btn btn-outline" (click)="reportOpen.set(true)"><app-icon name="file" /> Reports</button>
            @if (kind() === 'staff') { <button class="btn btn-outline" (click)="selectNotMarked()">Select not marked</button> }
            <button class="btn btn-outline" (click)="toggleAll()"><app-icon name="checkCircle" /> {{ allSelected() ? 'Unselect all' : kind() === 'staff' ? 'Select All-In' : 'Select all' }}</button>
          </div>
        </div>
      </aside>

      <section class="ws-canvas">
        <div class="canvas-head">
          <div class="search"><app-icon name="search" />
            <input class="input" [placeholder]="kind() === 'child' ? 'Search by child name' : 'Search by staff name'" [ngModel]="q()" (ngModelChange)="q.set($event)" /></div>
          <div class="toolbar-float when">
            <label><app-icon name="calendar" /><input type="date" [max]="today" [ngModel]="date()" (ngModelChange)="date.set($event); selected.set([])" /></label>
            <label><app-icon name="clock" /><input type="time" [(ngModel)]="time" /></label>
          </div>
        </div>

        <div class="card-grid people">
          @for (p of filtered(); track p.id) {
            @let m = marks()[p.id];
            <button class="data-card person" [class]="'m-' + (m?.status ?? 'none')" [class.sel]="selected().includes(p.id)" (click)="toggle(p.id)">
              <span class="info" role="button" (click)="$event.stopPropagation(); detail.set(p.id)">i</span>
              @if (selected().includes(p.id)) { <span class="tick"><app-icon name="check" /></span> }
              <span class="avatar">{{ p.name[0] }}</span>
              <span class="name">{{ p.name }}</span>
              @if (m) { <span class="st" [class]="m.status">{{ label[m.status] }} · {{ m.time }}</span> } @else { <span class="st none">Not marked</span> }
            </button>
          } @empty { <p class="muted" style="padding:24px">No {{ kind() === 'child' ? 'children' : 'staff' }} found.</p> }
        </div>

        @if (selected().length > 0) {
          <div class="action-bar">
            <span class="ab-count">{{ selected().length }} selected</span>
            <button class="btn btn-outline btn-sm act in" [disabled]="!selected().length" (click)="mark('in')"><app-icon name="login" />In</button>
            <button class="btn btn-outline btn-sm act out" [disabled]="!selected().length" (click)="mark('out')"><app-icon name="logout" />Out</button>
            <button class="btn btn-outline btn-sm act absent" [disabled]="!selected().length" (click)="mark('absent')"><app-icon name="userX" />Absent</button>
            <button class="btn btn-outline btn-sm act leave" [disabled]="!selected().length" (click)="mark('leave')"><app-icon name="userClock" />Leave</button>
            <button class="btn btn-outline btn-sm act unmark" [disabled]="!selected().length" (click)="mark(null)"><app-icon name="undo" />Unmark</button>
          </div>
        }
      </section>
    </div>

    @if (detail(); as id) {
      <app-modal [title]="nameOf(id)" (closed)="detail.set(null)">
        <p class="muted">Last 7 days</p>
        <div class="hist">
          @for (d of last7(); track d) {
            @let mk = book()[d]?.[id];
            <div><b>{{ d | date: 'EEE' }}</b><br>{{ d | date: 'd MMM' }}<br>
              @if (mk) { <span class="st" [class]="mk.status">{{ label[mk.status] }}</span> } @else { <span class="muted">—</span> }</div>
          }
        </div>
      </app-modal>
    }

    @if (reportOpen()) {
      <app-modal title="Attendance Report" (closed)="reportOpen.set(false)">
        <div class="form-grid">
          <div class="field"><label>From</label><input class="input" type="date" [(ngModel)]="repFrom" /></div>
          <div class="field"><label>To</label><input class="input" type="date" [(ngModel)]="repTo" /></div>
        </div>
        <p class="muted small">Exports a CSV with each {{ kind() === 'child' ? 'child' : 'staff member' }}'s daily status in the range.</p>
        <ng-container footer>
          <button class="btn btn-outline" (click)="reportOpen.set(false)">Cancel</button>
          <button class="btn btn-primary" (click)="exportReport()"><app-icon name="download" />Download</button>
        </ng-container>
      </app-modal>
    }
  `,
})
export class Attendance {
  private readonly data = inject(DataService);
  private readonly toast = inject(ToastService);
  readonly kind = input<'child' | 'staff'>('child');

  protected readonly label = LABEL;
  protected readonly today = todayIso();
  protected readonly program = signal(this.data.programs()[0]?.id ?? '');
  protected readonly q = signal('');
  protected readonly date = signal(todayIso());
  protected readonly selected = signal<string[]>([]);
  protected readonly detail = signal<string | null>(null);
  protected readonly reportOpen = signal(false);
  protected time = new Date().toTimeString().slice(0, 5);
  protected repFrom = todayIso();
  protected repTo = todayIso();

  protected readonly book = computed(() => (this.kind() === 'child' ? this.data.childAttendance() : this.data.staffAttendance()));
  protected readonly people = computed(() =>
    this.kind() === 'child' ? this.data.childrenIn(this.program()) : [...this.data.staff()].sort((a, b) => a.name.localeCompare(b.name)));
  protected readonly filtered = computed(() => {
    const q = this.q().toLowerCase();
    return this.people().filter((p) => p.name.toLowerCase().includes(q));
  });
  protected readonly marks = computed(() => this.book()[this.date()] ?? {});
  protected readonly counts = computed(() => {
    const c = { in: 0, out: 0, absent: 0, leave: 0, none: 0 };
    for (const p of this.people()) { const m = this.marks()[p.id]; c[m ? m.status : 'none']++; }
    return c;
  });
  protected readonly allSelected = computed(() => this.filtered().length > 0 && this.filtered().every((p) => this.selected().includes(p.id)));
  protected readonly last7 = computed(() => Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i)); return d.toLocaleDateString('en-CA');
  }));

  constructor() {
    effect(() => { this.program(); untracked(() => this.selected.set([])); });
    // Dates outside the preloaded 30-day window are fetched on demand.
    effect(() => {
      const d = this.date(); const kind = this.kind();
      untracked(() => { if (!this.book()[d]) this.data.loadAttendanceRange(kind, d, d).catch(() => this.toast.error('Could not load attendance')); });
    });
  }

  pct(n: number) { const t = this.people().length; return t ? Math.round((n / t) * 100) : 0; }
  nameOf(id: string) { return this.people().find((p) => p.id === id)?.name ?? ''; }
  toggle(id: string) { this.selected.update((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id])); }
  toggleAll() { this.selected.set(this.allSelected() ? [] : this.filtered().map((p) => p.id)); }
  selectNotMarked() { this.selected.set(this.filtered().filter((p) => !this.marks()[p.id]).map((p) => p.id)); }

  async mark(status: AttStatus | null) {
    const ids = this.selected();
    if (!ids.length) return;
    if (!(await this.data.markAttendance(this.kind(), this.date(), ids, status, this.time))) return;
    this.toast.show(status ? `${ids.length} marked ${LABEL[status]}` : `${ids.length} unmarked`);
    this.selected.set([]);
  }

  async exportReport() {
    const days: string[] = [];
    for (let d = new Date(this.repFrom); d <= new Date(this.repTo); d.setDate(d.getDate() + 1)) days.push(d.toLocaleDateString('en-CA'));
    if (!days.length) { this.toast.error('Invalid date range'); return; }
    try { await this.data.loadAttendanceRange(this.kind(), this.repFrom, this.repTo); } catch { this.toast.error('Could not load attendance for the report'); return; }
    const rows = this.people().map((p) => [p.name, ...days.map((d) => (this.book()[d]?.[p.id] ? LABEL[this.book()[d][p.id].status] : '-'))]);
    downloadCsv(`attendance-${this.repFrom}-to-${this.repTo}.csv`, [['Name', ...days], ...rows]);
    this.reportOpen.set(false);
    this.toast.show('Report downloaded');
  }
}
