import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Icon } from '../shared/icon';
import { AuthService } from '../core/auth.service';
import { DataService, todayIso } from '../core/data.service';
import { AttStatus } from '../core/models';

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const inrShort = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', notation: 'compact', maximumFractionDigits: 1 });
const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);

type Tally = Record<AttStatus | 'none', number> & { total: number };
const tally = (ids: string[], marks: Record<string, { status: AttStatus }>): Tally => {
  const t: Tally = { total: ids.length, in: 0, out: 0, absent: 0, leave: 0, none: 0 };
  for (const id of ids) { const m = marks[id]; if (m) t[m.status]++; else t.none++; }
  return t;
};

/** Admin landing: a live analytics overview of the school, derived from the local store. */
@Component({
  selector: 'app-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, DatePipe, RouterLink],
  styles: `
    .dash { display: flex; flex-direction: column; gap: 16px; }
    .top { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; flex-wrap: wrap; padding: 2px 2px 4px; }
    .top h1 { font-size: var(--fs-2xl); font-weight: 680; letter-spacing: -.025em; }
    .top p { color: var(--muted); font-size: 13.5px; margin-top: 2px; }
    .top .acts { display: flex; gap: 8px; flex-wrap: wrap; }

    .tile { gap: 14px; }
    .th { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
    .open { display: inline-flex; align-items: center; gap: 4px; font-size: 12.5px; font-weight: 560; color: var(--muted); border-radius: 6px; padding: 2px 6px; margin: -2px -6px; }
    .open:hover { color: var(--primary); background: var(--primary-50); text-decoration: none; }
    .open app-icon { width: 13px; height: 13px; }

    .hero-num { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
    .hero-num b { font-family: var(--font-mono); font-size: 40px; font-weight: 560; letter-spacing: -.04em; line-height: 1; color: var(--text); }
    .hero-num span { color: var(--muted); font-size: 13.5px; }
    .delta { font-size: 12px; font-weight: 600; padding: 2px 7px; border-radius: 6px; }
    .delta.good { background: var(--green-50); color: var(--green); } .delta.warn { background: var(--amber-50); color: var(--amber); } .delta.bad { background: var(--red-50); color: var(--red); }

    .meter { display: flex; height: 10px; border-radius: 999px; overflow: hidden; background: var(--surface-3); gap: 2px; }
    .meter i { display: block; height: 100%; min-width: 0; transition: flex-grow .6s var(--ease-out); }
    .legend { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 8px; }
    @media (max-width: 700px) { .legend { grid-auto-flow: row; grid-template-columns: repeat(3, minmax(0, 1fr)); } }
    .lg { display: flex; flex-direction: column; gap: 2px; padding: 8px 10px; border-radius: 10px; background: var(--surface-2); border: 1px solid var(--border-2); }
    .lg span { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: var(--muted); }
    .lg b { font-family: var(--font-mono); font-size: 17px; font-weight: 560; color: var(--text); }
    .sw { width: 8px; height: 8px; border-radius: 3px; flex: none; }

    .bars { display: flex; flex-direction: column; gap: 9px; }
    .bar { display: grid; grid-template-columns: minmax(90px, 130px) minmax(0, 1fr) auto; align-items: center; gap: 10px; font-size: 13px; }
    .bar .nm { color: var(--text-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .bar .tr { height: 8px; border-radius: 999px; background: var(--surface-3); overflow: hidden; }
    .bar .tr i { display: block; height: 100%; border-radius: 999px; transition: width .6s var(--ease-out); }
    .bar .v { font-family: var(--font-mono); font-size: 12px; color: var(--muted); text-align: right; min-width: 64px; }
    .sub { font-size: 12px; font-weight: 600; letter-spacing: .05em; text-transform: uppercase; color: var(--muted); margin-top: 2px; }

    .kpis { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .kpi { display: flex; flex-direction: column; gap: 2px; padding: 12px; border-radius: 12px; background: var(--surface-2); border: 1px solid var(--border-2); color: var(--text); }
    .kpi:hover { border-color: var(--border); text-decoration: none; }
    .kpi span { font-size: 12px; color: var(--muted); display: inline-flex; align-items: center; gap: 6px; }
    .kpi span app-icon { width: 14px; height: 14px; }
    .kpi b { font-family: var(--font-mono); font-size: 22px; font-weight: 560; letter-spacing: -.03em; }
    .kpi small { font-size: 11.5px; color: var(--muted); }

    .att-list { display: flex; flex-direction: column; }
    .att { display: flex; align-items: center; gap: 12px; padding: 10px 2px; border-bottom: 1px solid var(--border-2); color: var(--text); }
    .att:last-child { border-bottom: 0; }
    .att:hover { text-decoration: none; background: var(--surface-2); }
    .att .ic { width: 32px; height: 32px; border-radius: 9px; display: grid; place-items: center; flex: none; }
    .att .ic app-icon { width: 16px; height: 16px; }
    .att .tx { flex: 1; min-width: 0; font-size: 13.5px; font-weight: 540; }
    .att .tx small { display: block; color: var(--muted); font-weight: 400; font-size: 12px; }
    .att .n { font-family: var(--font-mono); font-size: 18px; font-weight: 560; }
    .att .go { width: 14px; height: 14px; color: var(--muted-2); }
    .att.zero { opacity: .55; }

    .funnel { display: flex; flex-direction: column; gap: 6px; }
    .fn { display: grid; grid-template-columns: 84px minmax(0, 1fr) 36px; align-items: center; gap: 10px; font-size: 13px; color: var(--text-2); }
    .fn .tr { height: 22px; border-radius: 7px; background: var(--surface-3); overflow: hidden; }
    .fn .tr i { display: block; height: 100%; border-radius: 7px; }
    .fn b { font-family: var(--font-mono); font-weight: 560; text-align: right; color: var(--text); }

    .evs { display: flex; flex-direction: column; gap: 2px; }
    .feed { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); column-gap: 24px; }
    @media (max-width: 1100px) { .feed { grid-template-columns: 1fr; } }
    .ev { display: flex; align-items: center; gap: 12px; padding: 7px 0; }
    .cal { width: 42px; flex: none; border-radius: 10px; overflow: hidden; border: 1px solid var(--border); text-align: center; background: var(--surface); }
    .cal b { display: block; color: #fff; font-size: 9.5px; letter-spacing: .08em; padding: 2px 0; }
    .cal span { display: block; font-family: var(--font-mono); font-size: 16px; font-weight: 560; padding: 2px 0 4px; }
    .ev .t { font-size: 13.5px; font-weight: 560; line-height: 1.3; }
    .fi { display: flex; gap: 10px; padding: 8px 0; border-bottom: 1px solid var(--border-2); font-size: 13px; line-height: 1.4; }
    .fi { border-bottom: 1px solid var(--border-2); }
    .fi b { font-weight: 600; }
    .none { color: var(--muted); font-size: 13px; padding: 8px 0; }
    @media (max-width: 560px) { .hero-num b { font-size: 32px; } .bar { grid-template-columns: 84px minmax(0, 1fr) auto; } }
  `,
  template: `
    <div class="dash">
      <div class="top">
        <div>
          <h1>{{ greeting() }}, {{ name() }}</h1>
          <p>{{ now | date: 'EEEE, d MMMM y' }} · {{ data.school().name }}</p>
        </div>
        <div class="acts">
          <a class="btn btn-outline" routerLink="/billing/program-invoices"><app-icon name="wallet" />Fee Invoices</a>
          <a class="btn btn-primary" routerLink="/children-attendance"><app-icon name="attendance" />Mark attendance</a>
        </div>
      </div>

      <div class="bento">
        <!-- Children attendance -->
        <section class="tile span-5">
          <div class="th"><span class="tile-title"><app-icon name="baby" />Children attendance · today</span>
            <a class="open" routerLink="/children-attendance">Open <app-icon name="arrowRight" /></a></div>
          <div class="hero-num"><b>{{ kidPct() }}%</b><span>present · {{ kids().in + kids().out }} of {{ kids().total }} children</span>
            @if (kids().none) { <em class="delta warn">{{ kids().none }} not marked</em> } @else { <em class="delta good">All marked</em> }</div>
          <div class="meter" aria-hidden="true">
            <i [style.flex-grow]="kids().in" style="background:var(--green)"></i><i [style.flex-grow]="kids().out" style="background:var(--cyan)"></i>
            <i [style.flex-grow]="kids().absent" style="background:var(--red)"></i><i [style.flex-grow]="kids().leave" style="background:var(--amber)"></i>
            <i [style.flex-grow]="kids().none" style="background:transparent"></i>
          </div>
          <div class="legend">
            <div class="lg"><span><i class="sw" style="background:var(--green)"></i>Present</span><b>{{ kids().in }}</b></div>
            <div class="lg"><span><i class="sw" style="background:var(--cyan)"></i>Checked out</span><b>{{ kids().out }}</b></div>
            <div class="lg"><span><i class="sw" style="background:var(--red)"></i>Absent</span><b>{{ kids().absent }}</b></div>
            <div class="lg"><span><i class="sw" style="background:var(--amber)"></i>On leave</span><b>{{ kids().leave }}</b></div>
            <div class="lg"><span><i class="sw" style="background:var(--border-strong)"></i>Not marked</span><b>{{ kids().none }}</b></div>
          </div>
          <div class="sub">By program</div>
          <div class="bars">
            @for (p of byProgram(); track p.id) {
              <div class="bar"><span class="nm">{{ p.name }}</span><span class="tr"><i [style.width.%]="p.pct" style="background:var(--green)"></i></span><span class="v">{{ p.present }}/{{ p.total }}</span></div>
            }
          </div>
        </section>

        <!-- Fees -->
        <section class="tile span-7">
          <div class="th"><span class="tile-title"><app-icon name="wallet" />Fee collection · {{ fees().year }}</span>
            <a class="open" routerLink="/billing/program-invoices">Open <app-icon name="arrowRight" /></a></div>
          <div class="hero-num"><b>{{ short(fees().pending + fees().overdue) }}</b><span>pending of {{ money(fees().billed) }} billed</span>
            <em class="delta" [class.good]="fees().rate >= 75" [class.warn]="fees().rate >= 40 && fees().rate < 75" [class.bad]="fees().rate < 40">{{ fees().rate }}% collected</em></div>
          <div class="meter" aria-hidden="true">
            <i [style.flex-grow]="fees().paid" style="background:var(--green)"></i>
            <i [style.flex-grow]="fees().pending" style="background:var(--amber)"></i>
            <i [style.flex-grow]="fees().overdue" style="background:var(--red)"></i>
          </div>
          <div class="legend">
            <div class="lg"><span><i class="sw" style="background:var(--green)"></i>Collected</span><b>{{ short(fees().paid) }}</b></div>
            <div class="lg"><span><i class="sw" style="background:var(--amber)"></i>Due</span><b>{{ short(fees().pending) }}</b></div>
            <div class="lg"><span><i class="sw" style="background:var(--red)"></i>Overdue</span><b>{{ short(fees().overdue) }}</b></div>
            <div class="lg"><span><app-icon name="file" style="width:12px;height:12px" />Overdue invoices</span><b>{{ fees().nOverdue }}</b></div>
            <div class="lg"><span><app-icon name="users" style="width:12px;height:12px" />Children owing</span><b>{{ fees().kidsOwing }}</b></div>
          </div>
          <div class="sub">Outstanding by program</div>
          <div class="bars">
            @for (p of feesByProgram(); track p.id) {
              <div class="bar"><span class="nm">{{ p.name }}</span><span class="tr"><i [style.width.%]="p.pct" style="background:var(--amber)"></i></span><span class="v">{{ short(p.owed) }}</span></div>
            } @empty { <p class="none">No outstanding fees.</p> }
          </div>
        </section>

        <!-- Needs attention -->
        <section class="tile span-4 row-2">
          <div class="th"><span class="tile-title"><app-icon name="bell" />Needs attention</span></div>
          <div class="att-list">
            @for (a of attention(); track a.label) {
              <a class="att" [class.zero]="!a.n" [routerLink]="a.path">
                <span class="ic" [style.background]="a.bg" [style.color]="a.fg"><app-icon [name]="a.icon" /></span>
                <span class="tx">{{ a.label }}<small>{{ a.hint }}</small></span>
                <span class="n">{{ a.n }}</span><app-icon class="go" name="chevronRight" />
              </a>
            }
          </div>
        </section>

        <!-- Staff -->
        <section class="tile span-4">
          <div class="th"><span class="tile-title"><app-icon name="users" />Staff attendance · today</span>
            <a class="open" routerLink="/staff-attendance">Open <app-icon name="arrowRight" /></a></div>
          <div class="hero-num"><b>{{ staffAtt().in }}</b><span>of {{ staffAtt().total }} staff present</span></div>
          <div class="meter" aria-hidden="true">
            <i [style.flex-grow]="staffAtt().in" style="background:var(--green)"></i><i [style.flex-grow]="staffAtt().out" style="background:var(--cyan)"></i>
            <i [style.flex-grow]="staffAtt().absent" style="background:var(--red)"></i><i [style.flex-grow]="staffAtt().leave" style="background:var(--amber)"></i>
            <i [style.flex-grow]="staffAtt().none" style="background:transparent"></i>
          </div>
          <div class="legend">
            <div class="lg"><span><i class="sw" style="background:var(--cyan)"></i>Checked out</span><b>{{ staffAtt().out }}</b></div>
            <div class="lg"><span><i class="sw" style="background:var(--amber)"></i>On leave</span><b>{{ staffAtt().leave }}</b></div>
            <div class="lg"><span><i class="sw" style="background:var(--red)"></i>Absent</span><b>{{ staffAtt().absent }}</b></div>
            <div class="lg"><span><i class="sw" style="background:var(--border-strong)"></i>Not marked</span><b>{{ staffAtt().none }}</b></div>
          </div>
        </section>

        <!-- School at a glance -->
        <section class="tile span-4">
          <div class="th"><span class="tile-title"><app-icon name="school" />School at a glance</span></div>
          <div class="kpis">
            <a class="kpi" routerLink="/children-profiles"><span><app-icon name="baby" />Students</span><b>{{ data.activeChildren().length }}</b><small>{{ data.programs().length }} programs</small></a>
            <a class="kpi" routerLink="/staff-profiles"><span><app-icon name="users" />Staff</span><b>{{ data.staff().length }}</b><small>{{ ratio() }} children per staff</small></a>
            <a class="kpi" routerLink="/parent-invite"><span><app-icon name="family" />Parents on app</span><b>{{ parentsPct() }}%</b><small>{{ parentsIn() }} of {{ data.activeChildren().length }} logged in</small></a>
            <a class="kpi" routerLink="/driver-profiles"><span><app-icon name="truck" />Drivers</span><b>{{ data.drivers().length }}</b><small>{{ routes() }} routes</small></a>
          </div>
        </section>

        <!-- Admissions -->
        <section class="tile span-4">
          <div class="th"><span class="tile-title"><app-icon name="phone" />Admissions pipeline</span>
            <a class="open" routerLink="/enquiries">Open <app-icon name="arrowRight" /></a></div>
          <div class="hero-num"><b>{{ funnel().conv }}%</b><span>conversion · {{ funnel().total }} enquiries</span></div>
          <div class="funnel">
            @for (f of funnel().rows; track f.label) {
              <div class="fn"><span>{{ f.label }}</span><span class="tr"><i [style.width.%]="f.pct" [style.background]="f.color"></i></span><b>{{ f.n }}</b></div>
            }
          </div>
        </section>

        <!-- Upcoming events -->
        <section class="tile span-4">
          <div class="th"><span class="tile-title"><app-icon name="calendar" />Upcoming events</span>
            <a class="open" routerLink="/calendar">Open <app-icon name="arrowRight" /></a></div>
          <div class="evs">
            @for (e of upcoming(); track e.id) {
              <div class="ev"><span class="cal"><b [style.background]="e.color">{{ e.date | date: 'MMM' }}</b><span>{{ e.date | date: 'd' }}</span></span>
                <div><div class="t">{{ e.title }}</div><div class="muted small">{{ e.date | date: 'EEEE' }}</div></div></div>
            } @empty { <p class="none">No upcoming events on the calendar.</p> }
          </div>
        </section>

        <!-- Recent activity -->
        <section class="tile span-12">
          <div class="th"><span class="tile-title"><app-icon name="history" />Recent activity</span>
            <a class="open" routerLink="/school-activity-log">View all <app-icon name="arrowRight" /></a></div>
          <div class="feed">
            @for (l of recent(); track l.id) {
              <div class="fi"><span class="avatar avatar-sm">{{ l.by[0] }}</span>
                <div><b>{{ l.type }}</b> · {{ l.title }}<div class="muted small">{{ l.by }} · {{ l.at | date: 'd MMM, h:mm a' }}</div></div></div>
            } @empty { <p class="none">No activity yet.</p> }
          </div>
        </section>
      </div>
    </div>
  `,
})
export class Home {
  private readonly auth = inject(AuthService);
  protected readonly data = inject(DataService);
  protected readonly now = new Date();
  protected readonly name = computed(() => this.auth.user()?.name ?? 'there');
  protected readonly greeting = computed(() => {
    const h = this.now.getHours();
    return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  });

