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
    .home { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: 20px; animation: page-in var(--dur-slow) var(--ease-out); }
    .col { display: flex; flex-direction: column; gap: 20px; min-width: 0; }
    .hero { position: relative; overflow: hidden; color: #f3f6f5; border-radius: var(--radius-xl); padding: 32px 32px 28px; border: 1px solid var(--rail-border);
      background: radial-gradient(90% 120% at 100% 0%, rgba(52, 195, 167, .22), transparent 55%), radial-gradient(60% 80% at 0% 100%, rgba(242, 182, 50, .10), transparent 60%), var(--rail);
      box-shadow: var(--shadow-lg); }
    .hero .blob { position: absolute; inset: 0; pointer-events: none; opacity: .6;
      background: radial-gradient(circle at 1px 1px, rgba(255, 255, 255, .07) 1px, transparent 0) 0 0 / 20px 20px;
      mask-image: linear-gradient(to left, #000 10%, transparent 70%); -webkit-mask-image: linear-gradient(to left, #000 10%, transparent 70%); }
    .greet { position: relative; display: inline-flex; align-items: center; gap: 8px; background: rgba(242, 182, 50, .14); border: 1px solid rgba(242, 182, 50, .28); border-radius: 7px;
      padding: 4px 10px; font-size: 11px; font-weight: 600; color: #f6cd6e; letter-spacing: .06em; }
    .greet i { width: 6px; height: 6px; border-radius: 50%; background: #f2b632; box-shadow: 0 0 0 3px rgba(242, 182, 50, .2); }
    h1 { font-size: clamp(30px, 3.4vw, 44px); line-height: 1.1; font-weight: 660; letter-spacing: -.035em; margin: 20px 0 14px; position: relative; max-width: 16ch; }
    h1 span { color: #5fd8bf; }
    .lead { position: relative; font-size: 16px; line-height: 1.6; color: #aab6b9; max-width: 54ch; }
    .cta { position: relative; display: flex; flex-wrap: wrap; gap: 10px; margin-top: 28px; }
    .cta button { height: 42px; padding: 0 18px; border-radius: 10px; font-size: 14px; font-weight: 580; display: inline-flex; align-items: center; justify-content: center; gap: 8px;
      transition: background-color var(--dur-fast) var(--ease-out), border-color var(--dur-fast), transform var(--dur-fast); }
    .cta button:active { transform: translateY(1px); }
    .cta app-icon { width: 16px; height: 16px; transition: transform var(--dur) var(--ease-out); }
    .cta .outline { background: rgba(255, 255, 255, .04); border: 1px solid rgba(255, 255, 255, .16); color: #f3f6f5; }
    .cta .outline:hover { background: rgba(255, 255, 255, .08); border-color: rgba(255, 255, 255, .28); }
    .cta .outline:hover app-icon { transform: translateX(3px); }
    .cta .solid { background: #34c3a7; color: #03211b; border: 0; box-shadow: 0 8px 20px -10px #34c3a7; }
    .cta .solid:hover { background: #5cd6be; }
    .panel { background: var(--surface); border-radius: var(--radius-xl); border: 1px solid var(--border-2); box-shadow: var(--shadow-sm); padding: 22px; }
    .panel h2 { font-size: 16px; font-weight: 620; }
    .quick { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 16px; }
    .qa { display: flex; align-items: center; gap: 12px; padding: 14px; border-radius: 14px; border: 1px solid var(--border-2); background: var(--surface-2); text-align: left; color: var(--text);
      transition: border-color var(--dur-fast), background-color var(--dur-fast), box-shadow var(--dur) var(--ease-out), transform var(--dur) var(--ease-out); }
    .qa:hover { border-color: var(--border); background: var(--surface); transform: translateY(-2px); box-shadow: var(--shadow); }
    .qa .ico { width: 38px; height: 38px; border-radius: 10px; display: grid; place-items: center; flex: none; }
    .qa .ico app-icon { width: 18px; height: 18px; }
    .qa b { display: block; font-size: 14px; font-weight: 580; color: var(--text); }
    .qa small { color: var(--muted); font-size: 12px; }
    .qa .go { margin-left: auto; color: var(--muted-2); width: 16px; height: 16px; transition: transform var(--dur) var(--ease-out), color var(--dur-fast); }
    .qa:hover .go { transform: translateX(3px); color: var(--primary); }
    .eyebrow { font-size: 13px; font-weight: 560; color: var(--primary); }
    .big { font-size: clamp(24px, 2.4vw, 30px); line-height: 1.15; font-weight: 660; letter-spacing: -.03em; margin: 6px 0 10px; }
    .big span { color: var(--muted); }
    .features { display: flex; flex-direction: column; margin-top: 4px; background: var(--surface); border: 1px solid var(--border-2); border-radius: var(--radius-xl); box-shadow: var(--shadow-sm); overflow: hidden; }
    .feat { position: relative; display: grid; grid-template-columns: 40px 1fr 28px; grid-template-rows: auto auto; column-gap: 14px; align-items: start; padding: 18px 20px; border-bottom: 1px solid var(--border-2); transition: background-color var(--dur-fast); }
    .feat:last-child { border-bottom: 0; }
    .feat:hover { background: var(--surface-2); }
    .feat .ico { grid-row: 1 / span 2; width: 40px; height: 40px; border-radius: 10px; display: grid; place-items: center; }
    .feat .ico app-icon { width: 18px; height: 18px; }
    .feat h3 { font-size: 15px; font-weight: 600; margin-bottom: 3px; }
    .feat p { grid-column: 2; color: var(--muted); line-height: 1.5; font-size: 13.5px; }
    .feat .arrow { grid-column: 3; grid-row: 1 / span 2; align-self: center; width: 28px; height: 28px; border-radius: 8px; display: grid; place-items: center; color: var(--muted-2); transition: color var(--dur-fast), transform var(--dur) var(--ease-out); }
    .feat:hover .arrow { color: var(--primary); transform: translateX(2px); }
    .feat .arrow app-icon { width: 14px; height: 14px; }
    .copy { text-align: center; font-size: 12px; color: var(--muted-2); grid-column: 1 / -1; padding: 6px 0 2px; }
    .video { aspect-ratio: 16/9; border-radius: 14px; color: #34c3a7; display: grid; place-items: center;
      background: radial-gradient(circle at 50% 40%, rgba(52, 195, 167, .2), transparent 60%), var(--rail); }
    .video app-icon { width: 56px; height: 56px; }
    @media (max-width: 1100px) { .home { grid-template-columns: 1fr; } }
    @media (max-width: 560px) { .hero { padding: 24px 20px; } .quick { grid-template-columns: 1fr; } .cta button { flex: 1; } }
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
