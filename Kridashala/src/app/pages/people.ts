import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MediaUrlPipe } from '../core/api';
import { DatePipe } from '@angular/common';
import { Icon } from '../shared/icon';
import { Empty, ProgramTabs } from '../shared/ui';
import { DataService } from '../core/data.service';
import { ToastService } from '../core/toast.service';

interface InviteRow { id: string; name: string; sub: string; phone: string; extra: string; loggedIn: boolean; lastActive?: string; }

/* ===================== Invites ===================== */
@Component({
  selector: 'app-invites',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, FormsModule, DatePipe, Empty, ProgramTabs],
  styles: `
    .note { background: var(--marigold-50); border: 1px solid var(--amber-100); border-radius: var(--radius); padding: 10px 14px; color: var(--text-2); font-size: 13px; line-height: 1.6; }
    .who { display: flex; align-items: center; gap: 12px; min-width: 0; }
    .who small { display: block; }
    .dc-meta app-icon { width: 13px; height: 13px; vertical-align: -2px; margin-right: 4px; }
    .canvas-head .search { flex: 1 1 260px; max-width: 360px; }
  `,
  template: `
    <div class="ws">
      <aside class="ws-rail">
        @if (kind() === 'parent') { <app-program-tabs vertical includeAll [(value)]="program" /> }
        <div class="rail-panel">
          <div class="rail-title">Filter by :</div>
          <div class="rail-list">
            @for (f of filters; track f) {
              <button class="rail-item" [class.active]="filter() === f" [attr.aria-pressed]="filter() === f" (click)="filter.set(f)">
                <app-icon [name]="f === 'All' ? 'users' : f === 'Logged In' ? 'checkCircle' : 'userX'" />{{ f }}<span class="count">{{ filterCounts()[f] }}</span>
              </button>
            }
          </div>
        </div>
        <div class="rail-panel">
          <dl class="kv" style="padding:6px 8px">
            @if (kind() === 'parent') { <dt>Total Students</dt><dd>{{ students() }}</dd> }
            <dt>Total {{ noun() }}s</dt><dd>{{ rows().length }}</dd>
            <dt>Logged In</dt><dd>{{ loggedIn() }}</dd>
            <dt>{{ kind() === 'parent' ? 'Not Logged In' : 'Never Logged In' }}</dt><dd>{{ rows().length - loggedIn() }}</dd>
          </dl>
        </div>
        <div class="note"><b>NOTE</b><br>Invite- For {{ noun().toLowerCase() }}s who haven't logged in yet.<br>Re-Invite- For {{ noun().toLowerCase() }}s who have logged in before.</div>
      </aside>
      <section class="ws-canvas">
        <div class="canvas-head">
          <div class="search"><app-icon name="search" /><input class="input" placeholder="Search" aria-label="Search" [ngModel]="q()" (ngModelChange)="q.set($event)" /></div>
          <div class="toolbar-float">
            <button class="btn btn-primary" (click)="bulk(false)"><app-icon name="send" />Invite All</button>
            <button class="btn btn-outline-primary" (click)="bulk(true)"><app-icon name="refresh" />Re-Invite All</button>
          </div>
        </div>
        <div class="card-grid" style="--card-min: 280px">
          @for (r of shown(); track r.id) {
            <div class="data-card">
              <div class="dc-head">
                <div class="who"><span class="avatar">{{ r.name[0] }}</span><div><b class="dc-title">{{ r.name }}</b><small class="muted">{{ r.sub }}</small></div></div>
              </div>
              <div class="dc-meta">
                <span><app-icon name="phone" />+91 {{ r.phone }}</span>
                <span>{{ r.extra }}</span>
              </div>
              <div class="dc-foot">
                <span class="muted small">@if (r.lastActive) { Last Active : {{ r.lastActive | date: 'd MMM y, hh:mm a' }} } @else { Never logged in }</span>
                <button class="btn btn-sm" [class.btn-primary]="!r.loggedIn" [class.btn-outline-primary]="r.loggedIn" (click)="invite(r)">{{ r.loggedIn ? 'Re-Invite' : 'Invite' }}</button>
              </div>
            </div>
          } @empty { <app-empty icon="mail" title="Nobody to show" text="Try another filter." /> }
        </div>
      </section>
    </div>
  `,
})
export class Invites {
  private readonly data = inject(DataService);
  private readonly toast = inject(ToastService);
  readonly kind = input.required<'parent' | 'staff' | 'driver'>();
  protected readonly program = signal('all');
  protected readonly filter = signal('All');
  protected readonly q = signal('');
  protected readonly noun = computed(() => ({ parent: 'Parent', staff: 'Staff', driver: 'Driver' })[this.kind()]);

