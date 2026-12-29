import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, computed, effect, inject, input, signal, viewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import { Icon } from '../shared/icon';
import { NavItem } from '../core/nav';
import { UiModeService } from '../core/ui-mode.service';
import type { Shell } from './shell';

type Sheet = 'create' | 'more' | 'notif' | 'school';

/** Top-level destinations: no back arrow, reached from the tab bar. */
const TAB_ROOTS = ['Attendance', 'Communication'];

const PULL_TRIGGER = 64;

/**
 * Phone / app layout: compact app bar, sub-page chips, floating tab bar with a
 * Create action, and bottom sheets in place of the desktop dropdowns and launcher.
 * Every action delegates to the desktop Shell so behaviour stays identical.
 */
@Component({
  selector: 'app-mobile-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon, DatePipe],
  host: {
    '(window:scroll)': 'onScroll()',
    '(window:popstate)': 'onPopState()',
    '(document:focusin)': 'onFocus($event, true)',
    '(document:focusout)': 'onFocus($event, false)',
    '(document:keydown.escape)': 'close()',
  },
  templateUrl: './mobile-shell.html',
  styleUrl: './mobile-shell.scss',
})
export class MobileShell {
  readonly host = input.required<Shell>();
  protected readonly ui = inject(UiModeService);
  private readonly router = inject(Router);

  protected readonly sheet = signal<Sheet | null>(null);
  protected readonly dragY = signal(0);
  protected readonly scrolled = signal(false);
  protected readonly typing = signal(false);
  protected readonly pull = signal(0);
  protected readonly refreshing = signal(false);
  private readonly subtabs = viewChild<ElementRef<HTMLElement>>('subtabs');

