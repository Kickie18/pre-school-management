import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { Icon } from '../shared/icon';
import { Empty, ProgramTabs } from '../shared/ui';
import { DataService, todayIso } from '../core/data.service';
import { ActivityLog } from '../core/models';
import { MediaUrlPipe } from '../core/api';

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
  imports: [Icon, FormsModule, DatePipe, Empty, MediaUrlPipe],
  styleUrl: './history.scss',
  template: `
    <div class="ws" [class.with-inspector]="!!selected()">
      <aside class="ws-rail">
        <div class="rail-panel">
          <div class="rail-fields">
            <div class="field"><label>From</label><input class="input" type="date" [ngModel]="from()" (ngModelChange)="from.set($event)" /></div>
            <div class="field"><label>To</label><input class="input" type="date" [ngModel]="to()" (ngModelChange)="to.set($event)" /></div>
            <div class="field"><label>Program</label><select class="select" [ngModel]="prog()" (ngModelChange)="prog.set($event)">
              <option value="all">{{ data.programs().length }} Program(s)</option>@for (p of data.programs(); track p.id) { <option [value]="p.id">{{ p.name }}</option> }</select></div>
            <div class="field"><label>Activity</label><select class="select" [ngModel]="type()" (ngModelChange)="type.set($event)">
              <option value="all">All activities</option>@for (t of types(); track t) { <option>{{ t }}</option> }</select></div>
            <div class="field"><label>Staff</label><select class="select" [ngModel]="by()" (ngModelChange)="by.set($event)">
              <option value="all">All staff</option>@for (s of staffNames(); track s) { <option>{{ s }}</option> }</select></div>
            <button class="btn btn-ghost" (click)="clear()">Clear filters</button>
          </div>
        </div>
        @if (typeCounts().length) {
          <div class="rail-panel">
            <div class="rail-title">Activity <span class="count-total">{{ total() }}</span></div>
            <div class="rail-list">
              @for (t of typeCounts(); track t.type) {
                @let s = st(t.type);
                <div class="rail-item"><app-icon [name]="s.icon" [style.color]="s.color" />{{ t.type }}<span class="count">{{ t.n }}</span></div>
              }
            </div>
          </div>
        }
      </aside>
      <section class="ws-canvas">
        <div class="card">
          <div class="timeline">
            @for (g of grouped(); track g.day) {
              <div class="tl-day">{{ g.day | date: 'd MMM y' }}</div>
              @for (l of g.items; track l.id) {
                @let s = st(l.type);
                <button type="button" class="tl-item tl-btn" [style.--tl-tone]="s.color" [class.on]="selectedId() === l.id" [attr.aria-pressed]="selectedId() === l.id" (click)="selectedId.set(l.id)">
                  <span class="ico" [style.background]="s.bg" [style.color]="s.color"><app-icon [name]="s.icon" /></span>
                  <span class="grow tl-body">
                    <span><b>{{ l.type }}</b> · {{ l.title }}</span>
                    @if (l.details) { <span class="muted clamp">{{ l.details }}</span> }
                    <span class="avs">
                      @for (c of l.childIds.slice(0, 5); track c) { <span class="avatar avatar-sm" [title]="data.childName(c)">{{ data.childName(c)[0] }}</span> }
                      @if (l.childIds.length > 5) { <span class="avatar avatar-sm more">+{{ l.childIds.length - 5 }}</span> }
                      @if (l.childIds.length === 1) { <span class="small" style="margin-left:6px">{{ data.childName(l.childIds[0]) }}</span> }
                      @if (l.media?.length) { <span class="small muted media-n"><app-icon name="image" />{{ l.media!.length }}</span> }
                    </span>
                  </span>
                  <span class="meta"><span class="muted small">{{ l.at | date: 'd MMM y, hh:mm a' }} • {{ l.by }}</span><span class="badge badge-green">Sent</span></span>
                </button>
              }
            } @empty { <app-empty icon="history" title="No activity in this period" text="Try widening the date range or clearing filters." /> }
          </div>
        </div>
      </section>
      @if (selected(); as l) {
        @let s = st(l.type);
        <aside class="ws-inspector">
          <div class="inspector">
            <div class="pane-head">
              <div class="row"><span class="ico" [style.background]="s.bg" [style.color]="s.color"><app-icon [name]="s.icon" /></span><h3>{{ l.type }}</h3></div>
              <button class="icon-btn" aria-label="Close" (click)="selectedId.set(null)"><app-icon name="close" /></button>
            </div>
            <div class="pane-body">
              <div><b>{{ l.title }}</b>@if (l.details) { <p class="muted">{{ l.details }}</p> }</div>
              <dl class="kv">
                <dt><app-icon name="clock" /></dt><dd>{{ l.at | date: 'd MMM y, hh:mm a' }}</dd>
                <dt><app-icon name="user" /></dt><dd>{{ l.by }}</dd>
                <dt></dt><dd><span class="badge badge-green">Sent</span></dd>
              </dl>
              @if (l.media?.length) { <div class="media">@for (m of l.media; track $index) { <img [src]="m | mediaUrl" alt="" /> }</div> }
              <div class="kids-list">
                @for (c of l.childIds; track c) { <span class="kid-chip"><span class="avatar avatar-sm">{{ data.childName(c)[0] }}</span>{{ data.childName(c) }}</span> }
              </div>
              @if (l.tags.length) { <div class="row wrap" style="gap:4px">@for (t of l.tags; track t) { <span class="badge">{{ t }}</span> }</div> }
            </div>
          </div>
        </aside>
      }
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
  protected readonly selectedId = signal<string | null>(null);
  protected readonly selected = computed(() => this.data.logs().find((l) => l.id === this.selectedId()) ?? null);
  protected readonly total = computed(() => this.grouped().reduce((n, g) => n + g.items.length, 0));
  protected readonly typeCounts = computed(() => {
    const m = new Map<string, number>();
    for (const g of this.grouped()) for (const l of g.items) m.set(l.type, (m.get(l.type) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([type, n]) => ({ type, n }));
  });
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
    <div class="ws">
      <aside class="ws-rail">
        <app-program-tabs vertical [counts]="counts()" [(value)]="program" />
        <div class="rail-panel">
          <div class="rail-fields"><div class="search"><app-icon name="search" /><input class="input" placeholder="Search child" aria-label="Search child" [(ngModel)]="q" /></div></div>
          <div class="rail-list kids">
            @for (c of kids(); track c.id) {
              <button class="rail-item" [class.active]="child() === c.id" [attr.aria-pressed]="child() === c.id" (click)="child.set(c.id)"><span class="avatar avatar-sm">{{ c.name[0] }}</span>{{ c.name }}</button>
            } @empty { <p class="muted small" style="padding:6px 8px">No children in this program.</p> }
          </div>
        </div>
      </aside>
      <section class="ws-canvas">
        @if (child(); as id) {
          <div class="canvas-head">
            <div class="row"><span class="avatar avatar-lg">{{ data.childName(id)[0] }}</span>
              <div class="ch-title"><h2>{{ data.childName(id) }}</h2><p>{{ logs().length }} activities</p></div></div>
          </div>
          <div class="card">
            <div class="timeline">
              @for (g of days(); track g.day) {
                <div class="tl-day">{{ g.day | date: 'd MMM y' }}</div>
                @for (l of g.items; track l.id) {
                  @let s = st(l.type);
                  <div class="tl-item" [style.--tl-tone]="s.color">
                    <span class="ico" [style.background]="s.bg" [style.color]="s.color"><app-icon [name]="s.icon" /></span>
                    <div class="grow"><b>{{ l.type }}</b> · {{ l.title }} @if (l.details) { <p class="muted">{{ l.details }}</p> }
                      @if (l.tags.length) { <div class="row wrap" style="gap:4px;margin-top:4px">@for (t of l.tags; track t) { <span class="badge">{{ t }}</span> }</div> }</div>
                    <span class="muted small meta">{{ l.at | date: 'd MMM, hh:mm a' }} • {{ l.by }}</span>
                  </div>
                }
              } @empty { <app-empty icon="history" title="No activity yet" text="Activities shared for this child will appear here." /> }
            </div>
          </div>
        } @else { <div class="card"><app-empty icon="baby" title="Select a child" text="Pick a child on the left to see their activity timeline." /></div> }
      </section>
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
  protected readonly days = computed(() => groupByDay(this.logs()));
}

/* ===================== Media Library ===================== */
@Component({
  selector: 'app-media-library',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, FormsModule, DatePipe, Empty, MediaUrlPipe],
  styleUrl: './history.scss',
  template: `
    <div class="ws" [class.with-inspector]="!!picked()">
      <aside class="ws-rail">
        <div class="rail-panel">
          <div class="seg seg-full">@for (m of ['All Children', 'Select a Child']; track m) { <button [class.active]="mode() === m" (click)="mode.set(m)">{{ m }}</button> }</div>
          <ul class="muted small notes"><li>Media from all activities except Albums</li><li>Media can be viewed for a 30-day duration only</li></ul>
        </div>
        <div class="rail-panel">
          <div class="rail-fields">
            @if (mode() === 'Select a Child') {
              <div class="field"><label>Child <span class="req">*</span></label><select class="select" [(ngModel)]="childId">
                <option value="">Select</option>@for (c of data.activeChildren(); track c.id) { <option [value]="c.id">{{ c.name }}</option> }</select></div>
            }
            <div class="field"><label>From Date <span class="req">*</span></label><input class="input" type="date" [min]="minDate" [(ngModel)]="from" /></div>
            <div class="field"><label>To Date <span class="req">*</span></label><input class="input" type="date" [max]="today" [(ngModel)]="to" /></div>
            <button class="btn btn-primary" (click)="picked.set(null); search()"><app-icon name="search" />Search</button>
          </div>
        </div>
      </aside>
      <section class="ws-canvas">
        <div class="canvas-head">
          <div class="ch-title"><h1>Media Library</h1><p>View pics, videos &amp; PDFs for all children or a selected child</p></div>
          @if (searched()) { <span class="badge">{{ results().length }}</span> }
        </div>
        @if (searched()) {
          <div class="card">
            @if (results().length) {
              <div class="masonry">
                @for (m of results(); track $index) {
                  <button type="button" class="tile-m" [class.on]="picked() === $index" [attr.aria-pressed]="picked() === $index" (click)="picked.set($index)">
                    <img [src]="m.src | mediaUrl" alt="" /><span class="muted small cap">{{ m.at | date: 'd MMM' }} · {{ m.type }}</span>
                  </button>
                }
              </div>
            } @else { <app-empty icon="image" title="No media found" text="Photos shared via Share Media will show up here." /> }
          </div>
        }
      </section>
      @if (picked() !== null && results()[picked()!]; as m) {
        <aside class="ws-inspector">
          <div class="inspector">
            <div class="pane-head"><h3>{{ m.type }}</h3><button class="icon-btn" aria-label="Close" (click)="picked.set(null)"><app-icon name="close" /></button></div>
            <div class="pane-body">
              <img class="preview" [src]="m.src | mediaUrl" alt="" />
              <dl class="kv">
                <dt><app-icon name="calendar" /></dt><dd>{{ m.at | date: 'd MMM y, hh:mm a' }}</dd>
                <dt><app-icon name="image" /></dt><dd>{{ m.type }}</dd>
              </dl>
            </div>
          </div>
        </aside>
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
  protected readonly picked = signal<number | null>(null);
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
