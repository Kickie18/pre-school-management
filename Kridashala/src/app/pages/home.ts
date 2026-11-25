import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Icon } from '../shared/icon';
import { Modal } from '../shared/ui';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, Modal],
  styles: `
    .home { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: 20px; background: var(--surface-2); border-radius: 24px; padding: 12px; }
    .col { display: flex; flex-direction: column; gap: 20px; }
    .hero { position: relative; overflow: hidden; background: #fff; border-radius: 24px; border: 1px solid var(--border-2); box-shadow: var(--shadow); padding: 32px; }
    .hero .blob { position: absolute; top: -60px; right: -60px; width: 256px; height: 256px; border-radius: 50%; background: linear-gradient(to right bottom, #eff6ff, transparent); }
    .greet { display: inline-flex; align-items: center; gap: 8px; background: #eff6ff; border: 1px solid #dbeafe; border-radius: 999px; padding: 4px 12px; font-size: 12px; font-weight: 600; color: #1d4ed8; letter-spacing: .06em; }
    .greet i { width: 6px; height: 6px; border-radius: 50%; background: #3b82f6; }
    h1 { font-size: 48px; line-height: 1.12; font-weight: 700; margin: 22px 0 18px; color: var(--text); position: relative; }
    h1 span { color: var(--primary); }
    .lead { font-size: 17px; line-height: 1.6; color: #4b5563; max-width: 560px; }
    .cta { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin-top: 28px; }
    .cta button { height: 64px; border-radius: 12px; font-size: 16px; font-weight: 500; display: inline-flex; align-items: center; justify-content: center; gap: 10px; }
    .cta .outline { background: #fff; border: 1px solid var(--primary); color: var(--text); }
    .cta .outline:hover { background: var(--primary-50); }
    .cta .solid { background: var(--grad); color: #fff; border: 0; }
    .cta .solid:hover { filter: brightness(1.05); }
    .panel { background: #fff; border-radius: 24px; border: 1px solid var(--border-2); box-shadow: var(--shadow); padding: 24px; }
    .panel h2 { font-size: 16px; }
    .quick { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 16px; }
    .qa { display: flex; align-items: center; gap: 12px; padding: 16px; border-radius: 16px; border: 1px solid #d1d5db; background: #fafafa; text-align: left; transition: all .15s; }
    .qa:hover { border-color: var(--primary); background: #fff; transform: translateY(-1px); box-shadow: var(--shadow-sm); }
    .qa .ico { width: 40px; height: 40px; border-radius: 12px; display: grid; place-items: center; flex: none; }
    .qa b { display: block; font-size: 14px; color: var(--text); }
    .qa small { color: var(--muted); font-size: 12px; }
    .qa .go { margin-left: auto; color: var(--muted-2); width: 16px; height: 16px; }
    .eyebrow { font-size: 12px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: #2563eb; }
    .big { font-size: 30px; line-height: 1.2; font-weight: 600; margin: 10px 0 12px; }
    .big span { color: var(--muted-2); }
    .features { display: flex; flex-direction: column; gap: 14px; margin-top: 8px; }
    .feat { position: relative; background: #fff; border: 1px solid var(--border-2); border-radius: 16px; padding: 24px; box-shadow: var(--shadow-sm); transition: all .2s; }
    .feat:hover { box-shadow: var(--shadow); transform: translateY(-2px); }
    .feat .ico { width: 44px; height: 44px; border-radius: 12px; display: grid; place-items: center; margin-bottom: 14px; }
    .feat h3 { font-size: 16px; margin-bottom: 6px; }
    .feat p { color: var(--muted); line-height: 1.5; }
    .feat .arrow { position: absolute; top: 24px; right: 24px; width: 24px; height: 24px; border-radius: 50%; border: 1px solid var(--border); display: grid; place-items: center; color: var(--muted-2); }
    .feat .arrow app-icon { width: 12px; height: 12px; }
    .copy { text-align: center; font-size: 12px; color: var(--muted-2); grid-column: 1 / -1; padding: 6px 0 2px; }
    .video { aspect-ratio: 16/9; border-radius: 14px; background: var(--grad); color: #fff; display: grid; place-items: center; }
    .video app-icon { width: 64px; height: 64px; }
    @media (max-width: 1100px) { .home { grid-template-columns: 1fr; } }
  `,
  template: `
    <div class="home">
      <div class="col">
        <section class="hero">
          <div class="blob"></div>
          <span class="greet"><i></i>{{ greeting() }}</span>
          <h1>Hi {{ name() }}!👋, <span>here's your day</span> at a glance.</h1>
          <p class="lead">Your central hub for monitoring progress, managing multiple schools, and turning data into action — effortlessly.</p>
          <div class="cta">
            <button class="outline" (click)="go('/notice-board')">Go to Notice Board <app-icon name="arrowRight" /></button>
            <button class="solid" (click)="demo.set(true)"><app-icon name="play" /> Watch Demo</button>
          </div>
        </section>
        <section class="panel">
          <h2>Jump back in</h2>
          <p class="muted small">Your most-used modules</p>
          <div class="quick">
            @for (q of quick; track q.label) {
              <button class="qa" (click)="go(q.path)">
                <span class="ico" [style.background]="q.bg" [style.color]="q.fg"><app-icon [name]="q.icon" /></span>
                <span><b>{{ q.label }}</b><small>{{ q.sub }}</small></span>
                <app-icon class="go" name="chevronRight" />
              </button>
            }
          </div>
        </section>
      </div>
      <div class="col">
        <section style="padding:8px 4px 0">
          <div class="eyebrow">What Kriyo gives you</div>
          <h2 class="big">Everything you need,<br><span>in one calm place.</span></h2>
          <p class="muted" style="max-width:420px;line-height:1.5">Designed for school leaders who juggle a lot. Built to feel effortless — even on your busiest day.</p>
        </section>
        <div class="features">
          @for (f of features; track f.title) {
            <div class="feat">
              <span class="ico" [style.background]="f.bg" [style.color]="f.fg"><app-icon [name]="f.icon" /></span>
              <h3>{{ f.title }}</h3><p>{{ f.text }}</p>
              <span class="arrow"><app-icon name="arrowRight" /></span>
            </div>
          }
        </div>
      </div>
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
  protected readonly demo = signal(false);
  protected readonly year = new Date().getFullYear();
  protected readonly name = computed(() => this.auth.user()?.name ?? 'there');
  protected readonly greeting = computed(() => {
    const h = new Date().getHours();
    return h < 12 ? 'GOOD MORNING' : h < 17 ? 'GOOD AFTERNOON' : 'GOOD EVENING';
  });

  protected readonly quick = [
    { label: 'Children Attendance', sub: 'Track daily attendance', icon: 'attendance', path: '/children-attendance', bg: '#eff6ff', fg: '#2563eb' },
    { label: 'Share Media', sub: 'Share photos & videos', icon: 'camera', path: '/photos', bg: '#f5f3ff', fg: '#7c3aed' },
    { label: 'Diary', sub: 'Daily notes & updates', icon: 'book', path: '/diary', bg: '#ecfdf5', fg: '#059669' },
    { label: 'Fee Invoices', sub: 'View billing & payments', icon: 'wallet', path: '/billing/program-invoices', bg: '#fffbeb', fg: '#d97706' },
  ];
  protected readonly features = [
    { title: 'Real-time analytics', text: 'Monitor the metrics that matter across every school location, live.', icon: 'chart', bg: '#eff6ff', fg: '#2563eb' },
    { title: 'Performance tracking', text: 'Spot trends early and surface opportunities before they slip.', icon: 'trending', bg: '#f5f3ff', fg: '#7c3aed' },
    { title: 'Multi-school management', text: 'Run several campuses from a single, unified control center.', icon: 'building', bg: '#ecfdf5', fg: '#059669' },
    { title: 'Data-driven decisions', text: 'Turn complex operational data into clear, confident actions.', icon: 'target', bg: '#fff1f2', fg: '#e11d48' },
  ];

  go(path: string) { this.router.navigateByUrl(path); }
}
