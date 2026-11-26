import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { Icon } from '../shared/icon';
import { Empty, ProgramTabs } from '../shared/ui';
import { DataService, todayIso } from '../core/data.service';
import { ActivityLog } from '../core/models';

const TYPE_STYLE: Record<string, { icon: string; color: string; bg: string }> = {
  Attendance: { icon: 'attendance', color: 'var(--blue)', bg: 'var(--blue-50)' },
  Food: { icon: 'food', color: 'var(--amber)', bg: 'var(--amber-50)' },
  Sleep: { icon: 'moon', color: 'var(--slate)', bg: 'var(--slate-50)' },
  'Play and Learn': { icon: 'puzzle', color: 'var(--green)', bg: 'var(--green-50)' },
  Star: { icon: 'star', color: 'var(--marigold-ink)', bg: 'var(--marigold-50)' },
  Diary: { icon: 'book', color: 'var(--primary)', bg: 'var(--primary-50)' },
  Health: { icon: 'heart', color: 'var(--red)', bg: 'var(--red-50)' },
  Potty: { icon: 'baby', color: 'var(--cyan)', bg: 'var(--cyan-50)' },
  Observation: { icon: 'eyeScan', color: 'var(--slate)', bg: 'var(--slate-50)' },
  Photos: { icon: 'image', color: 'var(--pink)', bg: 'var(--pink-50)' },
  Videos: { icon: 'video', color: 'var(--pink)', bg: 'var(--pink-50)' },
};
const style = (t: string) => TYPE_STYLE[t] ?? { icon: 'activity', color: 'var(--primary)', bg: 'var(--primary-50)' };

const shiftDays = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString('en-CA'); };

/* ===================== School Activity Log ===================== */
@Component({
  selector: 'app-school-activity-log',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, FormsModule, DatePipe, Empty],
  styleUrl: './history.scss',
  template: `
    <div class="page">
      <div class="card filters">
        <div class="row wrap">
          <div class="field"><label>From</label><input class="input" type="date" [ngModel]="from()" (ngModelChange)="from.set($event)" /></div>
          <app-icon name="arrowRight" style="margin-top:20px;color:var(--muted)" />
          <div class="field"><label>To</label><input class="input" type="date" [ngModel]="to()" (ngModelChange)="to.set($event)" /></div>
          <div class="field"><label>Program</label><select class="select" [ngModel]="prog()" (ngModelChange)="prog.set($event)">
            <option value="all">{{ data.programs().length }} Program(s)</option>@for (p of data.programs(); track p.id) { <option [value]="p.id">{{ p.name }}</option> }</select></div>
          <div class="field"><label>Activity</label><select class="select" [ngModel]="type()" (ngModelChange)="type.set($event)">
            <option value="all">All activities</option>@for (t of types(); track t) { <option>{{ t }}</option> }</select></div>
          <div class="field"><label>Staff</label><select class="select" [ngModel]="by()" (ngModelChange)="by.set($event)">
            <option value="all">All staff</option>@for (s of staffNames(); track s) { <option>{{ s }}</option> }</select></div>
          <button class="btn btn-ghost" style="margin-top:20px" (click)="clear()">Clear filters</button>
        </div>
      </div>
      <div class="card">
        @for (g of grouped(); track g.day) {
          <h3 class="day">{{ g.day | date: 'd MMM y' }}</h3>
          @for (l of g.items; track l.id) {
            @let s = st(l.type);
            <div class="log">
              <span class="ico" [style.background]="s.bg" [style.color]="s.color"><app-icon [name]="s.icon" /></span>
              <div class="grow">
                <b>{{ l.type }}</b> · {{ l.title }}
                @if (l.details) { <p class="muted">{{ l.details }}</p> }
                @if (l.media?.length) { <div class="media">@for (m of l.media; track $index) { <img [src]="m" alt="" /> }</div> }
                <div class="avs">
                  @for (c of l.childIds.slice(0, 5); track c) { <span class="avatar avatar-sm" [title]="data.childName(c)">{{ data.childName(c)[0] }}</span> }
                  @if (l.childIds.length > 5) { <span class="avatar avatar-sm more">+{{ l.childIds.length - 5 }}</span> }
                  @if (l.childIds.length === 1) { <span class="small" style="margin-left:6px">{{ data.childName(l.childIds[0]) }}</span> }
                </div>
              </div>
              <div class="meta"><span class="muted small">{{ l.at | date: 'd MMM y, hh:mm a' }} • {{ l.by }}</span><span class="badge badge-green">Sent</span></div>
            </div>
          }
        } @empty { <app-empty icon="history" title="No activity in this period" text="Try widening the date range or clearing filters." /> }
      </div>
    </div>
  `,
})
export class SchoolActivityLog {
  protected readonly data = inject(DataService);
  protected readonly from = signal(shiftDays(-7));
  protected readonly to = signal(todayIso());
  protected readonly prog = signal('all');
  protected readonly type = signal('all');
  protected readonly by = signal('all');
  protected readonly st = style;
  protected readonly types = computed(() => [...new Set(this.data.logs().map((l) => l.type))].sort());
  protected readonly staffNames = computed(() => [...new Set(this.data.logs().map((l) => l.by))].sort());
  protected readonly grouped = computed(() => groupByDay(this.data.logs().filter((l) => {
    const d = new Date(l.at).toLocaleDateString('en-CA');
    if (d < this.from() || d > this.to()) return false;
    if (this.type() !== 'all' && l.type !== this.type()) return false;
    if (this.by() !== 'all' && l.by !== this.by()) return false;
    if (this.prog() !== 'all' && !l.childIds.some((c) => this.data.children().find((x) => x.id === c)?.programId === this.prog())) return false;
    return true;
  })));
  clear() { this.from.set(shiftDays(-7)); this.to.set(todayIso()); this.prog.set('all'); this.type.set('all'); this.by.set('all'); }
}