  protected money(n: number) { return inr.format(n); }
  protected short(n: number) { return inrShort.format(n); }

  /* ---------- Attendance ---------- */
  protected readonly kids = computed(() => tally(this.data.activeChildren().map((c) => c.id), this.data.childAttendance()[todayIso()] ?? {}));
  protected readonly kidPct = computed(() => pct(this.kids().in + this.kids().out, this.kids().total));
  protected readonly staffAtt = computed(() => tally(this.data.staff().map((s) => s.id), this.data.staffAttendance()[todayIso()] ?? {}));
  protected readonly byProgram = computed(() => {
    const marks = this.data.childAttendance()[todayIso()] ?? {};
    return this.data.programs().map((p) => {
      const ids = this.data.childrenIn(p.id).map((c) => c.id);
      const present = ids.filter((id) => marks[id] && (marks[id].status === 'in' || marks[id].status === 'out')).length;
      return { id: p.id, name: p.name, total: ids.length, present, pct: pct(present, ids.length) };
    }).filter((p) => p.total > 0);
  });

  /* ---------- Fees (current academic year, same buckets as Fee Invoices) ---------- */
  protected readonly fees = computed(() => {
    const all = this.data.invoices();
    const year = all.map((i) => i.year).sort().at(-1) ?? '';
    const l = all.filter((i) => i.year === year);
    const open = (s: string[]) => l.filter((i) => s.includes(i.status)).reduce((a, i) => a + i.amount - i.paid, 0);
    const billed = l.reduce((a, i) => a + i.amount, 0);
    const paid = l.reduce((a, i) => a + i.paid, 0);
    const owing = l.filter((i) => ['due', 'partly', 'pending', 'overdue'].includes(i.status));
    return {
      year, billed, paid, pending: open(['due', 'partly', 'pending']), overdue: open(['overdue']), rate: pct(paid, billed),
      nOverdue: l.filter((i) => i.status === 'overdue').length, kidsOwing: new Set(owing.map((i) => i.childId)).size,
    };
  });
  protected readonly feesByProgram = computed(() => {
    const year = this.fees().year;
    const rows = this.data.programs().map((p) => ({
      id: p.id, name: p.name,
      owed: this.data.invoices().filter((i) => i.year === year && i.programId === p.id && ['due', 'partly', 'pending', 'overdue'].includes(i.status))
        .reduce((a, i) => a + i.amount - i.paid, 0),
    })).filter((r) => r.owed > 0).sort((a, b) => b.owed - a.owed);
    const max = rows[0]?.owed ?? 1;
    return rows.map((r) => ({ ...r, pct: pct(r.owed, max) }));
  });