  private readonly kids = computed(() => this.program() === 'all' ? this.data.activeChildren() : this.data.childrenIn(this.program()));
  protected readonly students = computed(() => this.kids().length);
  protected readonly rows = computed<InviteRow[]>(() => {
    switch (this.kind()) {
      case 'parent': return this.kids().map((c) => ({ id: c.id, name: c.name, sub: `${c.parentName} · Primary contact · ${c.parentRelation}`, phone: c.parentPhone, extra: this.data.programName(c.programId), loggedIn: c.parentLoggedIn }));
      case 'staff': return this.data.staff().map((s) => ({ id: s.id, name: s.name, sub: s.designation, phone: s.phone, extra: s.email || 'No email', loggedIn: s.loggedIn, lastActive: s.lastActive }));
      default: return this.data.drivers().map((d) => ({ id: d.id, name: d.name, sub: 'Driver', phone: d.phone, extra: d.license, loggedIn: d.loggedIn, lastActive: d.lastActive }));
    }
  });
  protected readonly loggedIn = computed(() => this.rows().filter((r) => r.loggedIn).length);
  protected readonly filters = ['All', 'Logged In', 'Not Logged In'];
  protected readonly filterCounts = computed<Record<string, number>>(() => ({ 'All': this.rows().length, 'Logged In': this.loggedIn(), 'Not Logged In': this.rows().length - this.loggedIn() }));
  protected readonly shown = computed(() => this.rows().filter((r) =>
    (this.filter() === 'All' || (this.filter() === 'Logged In') === r.loggedIn) && r.name.toLowerCase().includes(this.q().toLowerCase())));

  async invite(r: InviteRow) {
    const msg = await this.data.sendInvite(this.kind(), r.id);
    if (msg) this.toast.show(msg);
  }
  async bulk(re: boolean) {
    const msg = await this.data.sendBulkInvites(this.kind(), re);
    if (msg) this.toast.show(msg);
  }
}

