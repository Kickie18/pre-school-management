import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { Icon } from '../shared/icon';
import { Empty, Modal, ProgramTabs } from '../shared/ui';
import { DataService, todayIso, uid } from '../core/data.service';
import { ToastService } from '../core/toast.service';
import { Child, Driver, SchoolProfile as School, Staff } from '../core/models';
import { downloadCsv } from '../core/csv';
import { COUNTRY_CODES } from './auth';

/* ===================== Programs ===================== */
@Component({
  selector: 'app-programs',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, FormsModule, Modal],
  styles: `
    .totals { justify-content: space-between; background: var(--surface-2); }
    .tot { display: flex; align-items: center; gap: 12px; padding: 10px 0; border-bottom: 1px solid var(--border-2); }
    .tot:last-of-type { border-bottom: 0; }
    .tot b { display: block; font-size: 26px; font-weight: 680; letter-spacing: -.02em; font-variant-numeric: tabular-nums; }
    .ti { width: 36px; height: 36px; border-radius: var(--radius-sm); display: grid; place-items: center; background: var(--surface); border: 1px solid var(--border-2); color: var(--primary); flex: none; }
    .ti app-icon { width: 17px; height: 17px; }
    .prog h3 { font-size: 16px; font-weight: 640; }
    .nums { display: flex; gap: 22px; margin-top: auto; }
    .nums b { font-size: 22px; font-weight: 660; font-variant-numeric: tabular-nums; margin-right: 6px; }
    .meter { height: 4px; border-radius: 4px; background: var(--surface-3); overflow: hidden; }
    .meter span { display: block; height: 100%; background: var(--primary); border-radius: 4px; transition: width var(--dur-slow) var(--ease-out); }
    .prog.untagged { border-style: dashed; background: transparent; box-shadow: none; }
    .prog.untagged .meter span { background: var(--border-strong); }
  `,
  template: `
    <div class="bento">
      <div class="tile span-4 row-2 totals">
        <div>
          <div class="tot"><span class="ti"><app-icon name="layers" /></span><div><span class="muted small">Total Programs</span><b>{{ data.programs().length + 1 }}</b></div></div>
          <div class="tot"><span class="ti"><app-icon name="users" /></span><div><span class="muted small">Total Staff</span><b>{{ data.staff().length }}</b></div></div>
          <div class="tot"><span class="ti"><app-icon name="baby" /></span><div><span class="muted small">Total Children</span><b>{{ data.activeChildren().length }}</b></div></div>
        </div>
        <button class="btn btn-primary" (click)="openNew()"><app-icon name="plus" />Add Program</button>
      </div>
      @for (p of data.programs(); track p.id) {
        <div class="tile span-4 prog">
          <div class="row between"><h3>{{ p.name }}</h3>
            <span class="row" style="gap:2px"><button class="icon-btn" (click)="edit(p.id, p.name)" title="Rename"><app-icon name="edit" /></button>
              <button class="icon-btn" (click)="remove(p.id)" title="Delete"><app-icon name="trash" /></button></span></div>
          <div class="nums"><div><b>{{ data.staffIn(p.id).length }}</b><span class="muted">staff</span></div><div><b>{{ data.childrenIn(p.id).length }}</b><span class="muted">children</span></div></div>
          <div class="meter" aria-hidden="true"><span [style.width.%]="share(p.id)"></span></div>
        </div>
      }
      <div class="tile span-4 prog untagged"><h3>untagged</h3>
        <div class="nums"><div><b>{{ untaggedStaff() }}</b><span class="muted">staff</span></div><div><b>{{ data.childrenIn(null).length }}</b><span class="muted">children</span></div></div>
        <div class="meter" aria-hidden="true"><span [style.width.%]="share(null)"></span></div>
      </div>
    </div>
    @if (formOpen()) {
      <app-modal [title]="editingId ? 'Rename Program' : 'Add Program'" (closed)="formOpen.set(false)">
        <div class="field"><label>Program name <span class="req">*</span></label><input class="input" maxlength="40" [(ngModel)]="name" /></div>
        <ng-container footer><button class="btn btn-outline" (click)="formOpen.set(false)">Cancel</button><button class="btn btn-primary" (click)="save()">Save</button></ng-container>
      </app-modal>
    }
  `,
})
export class Programs {
  protected readonly data = inject(DataService);
  private readonly toast = inject(ToastService);
  protected readonly formOpen = signal(false);
  protected editingId: string | null = null; protected name = '';
  protected readonly untaggedStaff = computed(() => this.data.staff().filter((s) => !s.programIds.length).length);

  protected share(id: string | null) { const t = this.data.activeChildren().length; return t ? (this.data.childrenIn(id).length / t) * 100 : 0; }
  openNew() { this.editingId = null; this.name = ''; this.formOpen.set(true); }
  edit(id: string, name: string) { this.editingId = id; this.name = name; this.formOpen.set(true); }
  save() {
    const n = this.name.trim();
    if (!n) { this.toast.error('Program name is required'); return; }
    if (this.data.programs().some((p) => p.name.toLowerCase() === n.toLowerCase() && p.id !== this.editingId)) { this.toast.error('A program with this name already exists'); return; }
    if (this.editingId) this.data.programs.update((l) => l.map((p) => (p.id === this.editingId ? { ...p, name: n } : p)));
    else this.data.programs.update((l) => [...l, { id: uid('p'), name: n }]);
    this.formOpen.set(false); this.toast.show('Program saved');
  }
  remove(id: string) {
    if (this.data.childrenIn(id).length) { this.toast.error('Move or untag the children in this program before deleting it'); return; }
    if (!confirm('Delete this program?')) return;
    this.data.programs.update((l) => l.filter((p) => p.id !== id));
    this.data.staff.update((l) => l.map((s) => ({ ...s, programIds: s.programIds.filter((x) => x !== id) })));
    this.toast.show('Program deleted');
  }
}

