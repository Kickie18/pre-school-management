import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { Icon } from '../shared/icon';
import { Modal } from '../shared/ui';
import { NAV, NavItem } from '../core/nav';
import { AuthService } from '../core/auth.service';
import { DataService, todayIso } from '../core/data.service';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon, Modal, FormsModule, DatePipe],
  host: { '(document:keydown)': 'onGlobalKey($event)' },
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell {
  protected readonly auth = inject(AuthService);
  protected readonly data = inject(DataService);
  protected readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly nav = NAV;
  protected readonly menu = signal<'school' | 'notif' | 'user' | null>(null);
  protected readonly launcherOpen = signal(false);
  protected readonly paletteOpen = signal(false);
  protected readonly paletteQuery = signal('');
  protected readonly paletteIndex = signal(0);
  private readonly paletteInput = viewChild<ElementRef<HTMLInputElement>>('paletteInput');
  protected readonly askOpen = signal(false);
  protected readonly tutorialsOpen = signal(false);
  protected readonly supportOpen = signal(false);
  protected readonly theme = signal<'light' | 'dark'>(
    document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light',
  );

  toggleTheme() {
    const next = this.theme() === 'dark' ? 'light' : 'dark';
    this.theme.set(next);
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('kd-theme', next); } catch { /* storage unavailable */ }
  }


  private readonly url = toSignal(
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd), map(() => this.router.url)),
    { initialValue: this.router.url },
  );

  /** Module containing the current route; drives breadcrumbs and contextual tabs. */
  protected readonly activeItem = computed<NavItem | null>(() => {
    const u = this.url();
    return NAV.find((g) => g.children?.some((c) => u.startsWith(c.path)) || (g.path && u.startsWith(g.path))) ?? null;
  });
  protected readonly activeGroup = computed(() => this.activeItem()?.label ?? null);
  protected readonly currentPage = computed(() => {
    const u = this.url();
    return this.activeItem()?.children?.find((c) => u.startsWith(c.path))?.label ?? null;
  });

  /** Every page and shell action, searchable from the command palette. */
  private readonly commands = computed(() => {
    const pages = [
      { id: '/home', label: 'Home', group: 'Workspace', icon: 'grid', run: () => this.go('/home') },
      ...NAV.flatMap((g) => g.children
        ? g.children.map((c) => ({ id: c.path, label: c.label, group: g.label, icon: g.icon, run: () => this.go(c.path) }))
        : [{ id: g.path!, label: g.label, group: g.label, icon: g.icon, run: () => this.go(g.path!) }]),
    ];
    const actions = [
      { id: 'ask', label: 'Ask Kridaverse', group: 'Actions', icon: 'chat', run: () => this.askOpen.set(true) },
      { id: 'tutorials', label: 'Tutorials', group: 'Actions', icon: 'play', run: () => this.tutorialsOpen.set(true) },
      { id: 'support', label: 'Contact support', group: 'Actions', icon: 'message', run: () => this.supportOpen.set(true) },
      { id: 'theme', label: this.theme() === 'dark' ? 'Switch to light theme' : 'Switch to dark theme', group: 'Actions', icon: this.theme() === 'dark' ? 'sun' : 'moon', run: () => this.toggleTheme() },
      { id: 'activity', label: 'View all activity', group: 'Actions', icon: 'history', run: () => this.go('/school-activity-log') },
    ];
    return [...pages, ...actions];
  });
  protected readonly paletteResults = computed(() => {
    const q = this.paletteQuery().trim().toLowerCase();
    const list = this.commands();
    return (q ? list.filter((c) => (c.label + ' ' + c.group).toLowerCase().includes(q)) : list).slice(0, 12);
  });

  constructor() {
    effect(() => { if (this.paletteOpen()) setTimeout(() => this.paletteInput()?.nativeElement.focus()); });
  }

  go(path: string) { this.closeOverlays(); this.router.navigateByUrl(path); }

  closeOverlays() { this.paletteOpen.set(false); this.launcherOpen.set(false); this.menu.set(null); }

  openPalette() { this.paletteQuery.set(''); this.paletteIndex.set(0); this.launcherOpen.set(false); this.menu.set(null); this.paletteOpen.set(true); }

  toggleLauncher() { this.menu.set(null); this.launcherOpen.set(!this.launcherOpen()); }

  paletteKey(e: KeyboardEvent) {
    const n = Math.max(this.paletteResults().length, 1);
    if (e.key === 'ArrowDown') { e.preventDefault(); this.paletteIndex.set((this.paletteIndex() + 1) % n); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); this.paletteIndex.set((this.paletteIndex() - 1 + n) % n); }
    else if (e.key === 'Enter') { e.preventDefault(); this.runCommand(this.paletteIndex()); }
  }

  runCommand(i: number) {
    const c = this.paletteResults()[i];
    if (!c) return;
    this.paletteOpen.set(false);
    c.run();
  }

  onGlobalKey(e: KeyboardEvent) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (this.paletteOpen()) this.paletteOpen.set(false); else this.openPalette(); }
    else if (e.key === 'Escape') this.closeOverlays();
  }

  protected readonly notifications = computed(() => this.data.logs().slice(0, 6));
  protected readonly unread = signal(true);

  protected chat = signal<{ from: 'me' | 'bot'; text: string }[]>([
    { from: 'bot', text: "Hi! I'm Kridaverse, your school assistant. Ask me things like \"How many children are present today?\" or \"Show overdue fees\"." },
  ]);
  protected chatInput = '';

  protected readonly tutorials = [
    { title: 'Getting started with Kridaverse', len: '3:12', icon: 'play' },
    { title: 'Marking attendance in seconds', len: '1:48', icon: 'attendance' },
    { title: 'Sending diary notes & announcements', len: '2:30', icon: 'message' },
    { title: 'Sharing photos and albums', len: '2:05', icon: 'camera' },
    { title: 'Creating & tracking fee invoices', len: '4:20', icon: 'wallet' },
    { title: 'Managing enquiries & admissions', len: '3:01', icon: 'phone' },
  ];

  toggleMenu(m: 'school' | 'notif' | 'user') {
    this.launcherOpen.set(false);
    this.menu.set(this.menu() === m ? null : m);
    if (m === 'notif') this.unread.set(false);
  }

  logout() { this.auth.logout(); this.router.navigateByUrl('/school-login'); }

  async switchSchool(id: string) {
    this.menu.set(null);
    if (id === this.auth.user()?.schoolId) return;
    const err = await this.auth.switchSchool(id);
    if (err) { this.toast.error(err); return; }
    await this.data.ensureLoaded();
    await this.router.navigateByUrl('/home');
    this.toast.show(`Switched to ${this.auth.user()?.schoolName}`);
  }

  sendChat() {
    const q = this.chatInput.trim();
    if (!q) return;
    this.chat.update((c) => [...c, { from: 'me', text: q }]);
    this.chatInput = '';
    const answer = this.answer(q.toLowerCase());
    setTimeout(() => this.chat.update((c) => [...c, { from: 'bot', text: answer }]), 450);
  }

  /** Tiny rule-based assistant over the local data. */
  private answer(q: string): string {
    const d = this.data;
    const today = todayIso();
    const att = Object.values(d.childAttendance()[today] ?? {});
    if (q.includes('present') || q.includes('attendance')) {
      const p = att.filter((a) => a.status === 'in').length;
      return `Today ${p} of ${d.activeChildren().length} children are marked present, ${att.filter((a) => a.status === 'absent').length} absent and ${d.activeChildren().length - att.length} not marked yet.`;
    }
    if (q.includes('overdue') || q.includes('fee') || q.includes('invoice')) {
      const o = d.invoices().filter((i) => i.status === 'overdue');
      return `There are ${o.length} overdue invoices totalling ₹${o.reduce((s, i) => s + i.amount - i.paid, 0).toLocaleString('en-IN')}. Open Accounts → Fee Invoices for details.`;
    }
    if (q.includes('enquir')) {
      const e = d.enquiries();
      return `You have ${e.length} enquiries — ${e.filter((x) => x.status === 'open').length} open and ${e.filter((x) => x.status === 'enrolled').length} enrolled.`;
    }
    if (q.includes('staff')) return `There are ${d.staff().length} staff members across ${d.programs().length} programs.`;
    if (q.includes('child') || q.includes('student')) return `${d.activeChildren().length} active children are enrolled across ${d.programs().length} programs.`;
    if (q.includes('event') || q.includes('calendar')) {
      const up = d.events().filter((e) => e.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0];
      return up ? `Next event: "${up.title}" on ${up.date}.` : 'No upcoming events on the calendar.';
    }
    return "I can help with attendance, fees, enquiries, staff, children and events. Try asking \"How many children are present today?\"";
  }
}
