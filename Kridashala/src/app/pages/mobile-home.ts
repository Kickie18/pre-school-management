import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Icon } from '../shared/icon';
import { Scene } from '../shared/scene';
import { CountUp } from '../shared/count-up';
import { AuthService } from '../core/auth.service';
import { DataService, todayIso } from '../core/data.service';
import { UiModeService } from '../core/ui-mode.service';
import { AttStatus } from '../core/models';
import { Home } from './home';

const inrShort = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', notation: 'compact', maximumFractionDigits: 1 });
const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);

type Tally = Record<AttStatus | 'none', number> & { total: number };
const tally = (ids: string[], marks: Record<string, { status: AttStatus }>): Tally => {
  const t: Tally = { total: ids.length, in: 0, out: 0, absent: 0, leave: 0, none: 0 };
  for (const id of ids) { const m = marks[id]; if (m) t[m.status]++; else t.none++; }
  return t;
};

/** Phone home: today's attendance first, then shortcuts, follow-ups, fees, events and activity. */
@Component({
  selector: 'app-mobile-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, DatePipe, RouterLink, Scene, CountUp],
  styles: `
    :host { display: flex; flex-direction: column; gap: 22px; }
    .hello { position: relative; isolation: isolate; overflow: hidden; min-height: 178px; padding: 20px 18px 50px; border-radius: 28px;
      background: radial-gradient(circle at 10% 0%, rgba(255, 255, 255, .7) 0 14%, transparent 36%), linear-gradient(165deg, #b9e7ff 0%, #dbe3ff 45%, #f1e2ff 70%, #fff0c4 100%);
      box-shadow: 0 18px 30px -22px rgba(2, 119, 189, .55); animation: m-in .6s var(--ease-out) backwards; }
    :host-context([data-theme='dark']) .hello { background: radial-gradient(circle at 92% 18%, rgba(255, 213, 79, .2) 0 9%, transparent 30%), linear-gradient(165deg, #1d3d5f 0%, #2c2f63 60%, #3b3152 100%); }
    .hello app-scene ::ng-deep { .sc-kite, .sc-book, .sc-stars { display: none; } .sc-sun { width: 74px; top: 10px; right: 12px; } .sc-hills { height: 40px; } }
    .hello > div { position: relative; z-index: 1; max-width: calc(100% - 78px); }
    .hello small { font-size: 13px; font-weight: 800; color: var(--text-2); }
    .hello h1 { margin-top: 6px; font-size: clamp(25px, 7.4vw, 31px); font-weight: 900; letter-spacing: -.035em; line-height: 1.12; }
    .hl { position: relative; display: inline-block; }
    .squiggle { position: absolute; left: -2%; bottom: -8px; width: 104%; height: 12px; overflow: visible; }
    .squiggle path { fill: none; stroke: #FF8A65; stroke-width: 5; stroke-linecap: round; stroke-dasharray: 220; stroke-dashoffset: 220; animation: draw .8s .4s var(--ease-out) forwards; }
    @keyframes draw { to { stroke-dashoffset: 0; } }
    @keyframes m-in { from { opacity: 0; transform: translateY(10px); } }

    .today { margin-top: -46px; position: relative; z-index: 2; margin-inline: 8px; padding: 16px; border-radius: 24px; background: var(--surface); border: 1px solid var(--border-2);
      box-shadow: var(--shadow); display: flex; flex-direction: column; gap: 12px; animation: m-in .6s .12s var(--ease-out) backwards; }
    .today-top { display: flex; align-items: center; gap: 12px; }
    .today-num { flex: 1; min-width: 0; display: flex; flex-direction: column; line-height: 1.15;
      > span { font-size: 13px; font-weight: 800; color: var(--muted); }
      b { font-size: 30px; font-weight: 900; letter-spacing: -.03em; font-variant-numeric: tabular-nums; small { font-size: 15px; color: var(--muted); font-weight: 800; letter-spacing: 0; } } }
    .today .btn { height: 44px; border-radius: 16px; }
    .meter { display: flex; height: 12px; border-radius: 999px; overflow: hidden; background: var(--surface-3); gap: 2px; animation: color-in .9s .3s var(--ease-out) backwards; }
    .meter i { min-width: 0; }
    @keyframes color-in { from { clip-path: inset(0 100% 0 0 round 999px); } }
    .marks { display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; margin-inline: -16px; padding-inline: 16px; }
    .marks::-webkit-scrollbar { display: none; }
    .mk { flex: none; display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 11px; border-radius: 999px; background: var(--surface-2); font-size: 12.5px; font-weight: 750; color: var(--text-2);
      i { width: 8px; height: 8px; border-radius: 50%; } b { font-variant-numeric: tabular-nums; color: var(--text); } }
    .staff-line { display: flex; align-items: center; gap: 10px; padding-top: 12px; border-top: 1px dashed var(--border); font-size: 13.5px; font-weight: 700; color: var(--text-2);
      app-icon { width: 18px; height: 18px; color: var(--primary); } a { margin-left: auto; font-weight: 800; } }

    .shortcuts { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
    .sc { display: flex; flex-direction: column; align-items: center; gap: 8px; font-size: 12px; font-weight: 750; color: var(--text-2); text-align: center; line-height: 1.2; }
    .sc:hover { text-decoration: none; }
    .sc span { width: 58px; height: 58px; display: grid; place-items: center; border-radius: 20px 20px 20px 8px; background: var(--wash); color: var(--ink);
      box-shadow: inset 0 -3px 0 color-mix(in srgb, var(--ink) 12%, transparent); transition: transform var(--dur) var(--ease-out); }
    .sc:active span { transform: scale(.9); }
    .sc app-icon { width: 24px; height: 24px; }

    section > h2 { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin: 0 4px 10px; font-size: 18px; font-weight: 900; letter-spacing: -.02em; }
    section > h2 a { font-size: 13.5px; font-weight: 800; letter-spacing: 0; }
    .list { background: var(--surface); border: 1px solid var(--border-2); border-radius: 22px; padding: 4px; box-shadow: var(--shadow-xs); }
    .att { position: relative; display: flex; align-items: center; gap: 12px; min-height: 58px; padding: 8px 10px; border-radius: 18px; color: var(--text); }
    .att:hover { text-decoration: none; } .att:active { background: var(--surface-2); }
    .fi { position: relative; }
    .att + .att::before, .fi + .fi::before { content: ''; position: absolute; top: 0; left: 60px; right: 12px; height: 1px; background: var(--border-2); }
    .ic { width: 38px; height: 38px; flex: none; display: grid; place-items: center; border-radius: 14px 14px 14px 5px; app-icon { width: 18px; height: 18px; } }
    .tx { flex: 1; min-width: 0; display: flex; flex-direction: column; font-size: 14.5px; font-weight: 800; line-height: 1.25;
      small { font-size: 12.5px; color: var(--muted); font-weight: 700; } }
    .n { min-width: 28px; height: 26px; padding: 0 8px; display: grid; place-items: center; border-radius: 999px; background: var(--surface-3); font-size: 13px; font-weight: 900; font-variant-numeric: tabular-nums; }
    .go { width: 16px; height: 16px; color: var(--muted); }
    .calm { display: flex; align-items: center; gap: 12px; padding: 14px; color: var(--mint-ink); font-weight: 800; background: var(--tile-mint); border-radius: 18px;
      app-icon { width: 20px; height: 20px; } }

    .fees { display: flex; flex-direction: column; gap: 10px; padding: 16px; }
    .fees-top { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; b { font-size: 24px; font-weight: 900; letter-spacing: -.03em; } span { color: var(--muted); font-weight: 700; font-size: 13.5px; } }
    .fees-legend { display: flex; gap: 14px; flex-wrap: wrap; font-size: 12.5px; font-weight: 750; color: var(--text-2);
      span { display: inline-flex; align-items: center; gap: 6px; } i { width: 8px; height: 8px; border-radius: 50%; } }

    .events { display: flex; gap: 10px; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; margin-inline: -16px; padding: 2px 16px 6px; scroll-padding-inline: 16px; }
    .events::-webkit-scrollbar { display: none; }
    .ev { flex: none; width: min(70vw, 240px); scroll-snap-align: start; display: flex; gap: 12px; align-items: center; padding: 12px; border-radius: 20px; background: var(--surface); border: 1px solid var(--border-2); box-shadow: var(--shadow-xs); }
    .cal { width: 46px; flex: none; border-radius: 14px; overflow: hidden; text-align: center; background: var(--surface-2); border: 1px solid var(--border-2);
      b { display: block; font-size: 10.5px; font-weight: 900; color: #fff; padding: 2px 0; text-transform: uppercase; letter-spacing: .04em; }
      span { display: block; font-size: 19px; font-weight: 900; padding: 2px 0 4px; } }
    .ev .t { font-weight: 800; font-size: 14px; line-height: 1.3; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .ev small { color: var(--muted); font-weight: 700; }

    .fi { display: flex; gap: 12px; padding: 10px; font-size: 14px; line-height: 1.45; color: var(--text-2);
      small { display: block; color: var(--muted); font-size: 12px; font-weight: 700; } }
    .none { padding: 18px; text-align: center; color: var(--muted); }
  `,
  template: `
    <div class="hello">
      <app-scene />
      <div>
        <small>{{ now | date: 'EEEE, d MMMM' }}</small>
        <h1>{{ greeting() }},<br /><span class="hl">{{ firstName() }}<svg class="squiggle" viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden="true"><path d="M3 9c30-8 62-8 96-2s70 5 98-3" /></svg></span></h1>
      </div>
    </div>

    <section class="today" aria-label="Children attendance today">
      <div class="today-top">
        <div class="today-num"><span>Children present today</span><b><span [countUp]="kids().in + kids().out"></span><small>&nbsp;of {{ kids().total }} · {{ kidPct() }}%</small></b></div>
        <a class="btn btn-primary" routerLink="/children-attendance"><app-icon name="attendance" />Mark</a>
      </div>
      <div class="meter" aria-hidden="true">
        <i [style.flex-grow]="kids().in" style="background:var(--green)"></i><i [style.flex-grow]="kids().out" style="background:var(--cyan)"></i>
        <i [style.flex-grow]="kids().absent" style="background:var(--red)"></i><i [style.flex-grow]="kids().leave" style="background:var(--amber)"></i>
        <i [style.flex-grow]="kids().none" style="background:transparent"></i>
      </div>
      <div class="marks">
        <span class="mk"><i style="background:var(--green)"></i>Present <b>{{ kids().in }}</b></span>
        <span class="mk"><i style="background:var(--cyan)"></i>Checked out <b>{{ kids().out }}</b></span>
        <span class="mk"><i style="background:var(--red)"></i>Absent <b>{{ kids().absent }}</b></span>
        <span class="mk"><i style="background:var(--amber)"></i>On leave <b>{{ kids().leave }}</b></span>
        <span class="mk"><i style="background:var(--border-strong)"></i>Not marked <b>{{ kids().none }}</b></span>
      </div>
      <div class="staff-line"><app-icon name="users" />Staff · {{ staffAtt().in }} of {{ staffAtt().total }} present<a routerLink="/staff-attendance">Open</a></div>
    </section>

    <nav class="shortcuts" aria-label="Shortcuts">
      @for (s of shortcuts; track s.path) {
        <a class="sc" [routerLink]="s.path" [attr.data-tone]="s.tone"><span><app-icon [name]="s.icon" /></span>{{ s.label }}</a>
      }
    </nav>

    <section>
      <h2>Needs attention</h2>
      @if (attention().length) {
        <div class="list">
          @for (a of attention(); track a.label) {
            <a class="att" [routerLink]="a.path">
              <span class="ic" [style.background]="a.bg" [style.color]="a.fg"><app-icon [name]="a.icon" /></span>
              <span class="tx">{{ a.label }}<small>{{ a.hint }}</small></span>
              <span class="n">{{ a.n }}</span><app-icon class="go" name="chevronRight" />
            </a>
          }
        </div>
      } @else {
        <p class="calm"><app-icon name="checkCircle" />Nothing needs attention right now.</p>
      }
    </section>

    <section>
      <h2>Fee collection · {{ fees().year }}<a routerLink="/billing/program-invoices">Open</a></h2>
      <div class="list fees">
        <div class="fees-top"><b>{{ short(fees().pending + fees().overdue) }}</b><span>pending · {{ fees().rate }}% collected</span></div>
        <div class="meter" aria-hidden="true">
          <i [style.flex-grow]="fees().paid" style="background:var(--green)"></i>
          <i [style.flex-grow]="fees().pending" style="background:var(--amber)"></i>
          <i [style.flex-grow]="fees().overdue" style="background:var(--red)"></i>
        </div>
        <div class="fees-legend">
          <span><i style="background:var(--green)"></i>Collected {{ short(fees().paid) }}</span>
          <span><i style="background:var(--amber)"></i>Due {{ short(fees().pending) }}</span>
          <span><i style="background:var(--red)"></i>Overdue {{ short(fees().overdue) }}</span>
        </div>
      </div>
    </section>

    <section>
      <h2>Upcoming events<a routerLink="/calendar">Calendar</a></h2>
      @if (upcoming().length) {
        <div class="events">
          @for (e of upcoming(); track e.id) {
            <div class="ev"><span class="cal"><b [style.background]="e.color">{{ e.date | date: 'MMM' }}</b><span>{{ e.date | date: 'd' }}</span></span>
              <div><div class="t">{{ e.title }}</div><small>{{ e.date | date: 'EEEE' }}</small></div></div>
          }
        </div>
      } @else { <p class="list none">No upcoming events on the calendar.</p> }
    </section>

    <section>
      <h2>Recent activity<a routerLink="/school-activity-log">View all</a></h2>
      <div class="list">
        @for (l of recent(); track l.id) {
          <div class="fi"><span class="avatar avatar-sm">{{ l.by[0] }}</span>
            <div><b>{{ l.type }}</b> · {{ l.title }}<small>{{ l.by }} · {{ l.at | date: 'd MMM, h:mm a' }}</small></div></div>
        } @empty { <p class="none">No activity yet.</p> }
      </div>
    </section>
  `,
})
export class MobileHome {
  private readonly auth = inject(AuthService);
  protected readonly data = inject(DataService);
  protected readonly now = new Date();
  protected readonly firstName = computed(() => (this.auth.user()?.name ?? 'there').split(' ')[0]);
  protected readonly greeting = computed(() => {
    const h = this.now.getHours();
    return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  });
  protected short(n: number) { return inrShort.format(n); }