/* Shared directory styles (cards / list rows) */
const DIRECTORY_STYLES = `
  .canvas-head .search { flex: 1 1 240px; max-width: 360px; }
  .seg button { display: grid; place-items: center; padding: 0 9px; }
  .seg app-icon { width: 15px; height: 15px; }
  .person { align-items: stretch; text-align: left; cursor: pointer; }
  .person .who { display: flex; align-items: center; gap: 10px; min-width: 0; }
  .person .who > div { min-width: 0; }
  .person .dc-title { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .rows { display: flex; flex-direction: column; background: var(--surface); border: 1px solid var(--border-2); border-radius: var(--radius-lg); overflow: hidden; }
  .lrow { display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr) minmax(0, .8fr); align-items: center; gap: 12px; width: 100%; padding: 9px 14px; border: 0;
    border-bottom: 1px solid var(--border-2); background: transparent; text-align: left; color: var(--text); font-size: 13.5px; transition: background-color var(--dur-fast); }
  .lrow:last-child { border-bottom: 0; }
  .lrow:hover { background: var(--surface-2); }
  .lrow.sel { background: var(--primary-50); box-shadow: inset 2px 0 0 var(--primary); }
  .lrow .who { display: flex; align-items: center; gap: 10px; min-width: 0; }
  .table tr.sel td { background: var(--primary-50); }
  .namebtn { border: 0; background: none; padding: 0; color: inherit; text-align: left; display: flex; align-items: center; gap: 10px; }
  .ins-id { display: flex; align-items: center; gap: 12px; }
  .ins-acts { display: flex; flex-wrap: wrap; gap: 8px; padding-top: 12px; border-top: 1px solid var(--border-2); }
  @media (max-width: 600px) { .lrow { grid-template-columns: minmax(0, 1fr) auto; } .lrow .hide-sm { display: none; } }
`;

/* ===================== Children Profiles ===================== */
@Component({
  selector: 'app-children-profiles',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, FormsModule, Modal, ProgramTabs, Empty, DatePipe],
  styles: DIRECTORY_STYLES,
  template: `
    <div class="ws" [class.with-inspector]="!!current()">
      <aside class="ws-rail">
        <app-program-tabs vertical includeAll includeUntagged [counts]="counts()" [(value)]="program" />
        <div class="rail-panel"><div class="rail-list">
          <button class="rail-item" (click)="report()"><app-icon name="file" />Admission Reports</button>
        </div></div>
      </aside>
      <section class="ws-canvas">
        <div class="canvas-head">
          <div class="search"><app-icon name="search" /><input class="input" placeholder="Search by child name" [ngModel]="q()" (ngModelChange)="q.set($event)" /></div>
          <div class="toolbar-float">
            <div class="seg" role="group" aria-label="View">
              <button [class.active]="mode() === 'cards'" [attr.aria-pressed]="mode() === 'cards'" (click)="mode.set('cards')" aria-label="Cards" title="Cards"><app-icon name="grid" /></button>
              <button [class.active]="mode() === 'list'" [attr.aria-pressed]="mode() === 'list'" (click)="mode.set('list')" aria-label="List" title="List"><app-icon name="menu" /></button>
            </div>
            <button class="btn btn-primary" (click)="openNew()"><app-icon name="plus" />Add Child</button>
          </div>
        </div>
        @if (mode() === 'cards') {
          <div class="card-grid" style="--card-min: 220px">
            @for (c of list(); track c.id) {
              <button class="data-card person" [class.sel]="view() === c.id" [attr.aria-pressed]="view() === c.id" (click)="view.set(c.id)">
                <div class="who"><span class="avatar">{{ c.name[0] }}</span><div><div class="dc-title">{{ c.name }}</div><div class="dc-meta">{{ c.regId }}</div></div></div>
                <div class="dc-foot"><span class="badge badge-purple">{{ data.programName(c.programId) }}</span><span class="muted small">{{ c.gender }}</span></div>
              </button>
            }
          </div>
        } @else if (list().length) {
          <div class="rows">
            @for (c of list(); track c.id) {
              <button class="lrow" [class.sel]="view() === c.id" [attr.aria-pressed]="view() === c.id" (click)="view.set(c.id)">
                <span class="who"><span class="avatar avatar-sm">{{ c.name[0] }}</span><b>{{ c.name }}</b></span>
                <span class="hide-sm"><span class="badge badge-purple">{{ data.programName(c.programId) }}</span></span>
                <span class="muted small">{{ c.regId }}</span>
              </button>
            }
          </div>
        }
        @if (!list().length) { <div class="card"><app-empty icon="baby" title="No children found" text="Add a child or try another program." /></div> }
      </section>
      @if (current(); as c) {
        <aside class="ws-inspector">
          <div class="inspector">
            <div class="pane-head">
              <div class="ins-id"><span class="avatar avatar-lg">{{ c.name[0] }}</span><div><h3>{{ c.name }}</h3><span class="muted small">{{ c.regId }} · {{ data.programName(c.programId) }}</span></div></div>
              <button class="icon-btn" (click)="view.set(null)" aria-label="Close"><app-icon name="close" /></button>
            </div>
            <div class="pane-body">
              <dl class="kv">
                <dt>Gender</dt><dd>{{ c.gender }}</dd><dt>Date of birth</dt><dd>{{ c.dob | date: 'd MMM y' }}</dd><dt>Blood group</dt><dd>{{ c.bloodGroup }}</dd>
                <dt>Primary contact</dt><dd>{{ c.parentName }} ({{ c.parentRelation }})</dd><dt>Phone</dt><dd>+91 {{ c.parentPhone }}</dd>
              </dl>
              <div class="field"><label>Move to program</label><select class="select" [ngModel]="c.programId ?? ''" (ngModelChange)="move(c.id, $event)">
                <option value="">untagged</option>@for (p of data.programs(); track p.id) { <option [value]="p.id">{{ p.name }}</option> }</select></div>
              <div class="ins-acts">
                <button class="btn btn-sm btn-outline" (click)="setStatus(c, 'archived')"><app-icon name="archive" />Archive</button>
                <button class="btn btn-sm btn-outline" (click)="setStatus(c, 'graduated')"><app-icon name="grad" />Graduate</button>
                <button class="btn btn-sm btn-danger-soft" (click)="setStatus(c, 'deactivated')"><app-icon name="userX" />Deactivate</button>
              </div>
            </div>
          </div>
        </aside>
      }
    </div>
    @if (formOpen()) {
      <app-modal title="Add Child" (closed)="formOpen.set(false)">
        <div class="form-grid">
          <div class="field full"><label>Child name <span class="req">*</span></label><input class="input" [(ngModel)]="form.name" /></div>
          <div class="field"><label>Gender</label><select class="select" [(ngModel)]="form.gender"><option>Male</option><option>Female</option></select></div>
          <div class="field"><label>Date of birth</label><input class="input" type="date" [max]="today" [(ngModel)]="form.dob" /></div>
          <div class="field"><label>Program</label><select class="select" [(ngModel)]="form.programId"><option value="">untagged</option>@for (p of data.programs(); track p.id) { <option [value]="p.id">{{ p.name }}</option> }</select></div>
          <div class="field"><label>Blood group</label><select class="select" [(ngModel)]="form.bloodGroup">@for (b of ['--','A+','A-','B+','B-','O+','O-','AB+','AB-']; track b) { <option>{{ b }}</option> }</select></div>
          <div class="field"><label>Parent name <span class="req">*</span></label><input class="input" [(ngModel)]="form.parentName" /></div>
          <div class="field"><label>Relation</label><select class="select" [(ngModel)]="form.parentRelation"><option value="MOTHER">Mother</option><option value="FATHER">Father</option></select></div>
          <div class="field full"><label>Parent mobile <span class="req">*</span></label><input class="input" maxlength="10" [(ngModel)]="form.parentPhone" /></div>
        </div>
        <ng-container footer><button class="btn btn-outline" (click)="formOpen.set(false)">Cancel</button><button class="btn btn-primary" (click)="save()">Add Child</button></ng-container>
      </app-modal>
    }
  `,
})
export class ChildrenProfiles {
  protected readonly data = inject(DataService);
  private readonly toast = inject(ToastService);
  protected readonly today = todayIso();
  protected readonly program = signal('all');
  protected readonly q = signal('');
  protected readonly view = signal<string | null>(null);
  protected readonly mode = signal<'cards' | 'list'>('cards');
  protected readonly formOpen = signal(false);
  protected form = this.blank();

