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
    .progs { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 16px; }
    .prog { background: var(--surface); border-radius: 18px; border: 1px solid var(--border-2); box-shadow: var(--shadow-sm); padding: 18px; display: flex; flex-direction: column; gap: 14px; }
    .prog h3 { font-size: 17px; }
    .nums { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .nums div { background: var(--surface-2); border-radius: 12px; padding: 10px 12px; }
    .nums b { font-size: 22px; display: block; }
    .prog.untagged { border-style: dashed; }
  `,
  template: `
    <div class="page">
      <div class="stats">
        <div class="stat purple"><div class="stat-label">Total Programs</div><div class="stat-value">{{ data.programs().length + 1 }}</div><span class="stat-icon"><app-icon name="layers" /></span></div>
        <div class="stat blue"><div class="stat-label">Total Staff</div><div class="stat-value">{{ data.staff().length }}</div><span class="stat-icon"><app-icon name="users" /></span></div>
        <div class="stat green"><div class="stat-label">Total Children</div><div class="stat-value">{{ data.activeChildren().length }}</div><span class="stat-icon"><app-icon name="baby" /></span></div>
      </div>
      <div class="row" style="justify-content:flex-end"><button class="btn btn-primary" (click)="openNew()"><app-icon name="plus" />Add Program</button></div>
      <div class="progs">
        @for (p of data.programs(); track p.id) {
          <div class="prog">
            <div class="row between"><h3>{{ p.name }}</h3>
              <span class="row" style="gap:2px"><button class="icon-btn" (click)="edit(p.id, p.name)" title="Rename"><app-icon name="edit" /></button>
                <button class="icon-btn" (click)="remove(p.id)" title="Delete"><app-icon name="trash" /></button></span></div>
            <div class="nums"><div><b>{{ data.staffIn(p.id).length }}</b><span class="muted">staff</span></div><div><b>{{ data.childrenIn(p.id).length }}</b><span class="muted">children</span></div></div>
          </div>
        }
        <div class="prog untagged"><h3>untagged</h3>
          <div class="nums"><div><b>{{ untaggedStaff() }}</b><span class="muted">staff</span></div><div><b>{{ data.childrenIn(null).length }}</b><span class="muted">children</span></div></div></div>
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

/* ===================== Children Profiles ===================== */
@Component({
  selector: 'app-children-profiles',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, FormsModule, Modal, ProgramTabs, Empty, DatePipe],
  styles: `
    .kids { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 14px; }
    .kid { background: var(--surface); border: 1px solid var(--border-2); border-radius: 16px; padding: 18px 14px; display: flex; flex-direction: column; align-items: center; gap: 8px; text-align: center; transition: all .15s; }
    .kid:hover { border-color: var(--border-strong); box-shadow: var(--shadow-sm); transform: translateY(-1px); }
    .kid .avatar { width: 56px; height: 56px; font-size: 20px; }
    .dl { display: grid; grid-template-columns: 140px 1fr; gap: 8px 12px; } .dl dt { color: var(--muted); } .dl dd { margin: 0; font-weight: 700; }
  `,
  template: `
    <div class="page">
      <div class="card"><app-program-tabs includeAll includeUntagged [counts]="counts()" [(value)]="program" /></div>
      <div class="card">
        <div class="row between wrap" style="margin-bottom:16px">
          <div class="search" style="width:280px"><app-icon name="search" /><input class="input" placeholder="Search by child name" [ngModel]="q()" (ngModelChange)="q.set($event)" /></div>
          <div class="row"><button class="btn btn-outline" (click)="report()"><app-icon name="file" />Admission Reports</button>
            <button class="btn btn-primary" (click)="openNew()"><app-icon name="plus" />Add Child</button></div>
        </div>
        <div class="kids">
          @for (c of list(); track c.id) {
            <button class="kid" (click)="view.set(c.id)"><span class="avatar">{{ c.name[0] }}</span><b>{{ c.name }}</b>
              <span class="badge badge-purple">{{ data.programName(c.programId) }}</span><span class="muted small">{{ c.regId }}</span></button>
          }
        </div>
        @if (!list().length) { <app-empty icon="baby" title="No children found" text="Add a child or try another program." /> }
      </div>
    </div>
    @if (current(); as c) {
      <app-modal [title]="c.name" (closed)="view.set(null)">
        <div class="row"><span class="avatar avatar-lg">{{ c.name[0] }}</span><div><h3>{{ c.name }}</h3><span class="muted">{{ c.regId }} · {{ data.programName(c.programId) }}</span></div></div>
        <dl class="dl">
          <dt>Gender</dt><dd>{{ c.gender }}</dd><dt>Date of birth</dt><dd>{{ c.dob | date: 'd MMM y' }}</dd><dt>Blood group</dt><dd>{{ c.bloodGroup }}</dd>
          <dt>Primary contact</dt><dd>{{ c.parentName }} ({{ c.parentRelation }})</dd><dt>Phone</dt><dd>+91 {{ c.parentPhone }}</dd>
        </dl>
        <div class="field"><label>Move to program</label><select class="select" [ngModel]="c.programId ?? ''" (ngModelChange)="move(c.id, $event)">
          <option value="">untagged</option>@for (p of data.programs(); track p.id) { <option [value]="p.id">{{ p.name }}</option> }</select></div>
        <ng-container footer>
          <button class="btn btn-outline" (click)="setStatus(c, 'archived')"><app-icon name="archive" />Archive</button>
          <button class="btn btn-outline" (click)="setStatus(c, 'graduated')"><app-icon name="grad" />Graduate</button>
          <button class="btn btn-danger-soft" (click)="setStatus(c, 'deactivated')"><app-icon name="userX" />Deactivate</button>
        </ng-container>
      </app-modal>
    }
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
  imports: [Icon, FormsModule, Modal],
  template: `
    <div class="page">
      <div class="page-head"><h1 class="page-title">Staff Profiles</h1>
        <div class="row"><button class="btn btn-outline" (click)="export()"><app-icon name="download" />Actions</button>
          <button class="btn btn-primary" (click)="openNew()"><app-icon name="plus" />Add Staff</button></div></div>
      <div class="card"><div class="search" style="max-width:320px"><app-icon name="search" /><input class="input" placeholder="Search staff" [ngModel]="q()" (ngModelChange)="q.set($event)" /></div></div>
      <div class="table-wrap">
        <table class="table">
          <thead><tr><th>Name</th><th>Programs</th><th>Phone Number</th><th>Email Address</th><th>Actions</th></tr></thead>
          <tbody>@for (s of list(); track s.id) {
            <tr><td><div class="row"><span class="avatar avatar-sm">{{ s.name[0] }}</span><div><b>{{ s.name }}</b><div class="muted small">{{ s.designation }}</div></div></div></td>
              <td>@if (!s.programIds.length) { <span class="badge">Untagged</span> } @else {
                @for (p of s.programIds.slice(0, 2); track p) { <span class="badge badge-purple" style="margin-right:4px">{{ data.programName(p) }}</span> }
                @if (s.programIds.length > 2) { <span class="badge">+{{ s.programIds.length - 2 }}</span> } }</td>
              <td>+91 {{ s.phone }}</td><td>{{ s.email || '—' }}</td>
              <td><button class="icon-btn" (click)="edit(s)" title="Edit"><app-icon name="edit" /></button><button class="icon-btn" (click)="remove(s.id)" title="Delete"><app-icon name="trash" /></button></td></tr>
          }</tbody>
        </table>
      </div>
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
  protected editingId: string | null = null;
  protected form = { name: '', designation: 'Teacher', phone: '', email: '', programIds: [] as string[] };
  protected readonly list = computed(() => [...this.data.staff()].sort((a, b) => a.name.localeCompare(b.name)).filter((s) => s.name.toLowerCase().includes(this.q().toLowerCase())));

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
    .hero { display: flex; align-items: center; gap: 18px; }
    .logo { width: 84px; height: 84px; border-radius: 22px; border: 1.5px dashed var(--border-strong); display: grid; place-items: center; overflow: hidden; background: var(--surface-2); font-size: 30px; font-weight: 650; color: var(--primary); }
    .logo img { width: 100%; height: 100%; object-fit: cover; }
    .cnt { color: var(--muted); font-weight: 600; font-size: 11px; }
    .grid3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; }
    .grid5 { display: grid; grid-template-columns: repeat(5, 1fr); gap: 14px; }
    @media (max-width: 1000px) { .grid3, .grid5 { grid-template-columns: 1fr 1fr; } }
  `,
  template: `
    <div class="page">
      <div class="card hero">
        <div class="logo">@if (f.logo) { <img [src]="f.logo" alt="School logo" /> } @else { {{ f.name[0] }} }</div>
        <div class="grow"><h2>{{ data.school().name }}</h2><p class="muted">{{ data.school().city }}, {{ data.school().pincode }}</p></div>
        @if (!editing()) { <button class="btn btn-primary" (click)="editing.set(true)"><app-icon name="edit" />Edit Profile</button> }
        @else { <label class="btn btn-outline" style="cursor:pointer"><app-icon name="upload" />Change Logo<input type="file" accept="image/*" hidden (change)="logo($any($event.target).files)" /></label> }
      </div>
      <div class="card">
        <h3 class="section-title" style="margin-bottom:16px"><app-icon name="building" />Contact Information</h3>
        <fieldset [disabled]="!editing()" style="border:0;padding:0;margin:0;display:flex;flex-direction:column;gap:14px">
          <div class="grid3">
            <div class="field"><label>SCHOOL NAME <span class="req">*</span><span class="cnt">{{ f.name.length }}/40</span></label><input class="input" maxlength="40" [(ngModel)]="f.name" /></div>
            <div class="field"><label>REGISTERED NAME<span class="cnt">{{ f.registeredName.length }}/50</span></label><input class="input" maxlength="50" [(ngModel)]="f.registeredName" /></div>
            <div class="field"><label>PRIMARY MOBILE <span class="req">*</span><span class="cnt">{{ f.phone.length }}/10</span></label>
              <div class="row" style="gap:6px"><select class="select" style="width:110px">@for (c of codes; track $index) { <option [selected]="c[0] === 'IN'">{{ c[0] }} +{{ c[1] }}</option> }</select>
                <input class="input" maxlength="10" [(ngModel)]="f.phone" /></div></div>
            <div class="field"><label>E-MAIL<span class="cnt">{{ f.email.length }}/50</span></label><input class="input" maxlength="50" [(ngModel)]="f.email" /></div>
            <div class="field"><label>WEBSITE<span class="cnt">{{ f.website.length }}/100</span></label><input class="input" maxlength="100" placeholder="https://www.school.edu" [(ngModel)]="f.website" /></div>
            <div class="field"><label>SCHOOL ADDRESS<span class="cnt">{{ f.address.length }}/40</span></label><input class="input" maxlength="40" [(ngModel)]="f.address" /></div>
          </div>
          <div class="grid5">
            <div class="field"><label>LOCALITY <span class="req">*</span><span class="cnt">{{ f.locality.length }}/20</span></label><input class="input" maxlength="20" [(ngModel)]="f.locality" /></div>
            <div class="field"><label>CITY <span class="req">*</span><span class="cnt">{{ f.city.length }}/20</span></label><input class="input" maxlength="20" [(ngModel)]="f.city" /></div>
            <div class="field"><label>STATE <span class="req">*</span><span class="cnt">{{ f.state.length }}/20</span></label><input class="input" maxlength="20" [(ngModel)]="f.state" /></div>
            <div class="field"><label>PINCODE <span class="req">*</span><span class="cnt">{{ f.pincode.length }}/10</span></label><input class="input" maxlength="10" [(ngModel)]="f.pincode" /></div>
            <div class="field"><label>COUNTRY <span class="req">*</span></label><select class="select" [(ngModel)]="f.country"><option>India</option><option>United States</option><option>United Arab Emirates</option><option>Singapore</option><option>Malaysia</option></select></div>
          </div>
        </fieldset>
        @if (editing()) {
          <div class="row" style="justify-content:flex-end;margin-top:16px">
            <button class="btn btn-outline" (click)="cancel()">Cancel</button><button class="btn btn-primary" (click)="save()">Save Changes</button></div>
        }
      </div>
    </div>
  `,
})
export class SchoolProfile {
  protected readonly data = inject(DataService);
  private readonly toast = inject(ToastService);
  protected readonly codes = COUNTRY_CODES;
  protected readonly editing = signal(false);
  protected f: School = { ...this.data.school() };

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
  template: `
    <div class="page">
      <div class="page-head"><h1 class="page-title">Driver Profiles</h1><button class="btn btn-primary" (click)="formOpen.set(true)"><app-icon name="plus" />Add Driver</button></div>
      <div class="table-wrap">
        <table class="table"><thead><tr><th>Name</th><th>Phone Number</th><th>Call Parents</th><th>Routes</th><th>Actions</th></tr></thead>
          <tbody>@for (d of data.drivers(); track d.id) {
            <tr><td><div class="row"><span class="avatar avatar-sm">{{ d.name[0] }}</span><b>{{ d.name }}</b></div></td><td>{{ d.phone }}</td>
              <td><label class="check"><input type="checkbox" [checked]="d.callParents" (change)="toggleCall(d)" />{{ d.callParents ? 'Allowed' : 'Not allowed' }}</label></td>
              <td>{{ d.routes.length ? d.routes.join(', ') : 'No routes assigned' }}</td>
              <td><button class="icon-btn" (click)="remove(d.id)"><app-icon name="trash" /></button></td></tr>
          }</tbody></table>
        @if (!data.drivers().length) { <app-empty icon="truck" title="No drivers added" /> }
      </div>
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
  imports: [Icon, DatePipe, Empty],
  template: `
    <div class="page">
      @if (status() === 'graduated') {
        <div class="card" style="background:var(--blue-50);border-color:var(--blue-100)"><p><b>Note:</b> This feature displays all graduated child profiles. Use Bulk Actions to export selected profiles, or use the action button on each profile to restore it.</p></div>
      }
      <div class="page-head"><h1 class="page-title">{{ title() }}</h1>
        @if (list().length) { <button class="btn btn-outline" (click)="export()"><app-icon name="download" />Actions</button> }</div>
      @if (list().length) {
        <div class="table-wrap"><table class="table">
          <thead><tr><th>Child Name</th><th>Gender</th><th>{{ status() === 'graduated' ? 'Graduated From' : 'Program' }}</th><th>{{ status() === 'graduated' ? 'Graduated Date' : 'Date' }}</th><th>Actions</th></tr></thead>
          <tbody>@for (c of list(); track c.id) {
            <tr><td><div class="row"><span class="avatar avatar-sm">{{ c.name[0] }}</span><b>{{ c.name }}</b></div></td><td>{{ c.gender }}</td>
              <td>{{ status() === 'graduated' ? c.graduatedFrom : data.programName(c.programId) }}</td>
              <td>{{ (status() === 'graduated' ? c.graduatedOn : c.deactivatedOn) | date: 'd MMM y' }}</td>
              <td><button class="btn btn-sm btn-success-soft" (click)="restore(c)"><app-icon name="undo" />Restore</button></td></tr>
          }</tbody></table></div>
      } @else {
        <div class="card"><app-empty [icon]="status() === 'archived' ? 'archive' : 'users'" [title]="emptyTitle()" [text]="emptyText()" /></div>
      }
    </div>
  `,
})
export class StatusProfiles {
  protected readonly data = inject(DataService);
  private readonly toast = inject(ToastService);
  readonly status = input.required<'deactivated' | 'graduated' | 'archived'>();
  protected readonly list = computed(() => this.data.children().filter((c) => c.status === this.status()));
  protected readonly title = computed(() => ({ deactivated: 'Deactivated Profiles', graduated: 'Graduated Profiles', archived: 'Archived Data' })[this.status()]);
  protected readonly emptyTitle = computed(() => this.status() === 'archived' ? 'Archived children profiles will be shown here' : `No ${this.status()} profiles`);
  protected readonly emptyText = computed(() => this.status() === 'archived'
    ? "To archive children, go to Children Profiles and use the 'Archive' option on each child" : 'Profiles will appear here when their status changes.');
  restore(c: Child) {
    this.data.children.update((l) => l.map((x) => (x.id === c.id ? { ...x, status: 'active' } : x)));
    this.toast.show(`${c.name} restored`);
  }
  export() {
    downloadCsv(`${this.status()}-profiles.csv`, [['Name', 'Gender', 'Program', 'Date'], ...this.list().map((c) => [c.name, c.gender, c.graduatedFrom ?? this.data.programName(c.programId), c.graduatedOn ?? c.deactivatedOn ?? ''])]);
  }
}