  protected readonly shortcuts = [
    { label: 'Diary', path: '/diary', icon: 'book', tone: 'sun' },
    { label: 'Photos', path: '/photos', icon: 'camera', tone: 'coral' },
    { label: 'Parent Notes', path: '/parent-notes', icon: 'message', tone: 'sky' },
    { label: 'Fee Invoices', path: '/billing/program-invoices', icon: 'wallet', tone: 'mint' },
  ];

  protected readonly kids = computed(() => tally(this.data.activeChildren().map((c) => c.id), this.data.childAttendance()[todayIso()] ?? {}));
  protected readonly kidPct = computed(() => pct(this.kids().in + this.kids().out, this.kids().total));
  protected readonly staffAtt = computed(() => tally(this.data.staff().map((s) => s.id), this.data.staffAttendance()[todayIso()] ?? {}));

  protected readonly fees = computed(() => {
    const all = this.data.invoices();
    const year = all.map((i) => i.year).sort().at(-1) ?? '';
    const l = all.filter((i) => i.year === year);
    const open = (s: string[]) => l.filter((i) => s.includes(i.status)).reduce((a, i) => a + i.amount - i.paid, 0);
    const billed = l.reduce((a, i) => a + i.amount, 0);
    const paid = l.reduce((a, i) => a + i.paid, 0);
    return { year, paid, pending: open(['due', 'partly', 'pending']), overdue: open(['overdue']), rate: pct(paid, billed), nOverdue: l.filter((i) => i.status === 'overdue').length };
  });