  protected readonly counts = computed(() => {
    const c: Record<string, number> = { all: this.data.activeChildren().length, untagged: this.data.childrenIn(null).length };
    for (const p of this.data.programs()) c[p.id] = this.data.childrenIn(p.id).length;
    return c;
  });
  protected readonly list = computed(() => {
    const p = this.program();
    const base = p === 'all' ? this.data.activeChildren() : this.data.childrenIn(p === 'untagged' ? null : p);
    return base.filter((c) => c.name.toLowerCase().includes(this.q().toLowerCase()));
  });
  protected readonly current = computed(() => this.data.children().find((c) => c.id === this.view()));

  blank() { return { name: '', gender: 'Female' as Child['gender'], dob: '', programId: '', bloodGroup: '--', parentName: '', parentRelation: 'MOTHER' as Child['parentRelation'], parentPhone: '' }; }
  openNew() { this.form = { ...this.blank(), programId: ['all', 'untagged'].includes(this.program()) ? '' : this.program() }; this.formOpen.set(true); }
  save() {
    const f = this.form;
    if (!f.name.trim() || !f.parentName.trim() || !/^\d{10}$/.test(f.parentPhone)) { this.toast.error('Child name, parent name and a valid 10-digit mobile are required'); return; }
    const n = this.data.children().length + 1001;
    this.data.children.update((l) => [...l, { id: uid('c'), regId: `KS${n}`, ...f, name: f.name.trim(), programId: f.programId || null, parentLoggedIn: false, status: 'active' as const }]
      .sort((a, b) => a.name.localeCompare(b.name)));
    this.formOpen.set(false); this.toast.show('Child added');
  }
  move(id: string, programId: string) { this.data.children.update((l) => l.map((c) => (c.id === id ? { ...c, programId: programId || null } : c))); this.toast.show('Program updated'); }
  setStatus(c: Child, status: Child['status']) {
    if (!confirm(`${status === 'deactivated' ? 'Deactivate' : status === 'graduated' ? 'Graduate' : 'Archive'} ${c.name}?`)) return;
    const today = todayIso();
    this.data.children.update((l) => l.map((x) => (x.id !== c.id ? x : {
      ...x, status, deactivatedOn: status === 'deactivated' ? today : x.deactivatedOn,
      graduatedOn: status === 'graduated' ? today : x.graduatedOn, graduatedFrom: status === 'graduated' ? this.data.programName(x.programId) : x.graduatedFrom,
    })));
    this.view.set(null); this.toast.show(`${c.name} ${status}`);
  }
  report() {
    downloadCsv('admission-report.csv', [['Reg ID', 'Name', 'Program', 'Gender', 'DOB', 'Blood group', 'Parent', 'Relation', 'Phone'],
      ...this.list().map((c) => [c.regId, c.name, this.data.programName(c.programId), c.gender, c.dob, c.bloodGroup, c.parentName, c.parentRelation, c.parentPhone])]);
    this.toast.show('Admission report downloaded');
  }
}

