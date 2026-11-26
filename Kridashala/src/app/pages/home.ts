import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DatePipe, UpperCasePipe } from '@angular/common';
import { Router } from '@angular/router';
import { Icon } from '../shared/icon';
import { Modal } from '../shared/ui';
import { AuthService } from '../core/auth.service';
import { DataService, todayIso } from '../core/data.service';

@Component({
  selector: 'app-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, Modal, DatePipe, UpperCasePipe],
  styles: `
    .hero { grid-column: span 8; grid-row: span 2; overflow: hidden; color: #f3f6f5; padding: 30px 32px 28px; border-color: var(--rail-border); justify-content: space-between;
      background: radial-gradient(90% 120% at 100% 0%, rgba(52, 195, 167, .22), transparent 55%), radial-gradient(60% 80% at 0% 100%, rgba(242, 182, 50, .10), transparent 60%), var(--rail);
      box-shadow: var(--shadow-lg); }
    .hero .blob { position: absolute; inset: 0; pointer-events: none; opacity: .6;
      background: radial-gradient(circle at 1px 1px, rgba(255, 255, 255, .07) 1px, transparent 0) 0 0 / 20px 20px;
      mask-image: linear-gradient(to left, #000 10%, transparent 70%); -webkit-mask-image: linear-gradient(to left, #000 10%, transparent 70%); }
    .greet { position: relative; align-self: flex-start; display: inline-flex; align-items: center; gap: 8px; background: rgba(242, 182, 50, .14); border: 1px solid rgba(242, 182, 50, .28);
      border-radius: 7px; padding: 4px 10px; font-size: 11px; font-weight: 600; color: #f6cd6e; letter-spacing: .06em; }
    .greet i { width: 6px; height: 6px; border-radius: 50%; background: #f2b632; box-shadow: 0 0 0 3px rgba(242, 182, 50, .2); }
    h1 { font-size: clamp(30px, 3.4vw, 46px); line-height: 1.08; font-weight: 660; letter-spacing: -.035em; margin: 18px 0 12px; position: relative; max-width: 15ch; }
    h1 span { color: #5fd8bf; }
    .lead { position: relative; font-size: 15.5px; line-height: 1.6; color: #aab6b9; max-width: 52ch; }
    .cta { position: relative; display: flex; flex-wrap: wrap; gap: 10px; margin-top: 24px; }
    .cta button { height: 42px; padding: 0 18px; border-radius: 10px; font-size: 14px; font-weight: 580; display: inline-flex; align-items: center; gap: 8px;
      transition: background-color var(--dur-fast) var(--ease-out), border-color var(--dur-fast), transform var(--dur-fast); }
    .cta button:active { transform: translateY(1px); }
    .cta app-icon { width: 16px; height: 16px; transition: transform var(--dur) var(--ease-out); }
    .cta .outline { background: rgba(255, 255, 255, .04); border: 1px solid rgba(255, 255, 255, .16); color: #f3f6f5; }
    .cta .outline:hover { background: rgba(255, 255, 255, .08); border-color: rgba(255, 255, 255, .28); }
    .cta .outline:hover app-icon { transform: translateX(3px); }
    .cta .solid { background: #34c3a7; color: #03211b; border: 0; box-shadow: 0 8px 20px -10px #34c3a7; }
    .cta .solid:hover { background: #5cd6be; }

    .today { grid-column: span 4; cursor: pointer; text-align: left; }
    .big-num { font-family: var(--font-mono); font-size: 40px; font-weight: 560; letter-spacing: -.04em; line-height: 1; color: var(--text); }
    .big-num small { font-family: var(--font-sans); font-size: 14px; letter-spacing: 0; color: var(--muted); font-weight: 500; margin-left: 6px; }
    .meter { display: flex; height: 8px; border-radius: 999px; overflow: hidden; background: var(--surface-3); gap: 2px; }
    .meter i { display: block; height: 100%; transition: flex-grow .6s var(--ease-out); }
    .legend { display: flex; flex-wrap: wrap; gap: 6px 14px; font-size: 12.5px; color: var(--muted); }
    .legend span { display: inline-flex; align-items: center; gap: 6px; }
    .legend b { color: var(--text); font-weight: 600; font-variant-numeric: tabular-nums; }
    .sw { width: 8px; height: 8px; border-radius: 3px; }

    .event { grid-column: span 4; cursor: pointer; text-align: left; }
    .ev-date { display: flex; align-items: center; gap: 14px; }
    .cal { width: 54px; flex: none; border-radius: 12px; overflow: hidden; border: 1px solid var(--border); text-align: center; background: var(--surface); }
    .cal b { display: block; background: var(--primary); color: var(--on-primary); font-size: 10.5px; letter-spacing: .08em; padding: 3px 0; }
    .cal span { display: block; font-family: var(--font-mono); font-size: 22px; font-weight: 560; padding: 4px 0 6px; }
    .ev-title { font-weight: 620; font-size: 15px; line-height: 1.3; }

    .band { grid-column: span 12; display: flex; align-items: baseline; gap: 10px; padding: 10px 4px 0; }
    .band h2 { font-size: 16px; font-weight: 640; }
    .qa { grid-column: span 3; flex-direction: row; align-items: center; gap: 12px; padding: 16px; text-align: left; color: var(--text); cursor: pointer; }
    .qa .ico { width: 42px; height: 42px; border-radius: 12px; display: grid; place-items: center; flex: none; }
    .qa .ico app-icon { width: 19px; height: 19px; }
    .qa b { display: block; font-size: 14px; font-weight: 600; }
    .qa small { color: var(--muted); font-size: 12px; }
    .qa .go { margin-left: auto; color: var(--muted-2); width: 16px; height: 16px; transition: transform var(--dur) var(--ease-out), color var(--dur-fast); }
    .qa:hover .go { transform: translateX(3px); color: var(--primary); }

    .feed { grid-column: span 5; }
    .feed-list { display: flex; flex-direction: column; }
    .fi { display: flex; gap: 10px; padding: 10px 0; border-bottom: 1px solid var(--border-2); font-size: 13.5px; line-height: 1.4; }
    .fi:last-child { border-bottom: 0; }
    .fi b { font-weight: 600; }
    .feed .more { margin-top: auto; align-self: flex-start; }

    .gives { grid-column: span 7; padding: 22px; }
    .eyebrow { font-size: 13px; font-weight: 560; color: var(--primary); }
    .big { font-size: clamp(22px, 2.2vw, 28px); line-height: 1.15; font-weight: 660; letter-spacing: -.03em; margin: 2px 0 6px; }
    .big span { color: var(--muted); }
    .features { display: grid; grid-template-columns: 1fr 1fr; gap: 1px; margin-top: 10px; background: var(--border-2); border: 1px solid var(--border-2); border-radius: var(--radius-lg); overflow: hidden; }
    .feat { position: relative; display: flex; flex-direction: column; gap: 6px; padding: 16px; background: var(--surface); transition: background-color var(--dur-fast); }
    .feat:hover { background: var(--surface-2); }
    .feat .ico { width: 34px; height: 34px; border-radius: 10px; display: grid; place-items: center; }
    .feat .ico app-icon { width: 17px; height: 17px; }
    .feat h3 { font-size: 14.5px; font-weight: 600; margin-top: 4px; }
    .feat p { color: var(--muted); line-height: 1.5; font-size: 13px; }
    .feat .arrow { position: absolute; top: 16px; right: 16px; color: var(--muted-2); transition: color var(--dur-fast), transform var(--dur) var(--ease-out); }
    .feat:hover .arrow { color: var(--primary); transform: translate(2px, -2px); }
    .feat .arrow app-icon { width: 14px; height: 14px; }
    .copy { grid-column: span 12; text-align: center; font-size: 12px; color: var(--muted-2); padding: 4px 0; }
    .video { aspect-ratio: 16/9; border-radius: 14px; color: #34c3a7; display: grid; place-items: center;
      background: radial-gradient(circle at 50% 40%, rgba(52, 195, 167, .2), transparent 60%), var(--rail); }
    .video app-icon { width: 56px; height: 56px; }
    @media (max-width: 1180px) { .hero { grid-column: span 12; grid-row: auto; } .today, .event { grid-column: span 6; } .qa { grid-column: span 6; } .feed, .gives { grid-column: span 12; } }
    @media (max-width: 560px) { .hero { padding: 24px 20px; } .features { grid-template-columns: 1fr; } .cta button { flex: 1; justify-content: center; } }
  `,
  template: `
    <div class="bento">
      <section class="tile hero">
        <div class="blob"></div>
        <div>
          <span class="greet"><i></i>{{ greeting() }}</span>
          <h1>Hi {{ name() }}!👋, <span>here's your day</span> at a glance.</h1>
          <p class="lead">Your central hub for monitoring progress, managing multiple schools, and turning data into action — effortlessly.</p>
        </div>
        <div class="cta">
          <button class="outline" (click)="go('/notice-board')">Go to Notice Board <app-icon name="arrowRight" /></button>
          <button class="solid" (click)="demo.set(true)"><app-icon name="play" /> Watch Demo</button>
        </div>
      </section>

      <button class="tile today" (click)="go('/children-attendance')">
        <span class="tile-title"><app-icon name="attendance" />Children Attendance</span>
        <div class="big-num">{{ today().in }}<small>/ {{ today().total }} present</small></div>
        <div class="meter" aria-hidden="true">
          <i [style.flex-grow]="today().in" style="background:var(--green)"></i>
          <i [style.flex-grow]="today().out" style="background:var(--cyan)"></i>
          <i [style.flex-grow]="today().absent" style="background:var(--red)"></i>
          <i [style.flex-grow]="today().leave" style="background:var(--amber)"></i>
          <i [style.flex-grow]="today().none" style="background:transparent"></i>
        </div>
        <div class="legend">
          <span><i class="sw" style="background:var(--green)"></i>In <b>{{ today().in }}</b></span>
          <span><i class="sw" style="background:var(--cyan)"></i>Out <b>{{ today().out }}</b></span>
          <span><i class="sw" style="background:var(--red)"></i>Absent <b>{{ today().absent }}</b></span>
          <span><i class="sw" style="background:var(--amber)"></i>Leave <b>{{ today().leave }}</b></span>
          <span><i class="sw" style="background:var(--border-strong)"></i>Not Marked <b>{{ today().none }}</b></span>
        </div>
      </button>

      <button class="tile event" (click)="go('/calendar')">
        <span class="tile-title"><app-icon name="calendar" />Calendar</span>
        @if (nextEvent(); as e) {
          <div class="ev-date">
            <span class="cal"><b>{{ e.date | date: 'MMM' | uppercase }}</b><span>{{ e.date | date: 'd' }}</span></span>
            <div><div class="ev-title">{{ e.title }}</div><div class="muted small">{{ e.date | date: 'EEEE, d MMM y' }}</div></div>
          </div>
        } @else { <p class="muted">No upcoming events on the calendar.</p> }
      </button>

      <div class="band"><h2>Jump back in</h2><span class="muted small">Your most-used modules</span></div>
      @for (q of quick; track q.label) {
        <button class="tile qa" (click)="go(q.path)">
          <span class="ico" [style.background]="q.bg" [style.color]="q.fg"><app-icon [name]="q.icon" /></span>
          <span><b>{{ q.label }}</b><small>{{ q.sub }}</small></span>
          <app-icon class="go" name="chevronRight" />
        </button>
      }

      <section class="tile feed">
        <span class="tile-title"><app-icon name="history" />School Activity Log</span>
        <div class="feed-list">
          @for (l of recent(); track l.id) {
            <div class="fi"><span class="avatar avatar-sm">{{ l.by[0] }}</span>
              <div><b>{{ l.type }}</b> · {{ l.title }}<div class="muted small">{{ l.by }} · {{ l.at | date: 'd MMM, h:mm a' }}</div></div></div>
          }
        </div>
        <button class="link more" (click)="go('/school-activity-log')">View all activity</button>
      </section>

      <section class="tile gives">
        <div class="eyebrow">What Kriyo gives you</div>
        <h2 class="big">Everything you need,<br><span>in one calm place.</span></h2>
        <p class="muted" style="max-width:52ch;line-height:1.5">Designed for school leaders who juggle a lot. Built to feel effortless — even on your busiest day.</p>
        <div class="features">
          @for (f of features; track f.title) {
            <div class="feat">
              <span class="ico" [style.background]="f.bg" [style.color]="f.fg"><app-icon [name]="f.icon" /></span>
              <h3>{{ f.title }}</h3><p>{{ f.text }}</p>
              <span class="arrow"><app-icon name="arrowRight" /></span>
            </div>
          }
        </div>
      </section>

      <div class="copy">Crafted for schools · Kriyo © {{ year }}</div>
    </div>
    @if (demo()) {
      <app-modal title="Kriyo product demo" wide (closed)="demo.set(false)">
        <div class="video"><app-icon name="play" [stroke]="1.5" /></div>
        <p class="muted">A quick tour of attendance, communication, activities and fee management.</p>
      </app-modal>
    }
  `,
})
export class Home {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly data = inject(DataService);
  protected readonly demo = signal(false);
  protected readonly year = new Date().getFullYear();
  protected readonly name = computed(() => this.auth.user()?.name ?? 'there');
  protected readonly greeting = computed(() => {
    const h = new Date().getHours();
    return h < 12 ? 'GOOD MORNING' : h < 17 ? 'GOOD AFTERNOON' : 'GOOD EVENING';
  });