function groupByDay(logs: ActivityLog[]) {
  const m = new Map<string, ActivityLog[]>();
  for (const l of logs) { const d = new Date(l.at).toLocaleDateString('en-CA'); m.set(d, [...(m.get(d) ?? []), l]); }
  return [...m.entries()].sort((a, b) => b[0].localeCompare(a[0])).map(([day, items]) => ({ day, items }));
}

/* ===================== Child Activity Log ===================== */
@Component({
  selector: 'app-child-activity-log',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, DatePipe, Empty, ProgramTabs, FormsModule],
  styleUrl: './history.scss',
  template: `
    <div class="page">
      <div class="card"><app-program-tabs [counts]="counts()" [(value)]="program" /></div>
      <div class="split">
        <div class="card kids">
          <div class="search" style="margin-bottom:10px"><app-icon name="search" /><input class="input" placeholder="Search child" [(ngModel)]="q" /></div>
          @for (c of kids(); track c.id) {
            <button class="kid" [class.on]="child() === c.id" (click)="child.set(c.id)"><span class="avatar avatar-sm">{{ c.name[0] }}</span>{{ c.name }}</button>
          } @empty { <p class="muted">No children in this program.</p> }
        </div>
        <div class="card">
          @if (child(); as id) {
            <div class="row" style="margin-bottom:12px"><span class="avatar avatar-lg">{{ data.childName(id)[0] }}</span>
              <div><h3>{{ data.childName(id) }}</h3><span class="muted">{{ logs().length }} activities</span></div></div>
            @for (l of logs(); track l.id) {
              @let s = st(l.type);
              <div class="log">
                <span class="ico" [style.background]="s.bg" [style.color]="s.color"><app-icon [name]="s.icon" /></span>
                <div class="grow"><b>{{ l.type }}</b> · {{ l.title }} @if (l.details) { <p class="muted">{{ l.details }}</p> }
                  @if (l.tags.length) { <div class="row wrap" style="gap:4px;margin-top:4px">@for (t of l.tags; track t) { <span class="badge">{{ t }}</span> }</div> }</div>
                <span class="muted small">{{ l.at | date: 'd MMM, hh:mm a' }} • {{ l.by }}</span>
              </div>
            } @empty { <app-empty icon="history" title="No activity yet" text="Activities shared for this child will appear here." /> }
          } @else { <app-empty icon="baby" title="Select a child" text="Pick a child on the left to see their activity timeline." /> }
        </div>
      </div>
    </div>
  `,
})
export class ChildActivityLog {
  protected readonly data = inject(DataService);
  protected readonly st = style;
  protected readonly program = signal(this.data.programs()[0]?.id ?? '');
  protected readonly child = signal<string | null>(null);
  protected q = '';
  protected readonly counts = computed(() => Object.fromEntries(this.data.programs().map((p) => [p.id, this.data.childrenIn(p.id).length])));
  kids() { return this.data.childrenIn(this.program()).filter((c) => c.name.toLowerCase().includes(this.q.toLowerCase())); }
  protected readonly logs = computed(() => this.data.logs().filter((l) => l.childIds.includes(this.child() ?? '')));
}