/* ===================== Staff Profiles ===================== */
@Component({
  selector: 'app-staff-profiles',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, FormsModule, Modal, ProgramTabs],
  styles: DIRECTORY_STYLES,
  template: `
    <div class="ws" [class.with-inspector]="!!current()">
      <aside class="ws-rail">
        <app-program-tabs vertical includeAll includeUntagged [counts]="counts()" [(value)]="program" />
        <div class="rail-panel"><div class="rail-list">
          <button class="rail-item" (click)="export()"><app-icon name="download" />Actions</button>
        </div></div>
      </aside>
      <section class="ws-canvas">
        <div class="canvas-head">
          <div class="ch-title"><h2>Staff Profiles</h2></div>
          <div class="toolbar-float">
            <div class="search"><app-icon name="search" /><input class="input" placeholder="Search staff" [ngModel]="q()" (ngModelChange)="q.set($event)" /></div>
            <div class="seg" role="group" aria-label="View">
              <button [class.active]="mode() === 'cards'" [attr.aria-pressed]="mode() === 'cards'" (click)="mode.set('cards')" aria-label="Cards" title="Cards"><app-icon name="grid" /></button>
              <button [class.active]="mode() === 'list'" [attr.aria-pressed]="mode() === 'list'" (click)="mode.set('list')" aria-label="List" title="List"><app-icon name="menu" /></button>
            </div>
            <button class="btn btn-primary" (click)="openNew()"><app-icon name="plus" />Add Staff</button>
          </div>
        </div>
        @if (mode() === 'cards') {
          <div class="card-grid" style="--card-min: 250px">
            @for (s of shown(); track s.id) {
              <button class="data-card person" [class.sel]="sel() === s.id" [attr.aria-pressed]="sel() === s.id" (click)="sel.set(s.id)">
                <div class="who"><span class="avatar">{{ s.name[0] }}</span><div><div class="dc-title">{{ s.name }}</div><div class="dc-meta">{{ s.designation }}</div></div></div>
                <div class="dc-meta"><span>+91 {{ s.phone }}</span><span>{{ s.email || '—' }}</span></div>
                <div class="dc-foot"><span class="row wrap" style="gap:4px">@if (!s.programIds.length) { <span class="badge">Untagged</span> } @else {
                  @for (p of s.programIds.slice(0, 2); track p) { <span class="badge badge-purple">{{ data.programName(p) }}</span> }
                  @if (s.programIds.length > 2) { <span class="badge">+{{ s.programIds.length - 2 }}</span> } }</span></div>
              </button>
            }
          </div>
        } @else {
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>Name</th><th>Programs</th><th>Phone Number</th><th>Email Address</th><th>Actions</th></tr></thead>
              <tbody>@for (s of shown(); track s.id) {
                <tr [class.sel]="sel() === s.id"><td><button class="namebtn" [attr.aria-pressed]="sel() === s.id" (click)="sel.set(s.id)"><span class="avatar avatar-sm">{{ s.name[0] }}</span><div><b>{{ s.name }}</b><div class="muted small">{{ s.designation }}</div></div></button></td>
                  <td>@if (!s.programIds.length) { <span class="badge">Untagged</span> } @else {
                    @for (p of s.programIds.slice(0, 2); track p) { <span class="badge badge-purple" style="margin-right:4px">{{ data.programName(p) }}</span> }
                    @if (s.programIds.length > 2) { <span class="badge">+{{ s.programIds.length - 2 }}</span> } }</td>
                  <td>+91 {{ s.phone }}</td><td>{{ s.email || '—' }}</td>
                  <td><button class="icon-btn" (click)="edit(s)" title="Edit"><app-icon name="edit" /></button><button class="icon-btn" (click)="remove(s.id)" title="Delete"><app-icon name="trash" /></button></td></tr>
              }</tbody>
            </table>
          </div>
        }
      </section>
      @if (current(); as s) {
        <aside class="ws-inspector">
          <div class="inspector">
            <div class="pane-head">
              <div class="ins-id"><span class="avatar avatar-lg">{{ s.name[0] }}</span><div><h3>{{ s.name }}</h3><span class="muted small">{{ s.designation }}</span></div></div>
              <button class="icon-btn" (click)="sel.set(null)" aria-label="Close"><app-icon name="close" /></button>
            </div>
            <div class="pane-body">
              <dl class="kv">
                <dt>Programs</dt><dd><span class="row wrap" style="gap:4px">@if (!s.programIds.length) { <span class="badge">Untagged</span> } @else {
                  @for (p of s.programIds; track p) { <span class="badge badge-purple">{{ data.programName(p) }}</span> } }</span></dd>
                <dt>Phone Number</dt><dd>+91 {{ s.phone }}</dd><dt>Email Address</dt><dd>{{ s.email || '—' }}</dd>
              </dl>
              <div class="ins-acts">
                <button class="btn btn-sm btn-outline" (click)="edit(s)" title="Edit"><app-icon name="edit" />Edit Staff</button>
                <button class="btn btn-sm btn-danger-soft" (click)="remove(s.id)" title="Delete"><app-icon name="trash" />Delete</button>
              </div>
            </div>
          </div>
        </aside>
      }
    </div>
    @if (formOpen()) {
      <app-modal [title]="editingId ? 'Edit Staff' : 'Add Staff'" (closed)="formOpen.set(false)">
        <div class="form-grid">
          <div class="field"><label>Name <span class="req">*</span></label><input class="input" [(ngModel)]="form.name" /></div>
          <div class="field"><label>Designation</label><select class="select" [(ngModel)]="form.designation">@for (d of ['Teacher','Administrator','Principal','Caretaker','Helper','Accountant']; track d) { <option>{{ d }}</option> }</select></div>
          <div class="field"><label>Mobile <span class="req">*</span></label><input class="input" maxlength="10" [(ngModel)]="form.phone" /></div>
          <div class="field"><label>Email</label><input class="input" type="email" [(ngModel)]="form.email" /></div>
          <div class="field full"><label>Programs</label><div class="row wrap">@for (p of data.programs(); track p.id) {
            <button class="chip" [class.active]="form.programIds.includes(p.id)" (click)="toggleProg(p.id)">{{ p.name }}</button> }</div></div>
        </div>
        <ng-container footer><button class="btn btn-outline" (click)="formOpen.set(false)">Cancel</button><button class="btn btn-primary" (click)="save()">Save</button></ng-container>
      </app-modal>
    }
  `,
})
export class StaffProfiles {
  protected readonly data = inject(DataService);
  private readonly toast = inject(ToastService);
  protected readonly q = signal('');
  protected readonly formOpen = signal(false);
  protected readonly program = signal('all');
  protected readonly mode = signal<'cards' | 'list'>('cards');
  protected readonly sel = signal<string | null>(null);
  protected editingId: string | null = null;
  protected form = { name: '', designation: 'Teacher', phone: '', email: '', programIds: [] as string[] };
  protected readonly list = computed(() => [...this.data.staff()].sort((a, b) => a.name.localeCompare(b.name)).filter((s) => s.name.toLowerCase().includes(this.q().toLowerCase())));
  protected readonly shown = computed(() => {
    const p = this.program();
    return p === 'all' ? this.list() : this.list().filter((s) => (p === 'untagged' ? !s.programIds.length : s.programIds.includes(p)));
  });
  protected readonly counts = computed(() => {
    const all = this.data.staff();
    const c: Record<string, number> = { all: all.length, untagged: all.filter((s) => !s.programIds.length).length };
    for (const p of this.data.programs()) c[p.id] = all.filter((s) => s.programIds.includes(p.id)).length;
    return c;
  });
  protected readonly current = computed(() => this.data.staff().find((s) => s.id === this.sel()));