  protected readonly attention = computed(() => {
    const f = this.fees();
    const enq = this.data.enquiries().filter((e) => e.status === 'open' || e.status === 'followup');
    return [
      { label: 'Attendance not marked', hint: 'Children without a mark today', n: this.kids().none, icon: 'attendance', path: '/children-attendance', bg: 'var(--amber-50)', fg: 'var(--amber)' },
      { label: 'Unanswered parent notes', hint: 'Awaiting a reply', n: this.data.parentNotes().filter((n) => !n.reply).length, icon: 'message', path: '/parent-notes', bg: 'var(--blue-50)', fg: 'var(--blue)' },
      { label: 'Overdue fee invoices', hint: this.short(f.overdue) + ' overdue', n: f.nOverdue, icon: 'wallet', path: '/billing/program-invoices', bg: 'var(--red-50)', fg: 'var(--red)' },
      { label: 'Enquiries to follow up', hint: 'Open and follow-up', n: enq.length, icon: 'phone', path: '/enquiries', bg: 'var(--primary-50)', fg: 'var(--primary)' },
      { label: 'Low stock items', hint: '5 or fewer in stock', n: this.data.inventory().filter((i) => i.qty <= 5).length, icon: 'box', path: '/inventory/current-stock', bg: 'var(--slate-50)', fg: 'var(--slate)' },
    ].filter((a) => a.n > 0);
  });

  protected readonly upcoming = computed(() => {
    const t = todayIso();
    return this.data.events().filter((e) => e.date >= t).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 6);
  });
  protected readonly recent = computed(() => this.data.logs().slice(0, 5));
}

/** /home entry: the phone app home or the desktop dashboard, following the active UI mode. */
@Component({
  selector: 'app-home-entry',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Home, MobileHome],
  template: `@if (ui.mobile()) { <app-mobile-home /> } @else { <app-home /> }`,
})
export class HomeEntry { protected readonly ui = inject(UiModeService); }
