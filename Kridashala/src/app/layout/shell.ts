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
import { UiModeService } from '../core/ui-mode.service';
import { MobileShell } from './mobile-shell';
import { AssistantData, Reply, STARTER_QUESTIONS, ask as askAssistant } from '../core/assistant';

@Component({
  selector: 'app-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon, Modal, FormsModule, DatePipe, MobileShell],
  host: { '(document:keydown)': 'onGlobalKey($event)' },
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell {
  readonly auth = inject(AuthService);
  readonly data = inject(DataService);
  readonly toast = inject(ToastService);
  protected readonly ui = inject(UiModeService);
  private readonly router = inject(Router);

  readonly nav = NAV;
  protected readonly menu = signal<'school' | 'notif' | 'user' | null>(null);
  protected readonly launcherOpen = signal(false);
  protected readonly paletteOpen = signal(false);
  protected readonly paletteQuery = signal('');
  protected readonly paletteIndex = signal(0);
  private readonly paletteInput = viewChild<ElementRef<HTMLInputElement>>('paletteInput');
  readonly askOpen = signal(false);
  protected readonly botTyping = signal(false);
  private readonly chatBody = viewChild<ElementRef<HTMLElement>>('chatBody');
  private readonly chatField = viewChild<ElementRef<HTMLInputElement>>('chatField');
  readonly tutorialsOpen = signal(false);
  readonly supportOpen = signal(false);
  readonly theme = signal<'light' | 'dark'>(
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
  readonly activeItem = computed<NavItem | null>(() => {
    const u = this.url();
    return NAV.find((g) => g.children?.some((c) => u.startsWith(c.path)) || (g.path && u.startsWith(g.path))) ?? null;
  });
  readonly activeGroup = computed(() => this.activeItem()?.label ?? null);
  readonly currentPage = computed(() => {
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
    effect(() => { if (this.askOpen()) setTimeout(() => this.chatField()?.nativeElement.focus()); });
    effect(() => {
      this.chat(); this.botTyping();
      const el = this.chatBody()?.nativeElement;
      if (el) setTimeout(() => el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' }));
    });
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
    else if (e.key === 'Escape') {
      if (!this.paletteOpen() && !this.launcherOpen() && !this.menu()) this.askOpen.set(false);
      this.closeOverlays();
    }
  }

  readonly notifications = computed(() => this.data.logs().slice(0, 6));
  readonly unread = signal(true);

  protected chat = signal<ChatMessage[]>([
    { from: 'bot', text: "Hi! I'm Kridaverse, your school assistant. I answer from your school's live data, right here in the browser. Ask about fees, attendance, enquiries, birthdays and more." },
  ]);
  protected chatInput = '';
  protected readonly suggestions = STARTER_QUESTIONS;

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

  sendChat() { this.ask(this.chatInput); }

  ask(text: string) {
    const q = text.trim();
    if (!q) return;
    this.chat.update((c) => [...c, { from: 'me', text: q }]);
    this.chatInput = '';
    let reply: Reply;
    try { reply = askAssistant(q, this.assistantData()); }
    catch (e) { console.error(e); reply = { text: 'Sorry, something went wrong while looking that up.' }; }
    this.pendingReplies++;
    this.botTyping.set(true);
    setTimeout(() => {
      this.botTyping.set(--this.pendingReplies > 0);
      this.chat.update((c) => [...c, { from: 'bot', ...reply }]);
    }, 450);
  }
  private pendingReplies = 0;

  openFromChat(path: string) { this.askOpen.set(false); this.go(path); }

  /** Snapshot of the loaded school data for the in-browser assistant. */
  private assistantData(): AssistantData {
    const d = this.data;
    return {
      today: todayIso(), programs: d.programs(), children: d.children(), staff: d.staff(), invoices: d.invoices(), expenses: d.expenses(),
      enquiries: d.enquiries(), events: d.events(), inventory: d.inventory(), tasks: d.tasks(), notices: d.notices(), parentNotes: d.parentNotes(),
      childAttendance: d.childAttendance(), staffAttendance: d.staffAttendance(),
    };
  }
}

type ChatMessage = { from: 'me' } & Pick<Reply, 'text'> | { from: 'bot' } & Reply;