  toggleProg(id: string) { const s = this.form.programIds; this.form.programIds = s.includes(id) ? s.filter((x) => x !== id) : [...s, id]; }
  openNew() { this.editingId = null; this.form = { name: '', designation: 'Teacher', phone: '', email: '', programIds: [] }; this.formOpen.set(true); }
  edit(s: Staff) { this.editingId = s.id; this.form = { name: s.name, designation: s.designation, phone: s.phone, email: s.email, programIds: [...s.programIds] }; this.formOpen.set(true); }
  save() {
    const f = this.form;
    if (!f.name.trim() || !/^\d{10}$/.test(f.phone)) { this.toast.error('Name and a valid 10-digit mobile are required'); return; }
    if (f.email && !/^\S+@\S+\.\S+$/.test(f.email)) { this.toast.error('Please enter a valid email'); return; }
    if (this.editingId) this.data.staff.update((l) => l.map((s) => (s.id === this.editingId ? { ...s, ...f } : s)));
    else this.data.staff.update((l) => [...l, { id: uid('s'), ...f, name: f.name.trim(), loggedIn: false }]);
    this.formOpen.set(false); this.toast.show('Staff saved');
  }
  remove(id: string) { if (confirm('Delete this staff profile?')) { this.data.staff.update((l) => l.filter((s) => s.id !== id)); this.toast.show('Staff deleted'); } }
  export() {
    downloadCsv('staff.csv', [['Name', 'Designation', 'Programs', 'Phone', 'Email'],
      ...this.list().map((s) => [s.name, s.designation, s.programIds.map((p) => this.data.programName(p)).join('; '), s.phone, s.email])]);
    this.toast.show('Staff list exported');
  }
}