  /** Today's children attendance, derived from the same store the Attendance page writes. */
  protected readonly today = computed(() => {
    const marks = this.data.childAttendance()[todayIso()] ?? {};
    const kids = this.data.activeChildren();
    const c = { total: kids.length, in: 0, out: 0, absent: 0, leave: 0, none: 0 };
    for (const k of kids) {
      const m = marks[k.id];
      if (!m) c.none++; else c[m.status]++;
    }
    return c;
  });
  protected readonly nextEvent = computed(() => {
    const t = todayIso();
    return this.data.events().filter((e) => e.date >= t).sort((a, b) => a.date.localeCompare(b.date))[0] ?? null;
  });
  protected readonly recent = computed(() => this.data.logs().slice(0, 5));

  protected readonly quick = [
    { label: 'Children Attendance', sub: 'Track daily attendance', icon: 'attendance', path: '/children-attendance', bg: 'var(--blue-50)', fg: 'var(--blue)' },
    { label: 'Share Media', sub: 'Share photos & videos', icon: 'camera', path: '/photos', bg: 'var(--pink-50)', fg: 'var(--pink)' },
    { label: 'Diary', sub: 'Daily notes & updates', icon: 'book', path: '/diary', bg: 'var(--primary-50)', fg: 'var(--primary)' },
    { label: 'Fee Invoices', sub: 'View billing & payments', icon: 'wallet', path: '/billing/program-invoices', bg: 'var(--amber-50)', fg: 'var(--amber)' },
  ];
  protected readonly features = [
    { title: 'Real-time analytics', text: 'Monitor the metrics that matter across every school location, live.', icon: 'chart', bg: 'var(--blue-50)', fg: 'var(--blue)' },
    { title: 'Performance tracking', text: 'Spot trends early and surface opportunities before they slip.', icon: 'trending', bg: 'var(--pink-50)', fg: 'var(--pink)' },
    { title: 'Multi-school management', text: 'Run several campuses from a single, unified control center.', icon: 'building', bg: 'var(--primary-50)', fg: 'var(--primary)' },
    { title: 'Data-driven decisions', text: 'Turn complex operational data into clear, confident actions.', icon: 'target', bg: 'var(--red-50)', fg: 'var(--red)' },
  ];

  go(path: string) { this.router.navigateByUrl(path); }
}