  /* ---------- School ---------- */
  protected readonly parentsIn = computed(() => this.data.activeChildren().filter((c) => c.parentLoggedIn).length);
  protected readonly parentsPct = computed(() => pct(this.parentsIn(), this.data.activeChildren().length));
  protected readonly ratio = computed(() => (this.data.staff().length ? (this.data.activeChildren().length / this.data.staff().length).toFixed(1) : '0'));
  protected readonly routes = computed(() => new Set(this.data.drivers().flatMap((d) => d.routes)).size);

  protected readonly attention = computed(() => {
    const f = this.fees();
    const expDue = this.data.expenses().filter((e) => e.status === 'due' || e.status === 'overdue');
    const enq = this.data.enquiries().filter((e) => e.status === 'open' || e.status === 'followup');
    return [
      { label: 'Overdue fee invoices', hint: this.short(f.overdue) + ' overdue', n: f.nOverdue, icon: 'wallet', path: '/billing/program-invoices', bg: 'var(--red-50)', fg: 'var(--red)' },
      { label: 'Attendance not marked', hint: 'Children without a mark today', n: this.kids().none, icon: 'attendance', path: '/children-attendance', bg: 'var(--amber-50)', fg: 'var(--amber)' },
      { label: 'Unanswered parent notes', hint: 'Awaiting a reply', n: this.data.parentNotes().filter((n) => !n.reply).length, icon: 'message', path: '/parent-notes', bg: 'var(--blue-50)', fg: 'var(--blue)' },
      { label: 'Enquiries to follow up', hint: 'Open and follow-up', n: enq.length, icon: 'phone', path: '/enquiries', bg: 'var(--primary-50)', fg: 'var(--primary)' },
      { label: 'Unpaid expenses', hint: this.short(expDue.reduce((a, e) => a + e.amount, 0)) + ' due', n: expDue.length, icon: 'file', path: '/expenses', bg: 'var(--pink-50)', fg: 'var(--pink)' },
      { label: 'Low stock items', hint: '5 or fewer in stock', n: this.data.inventory().filter((i) => i.qty <= 5).length, icon: 'box', path: '/inventory/current-stock', bg: 'var(--slate-50)', fg: 'var(--slate)' },
    ];
  });

  protected readonly funnel = computed(() => {
    const e = this.data.enquiries();
    const n = (s: string) => e.filter((x) => x.status === s).length;
    const rows = [
      { label: 'Open', n: n('open'), color: 'var(--blue)' },
      { label: 'Follow-up', n: n('followup'), color: 'var(--amber)' },
      { label: 'Enrolled', n: n('enrolled'), color: 'var(--green)' },
      { label: 'Closed', n: n('closed'), color: 'var(--border-strong)' },
    ];
    const max = Math.max(1, ...rows.map((r) => r.n));
    return { total: e.length, conv: pct(n('enrolled'), e.length), rows: rows.map((r) => ({ ...r, pct: pct(r.n, max) })) };
  });

  protected readonly upcoming = computed(() => {
    const t = todayIso();
    return this.data.events().filter((e) => e.date >= t).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);
  });
  protected readonly recent = computed(() => this.data.logs().slice(0, 6));
}