/* ===================== School Profile ===================== */
@Component({
  selector: 'app-school-profile',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, FormsModule],
  styles: `
    .sec { scroll-margin-top: calc(var(--sticky-top, 72px) + 12px); }
    .hero { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; }
    .logo { width: 84px; height: 84px; border-radius: 22px; border: 1.5px dashed var(--border-strong); display: grid; place-items: center; overflow: hidden; background: var(--surface-2); font-size: 30px; font-weight: 650; color: var(--primary); flex: none; }
    .logo img { width: 100%; height: 100%; object-fit: cover; }
    .cnt { color: var(--muted); font-weight: 600; font-size: 11px; }
    .rail-logo { display: flex; align-items: center; gap: 10px; padding: 4px 6px 2px; min-width: 0; }
    .rail-logo .avatar { flex: none; overflow: hidden; }
    .rail-logo img { width: 100%; height: 100%; object-fit: cover; }
    .rail-logo b { font-size: 13.5px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    fieldset { border: 0; padding: 0; margin: 0; min-width: 0; }
    .grid2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px 16px; }
    .grid3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px 16px; }
    .grid2 .full, .grid3 .full { grid-column: 1 / -1; }
    .savebar { display: flex; justify-content: flex-end; gap: 8px; position: sticky; bottom: 84px; z-index: 5; }
    @media (max-width: 1000px) { .grid3 { grid-template-columns: 1fr 1fr; } }
    @media (max-width: 600px) { .grid2, .grid3 { grid-template-columns: minmax(0, 1fr); } }
  `,
  template: `
    <div class="ws">
      <aside class="ws-rail">
        <div class="rail-panel">
          <div class="rail-logo"><span class="avatar">@if (f.logo) { <img [src]="f.logo" alt="School logo" /> } @else { {{ f.name[0] }} }</span><b>{{ data.school().name }}</b></div>
        </div>
        <nav class="rail-panel" aria-label="Sections"><div class="rail-list">
          <button class="rail-item" [class.active]="section() === 'sp-identity'" (click)="jump('sp-identity')"><app-icon name="school" />{{ data.school().name }}</button>
          <button class="rail-item" [class.active]="section() === 'sp-contact'" (click)="jump('sp-contact')"><app-icon name="building" />Contact Information</button>
          <button class="rail-item" [class.active]="section() === 'sp-address'" (click)="jump('sp-address')"><app-icon name="pin" />SCHOOL ADDRESS</button>
        </div></nav>
      </aside>
      <section class="ws-canvas">
        <div class="card hero sec" id="sp-identity">
          <div class="logo">@if (f.logo) { <img [src]="f.logo" alt="School logo" /> } @else { {{ f.name[0] }} }</div>
          <div class="grow"><h2>{{ data.school().name }}</h2><p class="muted">{{ data.school().city }}, {{ data.school().pincode }}</p></div>
          @if (!editing()) { <button class="btn btn-primary" (click)="editing.set(true)"><app-icon name="edit" />Edit Profile</button> }
          @else { <label class="btn btn-outline" style="cursor:pointer"><app-icon name="upload" />Change Logo<input type="file" accept="image/*" hidden (change)="logo($any($event.target).files)" /></label> }
        </div>
        <div class="card sec" id="sp-contact">
          <h3 class="section-title" style="margin-bottom:16px"><app-icon name="building" />Contact Information</h3>
          <fieldset [disabled]="!editing()">
            <div class="grid2">
              <div class="field"><label>SCHOOL NAME <span class="req">*</span><span class="cnt">{{ f.name.length }}/40</span></label><input class="input" maxlength="40" [(ngModel)]="f.name" /></div>
              <div class="field"><label>REGISTERED NAME<span class="cnt">{{ f.registeredName.length }}/50</span></label><input class="input" maxlength="50" [(ngModel)]="f.registeredName" /></div>
              <div class="field"><label>PRIMARY MOBILE <span class="req">*</span><span class="cnt">{{ f.phone.length }}/10</span></label>
                <div class="row" style="gap:6px"><select class="select" style="width:110px">@for (c of codes; track $index) { <option [selected]="c[0] === 'IN'">{{ c[0] }} +{{ c[1] }}</option> }</select>
                  <input class="input" maxlength="10" [(ngModel)]="f.phone" /></div></div>
              <div class="field"><label>E-MAIL<span class="cnt">{{ f.email.length }}/50</span></label><input class="input" maxlength="50" [(ngModel)]="f.email" /></div>
              <div class="field full"><label>WEBSITE<span class="cnt">{{ f.website.length }}/100</span></label><input class="input" maxlength="100" placeholder="https://www.school.edu" [(ngModel)]="f.website" /></div>
            </div>
          </fieldset>
        </div>
        <div class="card sec" id="sp-address">
          <fieldset [disabled]="!editing()">
            <div class="grid3">
              <div class="field full"><label>SCHOOL ADDRESS<span class="cnt">{{ f.address.length }}/40</span></label><input class="input" maxlength="40" [(ngModel)]="f.address" /></div>
              <div class="field"><label>LOCALITY <span class="req">*</span><span class="cnt">{{ f.locality.length }}/20</span></label><input class="input" maxlength="20" [(ngModel)]="f.locality" /></div>
              <div class="field"><label>CITY <span class="req">*</span><span class="cnt">{{ f.city.length }}/20</span></label><input class="input" maxlength="20" [(ngModel)]="f.city" /></div>
              <div class="field"><label>STATE <span class="req">*</span><span class="cnt">{{ f.state.length }}/20</span></label><input class="input" maxlength="20" [(ngModel)]="f.state" /></div>
              <div class="field"><label>PINCODE <span class="req">*</span><span class="cnt">{{ f.pincode.length }}/10</span></label><input class="input" maxlength="10" [(ngModel)]="f.pincode" /></div>
              <div class="field"><label>COUNTRY <span class="req">*</span></label><select class="select" [(ngModel)]="f.country"><option>India</option><option>United States</option><option>United Arab Emirates</option><option>Singapore</option><option>Malaysia</option></select></div>
            </div>
          </fieldset>
        </div>
        @if (editing()) {
          <div class="savebar"><div class="toolbar-float">
            <button class="btn btn-outline" (click)="cancel()">Cancel</button><button class="btn btn-primary" (click)="save()">Save Changes</button></div></div>
        }
      </section>
    </div>
  `,
})
export class SchoolProfile {
  protected readonly data = inject(DataService);
  private readonly toast = inject(ToastService);
  protected readonly codes = COUNTRY_CODES;
  protected readonly editing = signal(false);
  protected readonly section = signal('sp-identity');
  protected f: School = { ...this.data.school() };