/* ===================== ID Cards ===================== */
@Component({
  selector: 'app-id-cards',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, FormsModule, DatePipe, MediaUrlPipe],
  styles: `
    .tpls { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 20px; }
    .idc { position: relative; width: 100%; max-width: 300px; margin: 0 auto; background: #fff; color: #26364a; --muted: #586b80; --border: #d7e7f2; border-radius: 22px; overflow: hidden; box-shadow: var(--shadow); border: 2px solid transparent; cursor: pointer; transition: transform var(--dur) var(--ease-out), box-shadow var(--dur); }
    .idc:hover { transform: translateY(-2px); box-shadow: var(--shadow-lg); }
    .idc.sel { border-color: var(--green); }
    .idc .check { position: absolute; top: 10px; right: 10px; width: 28px; height: 28px; border-radius: 11px; background: #0277bd; color: #fff; display: grid; place-items: center; z-index: 2; }
    .idc .check app-icon { width: 16px; height: 16px; }
    .band { padding: 18px 18px 54px; color: #fff; display: flex; gap: 12px; align-items: center; }
    .band .sl { width: 42px; height: 42px; border-radius: 14px; background: rgba(255,255,255,.22); display: grid; place-items: center; overflow: hidden; }
    .band .sl img { width: 100%; height: 100%; object-fit: contain; }
    .band .sl:has(img) { width: 120px; flex: none; padding: 4px 8px; background: #fff; }
    .band b { font-size: 16px; display: block; } .band small { opacity: .85; font-size: 12px; }
    .pic { width: 84px; height: 84px; border-radius: 50%; background: #fff; margin: -44px auto 0; display: grid; place-items: center; box-shadow: 0 0 0 4px #fff, var(--shadow-sm); position: relative; }
    .pic span { width: 70px; height: 70px; border-radius: 50%; display: grid; place-items: center; font-size: 28px; font-weight: 650; }
    .who { text-align: center; padding: 10px 16px 6px; } .who b { display: block; font-size: 16px; } .who small { color: var(--muted); }
    .rows { padding: 8px 18px 18px; font-size: 12px; } .rows div { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px dashed var(--border); }
    .rows span:first-child { color: var(--muted); }
    .t0 .band { background: #0277bd; } .t0 .pic span { background: #e1f5fe; color: #075985; }
    .t1 .band { background: #ff8a65; color: #4e2a1b; } .t1 .pic span { background: #fff3ee; color: #9c3d20; }
    .t2 .band { background: #ffd54f; color: #463100; } .t2 .pic span { background: #fff8df; color: #624900; }
    .print-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 20px; }
    .tpls { grid-template-columns: 1fr; gap: 12px; padding: 4px; }
    .tpls .idc:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
    .rail-panel .seg { margin: 0 4px 10px; }
    .rail-panel .section-title { padding: 6px 8px 8px; font-size: 14px; }
    .school .kv { padding: 0 8px 8px; font-size: 13px; } .school dd { word-break: break-word; }
    .school .muted.small { display: block; padding: 0 8px 6px; }
    .stage { background: var(--surface-3); border: 1px solid var(--border-2); border-radius: var(--radius-xl); padding: 24px; min-height: 320px; }
  `,
  template: `
    <div class="ws">
      <aside class="ws-rail">
        <div class="rail-panel">
          <h3 class="section-title"><app-icon name="idcard" />ID Card Template</h3>
          <div class="seg">@for (t of ['Templates', 'Customize']; track t) { <button [class.active]="tab() === t" (click)="tab.set(t)">{{ t }}</button> }</div>
          @if (tab() === 'Templates') {
            <div class="tpls">
              @for (t of [0, 1, 2]; track t) {
                <div class="idc" [class]="'t' + t" [class.sel]="tpl() === t" role="button" tabindex="0" [attr.aria-pressed]="tpl() === t"
                  (click)="tpl.set(t)" (keydown.enter)="tpl.set(t)" (keydown.space)="$event.preventDefault(); tpl.set(t)">
                @if (tpl() === t) { <span class="check"><app-icon name="check" /></span> }
                <div class="band"><span class="sl"><app-icon name="building" /></span><div><b>School Name</b><small>{{ kind() === 'child' ? 'Address' : 'Locality, City' }}</small></div></div>
                <div class="pic"><span><app-icon name="user" /></span></div>
                <div class="who"><b>{{ kind() === 'child' ? 'Child Name' : 'Staff Name' }}</b><small>{{ kind() === 'child' ? 'Program' : 'Designation' }}</small></div>
                <div class="rows"><div><span>Date of Birth</span><span>--</span></div><div><span>Blood Group</span><span>--</span></div>
                  <div><span>{{ kind() === 'child' ? 'Reg ID' : 'Contact' }}</span><span>--</span></div></div>
              </div>
            }
          </div>
        } @else {
          <div class="rail-fields">
            <div class="field"><label>Header text</label><input class="input" [(ngModel)]="header" /></div>
            <div class="field"><label>Valid till</label><input class="input" type="date" [(ngModel)]="validTill" /></div>
            <label class="check"><input type="checkbox" [(ngModel)]="showBlood" />Show blood group</label>
            <label class="check"><input type="checkbox" [(ngModel)]="showDob" />Show date of birth</label>
          </div>
        }
        </div>
        <div class="rail-panel school">
          <h3 class="section-title"><app-icon name="building" />School Profile</h3>
          <dl class="kv">
            <dt>Name:</dt><dd>{{ school().name }}</dd>
            <dt>Phone:</dt><dd>+91 {{ school().phone }}</dd>
            <dt>Address:</dt><dd>{{ school().address }}, {{ school().locality }}, {{ school().city }}</dd>
          </dl>
          <span class="muted small">Edit details under Profiles → School Profile</span>
        </div>
      </aside>
      <section class="ws-canvas">
        <div class="canvas-head">
          <div class="ch-title"><h2>Generate cards</h2></div>
          <div class="toolbar-float">
            @if (kind() === 'child') {
              <select class="select" style="width:200px" aria-label="Program" [ngModel]="program()" (ngModelChange)="program.set($event)">@for (p of data.programs(); track p.id) { <option [value]="p.id">{{ p.name }}</option> }</select>
            }
            <button class="btn btn-primary" (click)="print()"><app-icon name="download" />Print / Save PDF</button>
          </div>
        </div>
        <div class="stage">
        <div class="print-grid print-area">
          @for (p of people(); track p.id) {
            <div class="idc" [class]="'t' + tpl()">
              <div class="band"><span class="sl">@if (school().logo; as logo) { <img [src]="logo | mediaUrl" alt="" /> } @else { <app-icon name="building" /> }</span>
                <div><b>{{ header || school().name }}</b><small>{{ school().locality }}, {{ school().city }}</small></div></div>
              <div class="pic"><span>{{ p.name[0] }}</span></div>
              <div class="who"><b>{{ p.name }}</b><small>{{ p.sub }}</small></div>
              <div class="rows">
                @if (showDob) { <div><span>Date of Birth</span><span>{{ p.dob ? (p.dob | date: 'd MMM y') : '--' }}</span></div> }
                @if (showBlood) { <div><span>Blood Group</span><span>{{ p.blood || '--' }}</span></div> }
                <div><span>{{ kind() === 'child' ? 'Reg ID' : 'Contact' }}</span><span>{{ p.ref }}</span></div>
                @if (validTill) { <div><span>Valid till</span><span>{{ validTill | date: 'd MMM y' }}</span></div> }
              </div>
            </div>
          }
        </div>
        </div>
      </section>
    </div>
  `,
})
export class IdCards {
  protected readonly data = inject(DataService);
  readonly kind = input.required<'child' | 'staff'>();
  protected readonly school = this.data.school;
  protected readonly tab = signal('Templates');
  protected readonly tpl = signal(0);
  protected readonly program = signal(this.data.programs()[0]?.id ?? '');
  protected header = ''; protected validTill = ''; protected showBlood = true; protected showDob = true;

  protected readonly people = computed(() => this.kind() === 'child'
    ? this.data.childrenIn(this.program()).map((c) => ({ id: c.id, name: c.name, sub: this.data.programName(c.programId), dob: c.dob, blood: c.bloodGroup, ref: c.regId }))
    : this.data.staff().map((s) => ({ id: s.id, name: s.name, sub: s.designation, dob: '', blood: '', ref: `+91 ${s.phone}` })));

  print() { window.print(); }
}