  private readonly url = toSignal(
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd), map(() => this.router.url)),
    { initialValue: this.router.url },
  );

  protected readonly isHome = computed(() => this.url().startsWith('/home'));
  protected readonly group = computed<NavItem | null>(() => this.host().activeItem());
  protected readonly isRoot = computed(() => this.isHome() || TAB_ROOTS.includes(this.group()?.label ?? ''));
  protected readonly title = computed(() => this.host().currentPage() ?? this.group()?.label ?? 'Home');
  protected readonly tab = computed(() => {
    if (this.sheet() === 'more') return 'more';
    if (this.isHome()) return 'home';
    const g = this.group()?.label;
    return g === 'Attendance' ? 'attendance' : g === 'Communication' ? 'messages' : 'more';
  });

  protected readonly createActions = [
    { label: 'Children Attendance', path: '/children-attendance', icon: 'attendance', tone: 'sky' },
    { label: 'Diary', path: '/diary', icon: 'book', tone: 'sun' },
    { label: 'Photos', path: '/photos', icon: 'camera', tone: 'coral' },
    { label: 'Videos', path: '/videos', icon: 'video', tone: 'lavender' },
    { label: 'Notice Board', path: '/notice-board', icon: 'pin', tone: 'mint' },
    { label: 'Play and Learn', path: '/play-and-learn', icon: 'puzzle', tone: 'sky' },
    { label: 'Observation', path: '/observation', icon: 'eyeScan', tone: 'lavender' },
    { label: 'Star', path: '/star', icon: 'star', tone: 'sun' },
    { label: 'Food', path: '/food', icon: 'food', tone: 'coral' },
    { label: 'Sleep', path: '/sleep', icon: 'moon', tone: 'lavender' },
    { label: 'Potty', path: '/potty', icon: 'baby', tone: 'mint' },
    { label: 'Health', path: '/health', icon: 'heart', tone: 'coral' },
  ];
  protected readonly tones = ['sky', 'sun', 'coral', 'mint', 'lavender'];

  private pullStart: number | null = null;
  /** In-app navigations since the shell opened; decides whether Back can pop history. */
  private depth = 0;

  constructor() {
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed()).subscribe(() => this.depth++);
    // Keep the active sub-page chip in view as the route changes.
    effect(() => {
      this.url();
      const bar = this.subtabs()?.nativeElement;
      if (bar) setTimeout(() => bar.querySelector<HTMLElement>('.active')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }));
    });
    const opts = { passive: true } as const;
    const start = (e: TouchEvent) => this.touchStart(e);
    const move = (e: TouchEvent) => this.touchMove(e);
    const end = () => this.touchEnd();
    window.addEventListener('touchstart', start, opts);
    window.addEventListener('touchmove', move, opts);
    window.addEventListener('touchend', end, opts);
    inject(DestroyRef).onDestroy(() => {
      window.removeEventListener('touchstart', start);
      window.removeEventListener('touchmove', move);
      window.removeEventListener('touchend', end);
      if (this.sheet()) this.close();
    });
  }

  /* ---------- Sheets (the Android back button closes them) ---------- */
  open(s: Sheet) {
    if (this.sheet() === s) { this.close(); return; }
    if (!this.sheet()) history.pushState({ ...history.state, kdSheet: true }, '');
    this.dragY.set(0);
    this.sheet.set(s);
    if (s === 'notif') this.host().unread.set(false);
  }

  close() {
    if (!this.sheet()) return;
    this.sheet.set(null);
    if (history.state?.kdSheet) history.back();
  }

  onPopState() { this.sheet.set(null); }

  /** Navigate from inside a sheet, replacing the sheet's history entry. */
  go(path: string) {
    const fromSheet = !!this.sheet() && history.state?.kdSheet;
    this.sheet.set(null);
    this.host().closeOverlays();
    this.router.navigateByUrl(path, { replaceUrl: !!fromSheet });
  }

  /** Run a shell action (assistant, tutorials…) after the sheet has closed. */
  then(run: () => void) { this.close(); setTimeout(run, 60); }

  back() {
    if (this.depth > 1) history.back();
    else this.go('/home');
  }

  openModule(g: NavItem) { this.go(g.path ?? g.children![0].path); }

  /* ---------- Sheet drag-to-dismiss ---------- */
  private dragFrom: number | null = null;
  dragStart(e: PointerEvent) { this.dragFrom = e.clientY; (e.target as HTMLElement).setPointerCapture?.(e.pointerId); }
  dragMove(e: PointerEvent) { if (this.dragFrom !== null) this.dragY.set(Math.max(0, e.clientY - this.dragFrom)); }
  dragEnd() {
    if (this.dragFrom === null) return;
    this.dragFrom = null;
    if (this.dragY() > 96) this.close(); else this.dragY.set(0);
  }

  /* ---------- Chrome state ---------- */
  onScroll() { this.scrolled.set(window.scrollY > 4); }

  onFocus(e: FocusEvent, on: boolean) {
    const t = e.target as HTMLElement | null;
    const field = !!t && (t.matches('textarea, select, [contenteditable="true"]') || (t.matches('input') && !/^(checkbox|radio|button|submit|range|file|color)$/.test((t as HTMLInputElement).type)));
    if (field) this.typing.set(on);
  }

  /* ---------- Pull to refresh ---------- */
  private touchStart(e: TouchEvent) {
    const t = e.target as HTMLElement;
    this.pullStart = !this.sheet() && !this.refreshing() && window.scrollY <= 0 && !!t.closest('.m-content') && !t.closest('.backdrop') ? e.touches[0].clientY : null;
  }
  private touchMove(e: TouchEvent) {
    if (this.pullStart === null) return;
    const dy = e.touches[0].clientY - this.pullStart;
    this.pull.set(dy > 0 && window.scrollY <= 0 ? Math.min(dy * 0.45, 96) : 0);
  }
  private async touchEnd() {
    if (this.pullStart === null) return;
    this.pullStart = null;
    if (this.pull() < PULL_TRIGGER) { this.pull.set(0); return; }
    this.refreshing.set(true);
    this.pull.set(PULL_TRIGGER);
    try { await this.host().data.reload(); } finally { this.refreshing.set(false); this.pull.set(0); }
  }
}