  protected jump(id: string) { this.section.set(id); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  async logo(files: FileList | null) {
    const file = files?.[0]; if (!file) return;
    const r = new FileReader(); r.onload = () => { this.f = { ...this.f, logo: r.result as string }; this.editing.set(true); }; r.readAsDataURL(file);
  }
  cancel() { this.f = { ...this.data.school() }; this.editing.set(false); }
  save() {
    const f = this.f;
    if (!f.name.trim() || !/^\d{10}$/.test(f.phone) || !f.locality.trim() || !f.city.trim() || !f.state.trim() || !f.pincode.trim()) {
      this.toast.error('Please fill all required fields (mobile must be 10 digits)'); return;
    }
    this.data.school.set({ ...f }); this.editing.set(false); this.toast.show('School profile updated');
  }
}

/* ===================== Driver Profiles ===================== */
@Component({
  selector: 'app-driver-profiles',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, FormsModule, Modal, Empty],
  styles: DIRECTORY_STYLES,
  template: `
    <div class="ws" [class.with-inspector]="!!current()">
      <aside class="ws-rail">
        <div class="rail-panel">
          <div class="rail-title">Call Parents</div>
          <div class="rail-list">
            <button class="rail-item" [class.active]="call() === 'all'" (click)="call.set('all')"><app-icon name="truck" />Driver Profiles<span class="count">{{ data.drivers().length }}</span></button>
            <button class="rail-item" [class.active]="call() === 'on'" (click)="call.set('on')"><app-icon name="phone" />Allowed<span class="count">{{ allowedCount() }}</span></button>
            <button class="rail-item" [class.active]="call() === 'off'" (click)="call.set('off')"><app-icon name="lock" />Not allowed<span class="count">{{ data.drivers().length - allowedCount() }}</span></button>
          </div>
        </div>
      </aside>
      <section class="ws-canvas">
        <div class="canvas-head">
          <div class="ch-title"><h2>Driver Profiles</h2></div>
          <div class="toolbar-float">
            <div class="seg" role="group" aria-label="View">
              <button [class.active]="mode() === 'cards'" [attr.aria-pressed]="mode() === 'cards'" (click)="mode.set('cards')" aria-label="Cards" title="Cards"><app-icon name="grid" /></button>
              <button [class.active]="mode() === 'list'" [attr.aria-pressed]="mode() === 'list'" (click)="mode.set('list')" aria-label="List" title="List"><app-icon name="menu" /></button>
            </div>
            <button class="btn btn-primary" (click)="formOpen.set(true)"><app-icon name="plus" />Add Driver</button>
          </div>
        </div>
        @if (mode() === 'cards') {
          <div class="card-grid" style="--card-min: 250px">
            @for (d of shown(); track d.id) {
              <div class="data-card" [class.sel]="sel() === d.id">
                <button class="namebtn who person" [attr.aria-pressed]="sel() === d.id" (click)="sel.set(d.id)">
                  <span class="avatar">{{ d.name[0] }}</span><div><div class="dc-title">{{ d.name }}</div><div class="dc-meta">{{ d.phone }}</div></div></button>
                <div class="dc-meta">{{ d.routes.length ? d.routes.join(', ') : 'No routes assigned' }}</div>
                <div class="dc-foot"><label class="check"><input type="checkbox" [checked]="d.callParents" (change)="toggleCall(d)" />{{ d.callParents ? 'Allowed' : 'Not allowed' }}</label>
                  <button class="icon-btn" (click)="remove(d.id)" title="Delete"><app-icon name="trash" /></button></div>
              </div>
            }
          </div>
        } @else {
          <div class="table-wrap">
            <table class="table"><thead><tr><th>Name</th><th>Phone Number</th><th>Call Parents</th><th>Routes</th><th>Actions</th></tr></thead>
              <tbody>@for (d of shown(); track d.id) {
                <tr [class.sel]="sel() === d.id"><td><button class="namebtn" [attr.aria-pressed]="sel() === d.id" (click)="sel.set(d.id)"><span class="avatar avatar-sm">{{ d.name[0] }}</span><b>{{ d.name }}</b></button></td><td>{{ d.phone }}</td>
                  <td><label class="check"><input type="checkbox" [checked]="d.callParents" (change)="toggleCall(d)" />{{ d.callParents ? 'Allowed' : 'Not allowed' }}</label></td>
                  <td>{{ d.routes.length ? d.routes.join(', ') : 'No routes assigned' }}</td>
                  <td><button class="icon-btn" (click)="remove(d.id)"><app-icon name="trash" /></button></td></tr>
              }</tbody></table>
          </div>
        }
        @if (!data.drivers().length) { <div class="card"><app-empty icon="truck" title="No drivers added" /></div> }
      </section>
      @if (current(); as d) {
        <aside class="ws-inspector">
          <div class="inspector">
            <div class="pane-head">
              <div class="ins-id"><span class="avatar avatar-lg">{{ d.name[0] }}</span><h3>{{ d.name }}</h3></div>
              <button class="icon-btn" (click)="sel.set(null)" aria-label="Close"><app-icon name="close" /></button>
            </div>
            <div class="pane-body">
              <dl class="kv">
                <dt>Phone Number</dt><dd>{{ d.phone }}</dd>
                <dt>License number</dt><dd>{{ d.license || '—' }}</dd>
                <dt>Routes</dt><dd>{{ d.routes.length ? d.routes.join(', ') : 'No routes assigned' }}</dd>
                <dt>Call Parents</dt><dd><label class="check"><input type="checkbox" [checked]="d.callParents" (change)="toggleCall(d)" />{{ d.callParents ? 'Allowed' : 'Not allowed' }}</label></dd>
              </dl>
              <div class="ins-acts"><button class="icon-btn" (click)="remove(d.id)" title="Delete" aria-label="Delete"><app-icon name="trash" /></button></div>
            </div>
          </div>
        </aside>
      }
    </div>
    @if (formOpen()) {
      <app-modal title="Add Driver" (closed)="formOpen.set(false)">
        <div class="field"><label>Name <span class="req">*</span></label><input class="input" [(ngModel)]="form.name" /></div>
        <div class="field"><label>Mobile <span class="req">*</span></label><input class="input" maxlength="10" [(ngModel)]="form.phone" /></div>
        <div class="field"><label>License number</label><input class="input" [(ngModel)]="form.license" /></div>
        <div class="field"><label>Routes (comma separated)</label><input class="input" [(ngModel)]="form.routes" /></div>
        <ng-container footer><button class="btn btn-outline" (click)="formOpen.set(false)">Cancel</button><button class="btn btn-primary" (click)="save()">Save</button></ng-container>
      </app-modal>
    }
  `,
})
export class DriverProfiles {
  protected readonly data = inject(DataService);
  private readonly toast = inject(ToastService);
  protected readonly formOpen = signal(false);
  protected readonly mode = signal<'cards' | 'list'>('cards');
  protected readonly call = signal<'all' | 'on' | 'off'>('all');
  protected readonly sel = signal<string | null>(null);
  protected readonly allowedCount = computed(() => this.data.drivers().filter((d) => d.callParents).length);
  protected readonly shown = computed(() => {
    const c = this.call();
    return c === 'all' ? this.data.drivers() : this.data.drivers().filter((d) => d.callParents === (c === 'on'));
  });
  protected readonly current = computed(() => this.data.drivers().find((d) => d.id === this.sel()));
  protected form = { name: '', phone: '', license: '', routes: '' };
  toggleCall(d: Driver) { this.data.drivers.update((l) => l.map((x) => (x.id === d.id ? { ...x, callParents: !x.callParents } : x))); }
  save() {
    if (!this.form.name.trim() || !/^\d{10}$/.test(this.form.phone)) { this.toast.error('Name and a valid 10-digit mobile are required'); return; }
    this.data.drivers.update((l) => [...l, { id: uid('d'), name: this.form.name.trim(), phone: this.form.phone, license: this.form.license, callParents: false,
      routes: this.form.routes.split(',').map((r) => r.trim()).filter(Boolean), loggedIn: false }]);
    this.form = { name: '', phone: '', license: '', routes: '' }; this.formOpen.set(false); this.toast.show('Driver added');
  }
  remove(id: string) { if (confirm('Delete this driver?')) this.data.drivers.update((l) => l.filter((d) => d.id !== id)); }
}