/* ===================== Media Library ===================== */
@Component({
  selector: 'app-media-library',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, FormsModule, DatePipe, Empty],
  styleUrl: './history.scss',
  template: `
    <div class="page">
      <div class="card">
        <h1 class="page-title">Media Library</h1>
        <div class="seg" style="margin:14px 0">@for (m of ['All Children', 'Select a Child']; track m) { <button [class.active]="mode() === m" (click)="mode.set(m)">{{ m }}</button> }</div>
        <p class="muted">View pics, videos &amp; PDFs for all children or a selected child</p>
        <ul class="muted small" style="margin:6px 0 14px;padding-left:18px"><li>Media from all activities except Albums</li><li>Media can be viewed for a 30-day duration only</li></ul>
        <div class="row wrap" style="align-items:flex-end">
          @if (mode() === 'Select a Child') {
            <div class="field" style="min-width:220px"><label>Child <span class="req">*</span></label><select class="select" [(ngModel)]="childId">
              <option value="">Select</option>@for (c of data.activeChildren(); track c.id) { <option [value]="c.id">{{ c.name }}</option> }</select></div>
          }
          <div class="field"><label>From Date <span class="req">*</span></label><input class="input" type="date" [min]="minDate" [(ngModel)]="from" /></div>
          <div class="field"><label>To Date <span class="req">*</span></label><input class="input" type="date" [max]="today" [(ngModel)]="to" /></div>
          <button class="btn btn-primary" (click)="search()"><app-icon name="search" />Search</button>
        </div>
      </div>
      @if (searched()) {
        <div class="card">
          <div class="gallery">
            @for (m of results(); track $index) { <figure><img [src]="m.src" alt="" /><figcaption class="muted small">{{ m.at | date: 'd MMM' }} · {{ m.type }}</figcaption></figure> }
          </div>
          @if (!results().length) { <app-empty icon="image" title="No media found" text="Photos shared via Share Media will show up here." /> }
        </div>
      }
    </div>
  `,
})
export class MediaLibrary {
  protected readonly data = inject(DataService);
  protected readonly mode = signal('All Children');
  protected readonly today = todayIso();
  protected readonly minDate = shiftDays(-30);
  protected readonly searched = signal(false);
  protected readonly results = signal<{ src: string; at: string; type: string }[]>([]);
  protected from = shiftDays(-30); protected to = todayIso(); protected childId = '';

  search() {
    const out: { src: string; at: string; type: string }[] = [];
    for (const l of this.data.logs()) {
      const d = new Date(l.at).toLocaleDateString('en-CA');
      if (d < this.from || d > this.to || !l.media?.length) continue;
      if (this.mode() === 'Select a Child' && !l.childIds.includes(this.childId)) continue;
      l.media.forEach((src) => out.push({ src, at: l.at, type: l.type }));
    }
    this.results.set(out); this.searched.set(true);
  }
}
