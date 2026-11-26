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
    .stat .stat-foot { background: var(--amber-50); color: var(--amber); }
    .toolbar { position: sticky; top: 60px; z-index: 5; display: flex; flex-direction: column; gap: 14px; padding: 16px 18px; border-bottom: 1px solid var(--border-2); background: color-mix(in srgb, var(--surface) 90%, transparent); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); border-radius: var(--radius-lg) var(--radius-lg) 0 0; }
    .board { padding: 0; }
    .acts { display: flex; gap: 10px; flex-wrap: wrap; }
    .act { height: 36px; padding: 0 14px; border-radius: var(--radius-sm); font-weight: 560; display: inline-flex; align-items: center; gap: 7px; border: 1px solid var(--border); background: var(--surface); box-shadow: var(--shadow-xs); transition: background-color var(--dur-fast), border-color var(--dur-fast), transform var(--dur-fast); }
    .act:not(:disabled):active { transform: translateY(1px); }
    .act app-icon { width: 16px; height: 16px; }
    .act:disabled { opacity: .45; cursor: not-allowed; }
    .act.in { color: var(--green); border-color: var(--green-100); } .act.in:not(:disabled):hover { background: var(--green-50); }
    .act.out { color: var(--cyan); border-color: var(--cyan-100); } .act.out:not(:disabled):hover { background: var(--cyan-50); }
    .act.absent { color: var(--red); border-color: var(--red-100); } .act.absent:not(:disabled):hover { background: var(--red-50); }
    .act.leave { color: var(--amber); border-color: var(--amber-100); } .act.leave:not(:disabled):hover { background: var(--amber-50); }
    .act.unmark { color: var(--muted); }
    .when { display: flex; gap: 10px; margin-left: auto; }
    .when label { display: flex; align-items: center; gap: 8px; height: 36px; padding: 0 10px; border: 1px solid var(--border); border-radius: var(--radius-sm); background: var(--surface); font-weight: 520; color: var(--text-2); box-shadow: var(--shadow-xs); }
    .when label:focus-within { border-color: var(--primary); box-shadow: 0 0 0 3px var(--ring); }
    .when input { border: 0; outline: none; font-weight: 520; background: transparent; color: var(--text); font-variant-numeric: tabular-nums; }
    .when app-icon { width: 18px; height: 18px; color: var(--primary); }
    .people { display: grid; grid-template-columns: repeat(auto-fill, minmax(164px, 1fr)); gap: 10px; padding: 18px; }
    .person { position: relative; display: flex; flex-direction: column; align-items: center; gap: 9px; padding: 20px 12px 14px; border-radius: var(--radius); border: 1px solid var(--border-2); background: var(--surface-2); color: var(--text); transition: border-color var(--dur-fast), background-color var(--dur-fast), box-shadow var(--dur) var(--ease-out), transform var(--dur) var(--ease-out); }
    .person:hover { border-color: var(--border-strong); background: var(--surface); transform: translateY(-1px); box-shadow: var(--shadow-sm); }
    .person.sel { border-color: var(--primary); background: var(--primary-50); box-shadow: inset 0 0 0 1px var(--primary); }
    .person .name { font-weight: 560; text-align: center; color: var(--text); font-size: 14px; }
    .person .info { position: absolute; top: 8px; left: 8px; width: 20px; height: 20px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); font-size: 11px; font-weight: 600; color: var(--muted); display: grid; place-items: center; }
    .person .avatar { width: 48px; height: 48px; font-size: 18px; border-radius: 14px; }
    .person .tick { position: absolute; top: 8px; right: 8px; width: 20px; height: 20px; border-radius: 6px; background: var(--primary); color: var(--on-primary); animation: pop var(--dur) var(--ease-out); display: grid; place-items: center; }
    .person .tick app-icon { width: 14px; height: 14px; }
    .st { font-size: 11.5px; font-weight: 560; padding: 2px 8px; border-radius: 6px; font-variant-numeric: tabular-nums; }
    .st.in { background: var(--green-50); color: var(--green); } .st.out { background: var(--cyan-50); color: var(--cyan); }
    .st.absent { background: var(--red-50); color: var(--red); } .st.leave { background: var(--amber-50); color: var(--amber); }
    .st.none { background: var(--surface-2); color: var(--muted-2); }
    .person.m-in .avatar { background: var(--green-50); color: var(--green); box-shadow: inset 0 0 0 1px var(--green-100); }
    .person.m-out .avatar { background: var(--cyan-50); color: var(--cyan); box-shadow: inset 0 0 0 1px var(--cyan-100); }
    .person.m-absent .avatar { background: var(--red-50); color: var(--red); box-shadow: inset 0 0 0 1px var(--red-100); }
    .person.m-leave .avatar { background: var(--amber-50); color: var(--amber); box-shadow: inset 0 0 0 1px var(--amber-100); }
    .person.m-none .avatar { background: var(--surface-3); color: var(--muted); box-shadow: inset 0 0 0 1px var(--border); }
    .hist { display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px; }
    .hist div { text-align: center; border-radius: var(--radius-sm); padding: 8px 4px; background: var(--surface-2); border: 1px solid var(--border-2); font-size: 12px; font-variant-numeric: tabular-nums; }
  `,
  template: `
    <div class="page">
      <div class="stats">
        <div class="stat purple"><div class="stat-label">Total</div><div class="stat-value">{{ people().length }}</div>
          <span class="stat-icon"><app-icon name="users" /></span>
          <span class="stat-foot"><app-icon name="clock" style="width:12px;height:12px" />{{ counts().none }} Not Marked</span></div>
        <div class="stat green"><div class="stat-label">Present</div><div class="stat-value">{{ counts().in }}<small>{{ pct(counts().in) }}%</small></div><span class="stat-icon"><app-icon name="login" /></span></div>
        <div class="stat cyan"><div class="stat-label">Out</div><div class="stat-value">{{ counts().out }}<small>{{ pct(counts().out) }}%</small></div><span class="stat-icon"><app-icon name="logout" /></span></div>
        <div class="stat red"><div class="stat-label">Absent</div><div class="stat-value">{{ counts().absent }}<small>{{ pct(counts().absent) }}%</small></div><span class="stat-icon"><app-icon name="userX" /></span></div>
        <div class="stat amber"><div class="stat-label">On Leave</div><div class="stat-value">{{ counts().leave }}<small>{{ pct(counts().leave) }}%</small></div><span class="stat-icon"><app-icon name="userClock" /></span></div>
      </div>

      <div class="card board">
        <div class="toolbar">
          @if (kind() === 'child') { <app-program-tabs [(value)]="program" /> }
          <div class="row wrap">
            <div class="search grow" style="max-width:360px"><app-icon name="search" />
              <input class="input" [placeholder]="kind() === 'child' ? 'Search by child name' : 'Search by staff name'" [ngModel]="q()" (ngModelChange)="q.set($event)" /></div>
            <button class="btn btn-outline" (click)="reportOpen.set(true)"><app-icon name="file" /> Reports</button>
            @if (kind() === 'staff') { <button class="btn btn-outline" (click)="selectNotMarked()">Select not marked</button> }
            <button class="btn btn-outline" (click)="toggleAll()"><app-icon name="checkCircle" /> {{ allSelected() ? 'Unselect all' : kind() === 'staff' ? 'Select All-In' : 'Select all' }}</button>
          </div>
          <div class="row wrap">
            <div class="acts">
              <button class="act in" [disabled]="!selected().length" (click)="mark('in')"><app-icon name="login" />In</button>
              <button class="act out" [disabled]="!selected().length" (click)="mark('out')"><app-icon name="logout" />Out</button>
              <button class="act absent" [disabled]="!selected().length" (click)="mark('absent')"><app-icon name="userX" />Absent</button>
              <button class="act leave" [disabled]="!selected().length" (click)="mark('leave')"><app-icon name="userClock" />Leave</button>
              <button class="act unmark" [disabled]="!selected().length" (click)="mark(null)"><app-icon name="undo" />Unmark</button>
            </div>
            <div class="when">
              <label><app-icon name="calendar" /><input type="date" [max]="today" [ngModel]="date()" (ngModelChange)="date.set($event); selected.set([])" /></label>
              <label><app-icon name="clock" /><input type="time" [(ngModel)]="time" /></label>
            </div>
          </div>
        </div>
        <div class="people">
          @for (p of filtered(); track p.id) {
            @let m = marks()[p.id];
            <button class="person" [class]="'m-' + (m?.status ?? 'none')" [class.sel]="selected().includes(p.id)" (click)="toggle(p.id)">
              <span class="info" role="button" (click)="$event.stopPropagation(); detail.set(p.id)">i</span>
              @if (selected().includes(p.id)) { <span class="tick"><app-icon name="check" /></span> }
              <span class="avatar">{{ p.name[0] }}</span>
              <span class="name">{{ p.name }}</span>
              @if (m) { <span class="st" [class]="m.status">{{ label[m.status] }} · {{ m.time }}</span> } @else { <span class="st none">Not marked</span> }
            </button>
          } @empty { <p class="muted" style="padding:24px">No {{ kind() === 'child' ? 'children' : 'staff' }} found.</p> }
        </div>
      </div>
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
  }

  pct(n: number) { const t = this.people().length; return t ? Math.round((n / t) * 100) : 0; }
  nameOf(id: string) { return this.people().find((p) => p.id === id)?.name ?? ''; }
  toggle(id: string) { this.selected.update((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id])); }
  toggleAll() { this.selected.set(this.allSelected() ? [] : this.filtered().map((p) => p.id)); }
  selectNotMarked() { this.selected.set(this.filtered().filter((p) => !this.marks()[p.id]).map((p) => p.id)); }

  mark(status: AttStatus | null) {
    const ids = this.selected();
    if (!ids.length) return;
    const t = this.fmtTime(this.time);
    this.data.markAttendance(this.kind(), this.date(), ids, status, t);
    if (status && this.kind() === 'child') {
      this.data.addLog({ type: 'Attendance', title: `Checked-${status === 'in' ? 'In' : status === 'out' ? 'Out' : status === 'absent' ? 'Absent' : 'Leave'} at ${t}`, childIds: ids, details: '', by: 'You', tags: [] });
    }
    this.toast.show(status ? `${ids.length} marked ${LABEL[status]}` : `${ids.length} unmarked`);
    this.selected.set([]);
  }

  exportReport() {
    const days: string[] = [];
    for (let d = new Date(this.repFrom); d <= new Date(this.repTo); d.setDate(d.getDate() + 1)) days.push(d.toLocaleDateString('en-CA'));
    if (!days.length) { this.toast.error('Invalid date range'); return; }
    const rows = this.people().map((p) => [p.name, ...days.map((d) => (this.book()[d]?.[p.id] ? LABEL[this.book()[d][p.id].status] : '-'))]);
    downloadCsv(`attendance-${this.repFrom}-to-${this.repTo}.csv`, [['Name', ...days], ...rows]);
    this.reportOpen.set(false);
    this.toast.show('Report downloaded');
  }

  private fmtTime(hhmm: string) {
    const [h, m] = hhmm.split(':').map(Number);
    return `${String(((h + 11) % 12) + 1).padStart(2, '0')}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
  }
}