/* ===================== Deactivated / Graduated / Archived ===================== */
@Component({
  selector: 'app-status-profiles',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, DatePipe, Empty, ProgramTabs],
  styles: `
    .note { background: var(--blue-50); border-color: var(--blue-100); line-height: 1.5; font-size: 13px; color: var(--text-2); padding: 12px 14px; }
    .pick { display: flex; align-items: center; gap: 10px; min-width: 0; }
    .pick input { width: 16px; height: 16px; flex: none; }
    .pick .dc-title { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .kv { font-size: 12.5px; gap: 4px 12px; }
  `,
  template: `
    <div class="ws">
      <aside class="ws-rail">
        @if (status() === 'graduated') {
          <div class="rail-panel note"><p><b>Note:</b> This feature displays all graduated child profiles. Use Bulk Actions to export selected profiles, or use the action button on each profile to restore it.</p></div>
        }
        <app-program-tabs vertical includeAll includeUntagged [counts]="counts()" [(value)]="program" />
      </aside>
      <section class="ws-canvas">
        <div class="canvas-head"><div class="ch-title"><h2>{{ title() }}</h2></div>
          @if (list().length) { <div class="toolbar-float"><button class="btn btn-outline" (click)="export()"><app-icon name="download" />Actions</button></div> }</div>
        @if (list().length) {
          <div class="card-grid" style="--card-min: 250px">
            @for (c of shown(); track c.id) {
              <div class="data-card" [class.sel]="picked().has(c.id)">
                <label class="pick"><input type="checkbox" [checked]="picked().has(c.id)" (change)="togglePick(c.id)" [attr.aria-label]="'Child Name ' + c.name" />
                  <span class="avatar avatar-sm">{{ c.name[0] }}</span><span class="dc-title">{{ c.name }}</span></label>
                <dl class="kv">
                  <dt>Gender</dt><dd>{{ c.gender }}</dd>
                  <dt>{{ status() === 'graduated' ? 'Graduated From' : 'Program' }}</dt><dd>{{ status() === 'graduated' ? c.graduatedFrom : data.programName(c.programId) }}</dd>
                  <dt>{{ status() === 'graduated' ? 'Graduated Date' : 'Date' }}</dt><dd>{{ (status() === 'graduated' ? c.graduatedOn : c.deactivatedOn) | date: 'd MMM y' }}</dd>
                </dl>
                <div class="dc-foot" style="justify-content:flex-end"><button class="btn btn-sm btn-success-soft" (click)="restore(c)"><app-icon name="undo" />Restore</button></div>
              </div>
            }
          </div>
          @if (!shown().length) { <div class="card"><app-empty [icon]="status() === 'archived' ? 'archive' : 'users'" [title]="emptyTitle()" /></div> }
          @if (pickedList().length) {
            <div class="action-bar" role="region" aria-label="Bulk Actions">
              <span class="ab-count">{{ pickedList().length }} selected</span>
              <button class="btn btn-sm btn-outline" (click)="export()"><app-icon name="download" />Actions</button>
              <button class="btn btn-sm btn-primary" (click)="restorePicked()"><app-icon name="undo" />Restore</button>
            </div>
          }
        } @else {
          <div class="card"><app-empty [icon]="status() === 'archived' ? 'archive' : 'users'" [title]="emptyTitle()" [text]="emptyText()" /></div>
        }
      </section>
    </div>
  `,
})
export class StatusProfiles {
  protected readonly data = inject(DataService);
  private readonly toast = inject(ToastService);
  readonly status = input.required<'deactivated' | 'graduated' | 'archived'>();
  protected readonly program = signal('all');
  protected readonly picked = signal<ReadonlySet<string>>(new Set());
  protected readonly list = computed(() => this.data.children().filter((c) => c.status === this.status()));
  protected readonly shown = computed(() => {
    const p = this.program();
    return p === 'all' ? this.list() : this.list().filter((c) => c.programId === (p === 'untagged' ? null : p));
  });
  protected readonly counts = computed(() => {
    const l = this.list();
    const c: Record<string, number> = { all: l.length, untagged: l.filter((x) => !x.programId).length };
    for (const p of this.data.programs()) c[p.id] = l.filter((x) => x.programId === p.id).length;
    return c;
  });
  protected readonly pickedList = computed(() => this.list().filter((c) => this.picked().has(c.id)));
  protected readonly title = computed(() => ({ deactivated: 'Deactivated Profiles', graduated: 'Graduated Profiles', archived: 'Archived Data' })[this.status()]);
  protected readonly emptyTitle = computed(() => this.status() === 'archived' ? 'Archived children profiles will be shown here' : `No ${this.status()} profiles`);
  protected readonly emptyText = computed(() => this.status() === 'archived'
    ? "To archive children, go to Children Profiles and use the 'Archive' option on each child" : 'Profiles will appear here when their status changes.');
  protected togglePick(id: string) { this.picked.update((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; }); }
  protected restorePicked() { for (const c of this.pickedList()) this.restore(c); this.picked.set(new Set()); }
  restore(c: Child) {
    this.data.children.update((l) => l.map((x) => (x.id === c.id ? { ...x, status: 'active' } : x)));
    this.toast.show(`${c.name} restored`);
  }
  export() {
    downloadCsv(`${this.status()}-profiles.csv`, [['Name', 'Gender', 'Program', 'Date'], ...this.list().map((c) => [c.name, c.gender, c.graduatedFrom ?? this.data.programName(c.programId), c.graduatedOn ?? c.deactivatedOn ?? ''])]);
  }
}
