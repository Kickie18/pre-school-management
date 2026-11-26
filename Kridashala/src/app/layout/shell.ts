import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { Icon } from '../shared/icon';
import { Logo, Modal } from '../shared/ui';
import { NAV, NavItem } from '../core/nav';
import { AuthService } from '../core/auth.service';
import { DataService, todayIso } from '../core/data.service';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon, Logo, Modal, FormsModule, DatePipe],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell {
  protected readonly auth = inject(AuthService);
  protected readonly data = inject(DataService);
  protected readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly nav = NAV;
  protected readonly collapsed = signal(false);
  protected readonly openGroup = signal<string | null>(null);
  protected readonly menu = signal<'school' | 'notif' | 'user' | null>(null);
  protected readonly askOpen = signal(false);
  protected readonly tutorialsOpen = signal(false);
  protected readonly supportOpen = signal(false);
  protected readonly mobileNav = signal(false);
  protected readonly theme = signal<'light' | 'dark'>(
    document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light',
  );

  toggleTheme() {
    const next = this.theme() === 'dark' ? 'light' : 'dark';
    this.theme.set(next);
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('kd-theme', next); } catch { /* storage unavailable */ }
  }

  /** Close the off-canvas menu after choosing a page on small screens. */
  onSidebarClick(e: Event) {
    if ((e.target as HTMLElement).closest('a')) this.mobileNav.set(false);
  }

  private readonly url = toSignal(
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd), map(() => this.router.url)),
    { initialValue: this.router.url },
  );

  /** Group containing the current route is auto-expanded, like the original app. */
  protected readonly activeGroup = computed(() => {
    const u = this.url();
    return NAV.find((g) => g.children?.some((c) => u.startsWith(c.path)) || (g.path && u.startsWith(g.path)))?.label ?? null;
  });

  protected readonly notifications = computed(() => this.data.logs().slice(0, 6));
  protected readonly unread = signal(true);

  protected chat = signal<{ from: 'me' | 'bot'; text: string }[]>([
    { from: 'bot', text: "Hi! I'm Kriyo, your school assistant. Ask me things like \"How many children are present today?\" or \"Show overdue fees\"." },
  ]);
  protected chatInput = '';

  protected readonly tutorials = [
    { title: 'Getting started with Kriyo', len: '3:12', icon: 'play' },
    { title: 'Marking attendance in seconds', len: '1:48', icon: 'attendance' },
    { title: 'Sending diary notes & announcements', len: '2:30', icon: 'message' },
    { title: 'Sharing photos and albums', len: '2:05', icon: 'camera' },
    { title: 'Creating & tracking fee invoices', len: '4:20', icon: 'wallet' },
    { title: 'Managing enquiries & admissions', len: '3:01', icon: 'phone' },
  ];

  isOpen(g: NavItem) {
    const o = this.openGroup();
    return o === null ? this.activeGroup() === g.label : o === g.label;
  }

  clickGroup(g: NavItem) {
    if (g.path) { this.router.navigateByUrl(g.path); this.openGroup.set(g.label); return; }
    if (this.collapsed()) { this.collapsed.set(false); this.openGroup.set(g.label); return; }
    this.openGroup.set(this.isOpen(g) ? '' : g.label);
  }

  toggleMenu(m: 'school' | 'notif' | 'user') {
    this.menu.set(this.menu() === m ? null : m);
    if (m === 'notif') this.unread.set(false);
  }

  logout() { this.auth.logout(); this.router.navigateByUrl('/school-login'); }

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
