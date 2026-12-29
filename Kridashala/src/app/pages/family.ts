import { DatePipe, CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService, MediaUrlPipe, apiErrorMessage } from '../core/api';
import { AuthService } from '../core/auth.service';
import { iso, todayIso } from '../core/data.service';
import { Icon } from '../shared/icon';
import { Scene } from '../shared/scene';

interface Child { id: string; name: string; regId: string; programName: string; dateOfBirth: string | null; }
interface FeedItem { id: string; title: string; details: string; byName: string; occurredAt: string; childNames: string[]; media: { url: string; fileName: string | null }[]; }
interface Attendance { date: string; status: string | null; time: string | null; }
interface Notice { id: string; title: string; body: string; author: string; postedAt: string; important: boolean; }
interface Event { id: string; title: string; date: string; description: string; }
interface Invoice { id: string; number: string; title: string; childName: string; amount: number; balance: number; status: string; dueDate: string; }
interface Note { id: string; childName: string; text: string; sentAt: string; reply: string | null; }
type Tab = 'children' | 'feed' | 'attendance' | 'notices' | 'events' | 'invoices' | 'notes';

const STATUS: Record<string, { label: string; tone: string }> = {
  in: { label: 'Checked in', tone: 'good' }, out: { label: 'Checked out', tone: 'info' },
  absent: { label: 'Absent', tone: 'bad' }, leave: { label: 'On leave', tone: 'warn' },
  paid: { label: 'Paid', tone: 'good' }, refund: { label: 'Refund', tone: 'info' }, clearance: { label: 'Clearance', tone: 'info' },
  due: { label: 'Due', tone: 'warn' }, pending: { label: 'Pending', tone: 'warn' }, partly: { label: 'Partly paid', tone: 'warn' },
  overdue: { label: 'Overdue', tone: 'bad' },
};
const TONES = ['sky', 'sun', 'coral', 'mint', 'lavender'];
const IMAGE = /\.(jpe?g|png|gif|webp|avif)$/i;

/** Parent app ("Families" portal, Android only): a phone-first layout over the family API. */
@Component({
  selector: 'app-family',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, CurrencyPipe, FormsModule, MediaUrlPipe, Icon, Scene],
  styleUrls: ['./family.scss', './family-tabs.scss'],
  template: `
    <header class="bar" [class.on-hero]="tab() === 'children'">
      @if (tab() === 'notices' || tab() === 'events') {
        <button type="button" class="ib" (click)="tab.set('children')" aria-label="Back"><app-icon name="chevronLeft" /></button>
        <span class="bar-text"><small>{{ auth.user()?.schoolName }}</small><b>{{ tab() === 'notices' ? 'Notices' : 'Upcoming events' }}</b></span>
      } @else {
        <img class="mark" src="app-logo.png" alt="" width="40" height="40" />
        <span class="bar-text"><small>Kridaverse Families</small><b>{{ title() }}</b></span>
      }
      <button type="button" class="ib" (click)="load()" [disabled]="loading()" aria-label="Refresh"><app-icon name="refresh" [class.spin]="loading()" /></button>
      <button type="button" class="ib" (click)="logout()" aria-label="Log out"><app-icon name="logout" /></button>
    </header>

    <main class="family" [attr.data-tab]="tab()">
      @if (loading() && !children().length) {
        <div class="skel" role="status" aria-label="Loading family information"><i class="tall"></i><i></i><i></i></div>
      } @else if (error()) {
        <div class="state" role="alert"><span class="state-ico"><app-icon name="info" /></span><p>{{ error() }}</p><button class="btn-soft" type="button" (click)="load()">Try again</button></div>
      } @else {
        @switch (tab()) {
          @case ('children') {
            <section class="hero view">
              <app-scene />
              <div class="hero-copy">
                <p>{{ now | date: 'EEEE, d MMMM' }}</p>
                <h1>{{ greeting() }},<br /><span class="hl">{{ firstName() }}<svg viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden="true"><path d="M3 9c30-8 62-8 96-2s70 5 98-3" /></svg></span></h1>
                @if ((auth.user()?.schools?.length ?? 0) > 1) {
                  <label class="school"><span class="vh">School</span><app-icon name="school" />
                    <select [ngModel]="auth.user()?.schoolId" [disabled]="loading() || feedBusy() || sending() || attendanceLoading()" (ngModelChange)="switchSchool($event)">
                      @for (school of auth.user()?.schools; track school.id) { <option [value]="school.id">{{ school.name }}</option> }
                    </select>
                  </label>
                } @else { <p class="school"><app-icon name="school" />{{ auth.user()?.schoolName }}</p> }
              </div>
            </section>

            @if (children().length) {
              <section class="today view" [attr.data-state]="statusOf(todayMark()?.status).tone">
                <div class="kids" role="group" aria-label="Your children">
                  @for (child of children(); track child.id; let i = $index) {
                    <button type="button" class="kid" [class.on]="child.id === selectedChild()" [attr.aria-pressed]="child.id === selectedChild()" [attr.data-tone]="tone(i)" (click)="selectChild(child.id)">
                      <span class="ring"><span class="av">{{ child.name[0] }}</span></span><span class="kn">{{ child.name.split(' ')[0] }}</span>
                    </button>
                  }
                </div>
                @if (selected(); as c) {
                  <div class="today-main">
                    <div class="today-who">
                      <h2>{{ c.name }}</h2>
                      <p>{{ c.programName || 'No program assigned' }} · {{ c.regId }}</p>
                      @if (c.dateOfBirth) { <p class="bday"><app-icon name="star" />{{ ageOf(c.dateOfBirth) }} · Birthday {{ c.dateOfBirth | date:'d MMM' }}</p> }
                    </div>
                    <button type="button" class="status" (click)="tab.set('attendance')">
                      <span class="pulse" aria-hidden="true"></span>
                      <small>Today</small>
                      <b>{{ attendanceLoading() ? '…' : todayMark()?.status ? statusOf(todayMark()!.status).label : 'Not marked' }}</b>
                      @if (todayMark()?.time) { <small>at {{ hm(todayMark()!.time) }}</small> }
                    </button>
                  </div>
                }
              </section>
            } @else { <p class="state view">No active children are linked to your account.</p> }

            <nav class="quick view" aria-label="Shortcuts">
              <button type="button" data-tone="sky" (click)="tab.set('notes')"><span class="q-ico"><app-icon name="message" /></span>Message<br />school</button>
              <button type="button" data-tone="sun" (click)="tab.set('invoices')"><span class="q-ico"><app-icon name="wallet" />@if (openInvoices()) { <i class="badge-n">{{ openInvoices() }}</i> }</span>Fees</button>
              <button type="button" data-tone="coral" (click)="tab.set('notices')"><span class="q-ico"><app-icon name="pin" />@if (importantCount()) { <i class="badge-n">{{ importantCount() }}</i> }</span>Notices</button>
              <button type="button" data-tone="mint" (click)="tab.set('events')"><span class="q-ico"><app-icon name="calendar" /></span>Events</button>
            </nav>

            @if (balanceDue() > 0) {
              <button type="button" class="due view" (click)="tab.set('invoices')">
                <span class="due-ico"><app-icon name="wallet" /></span>
                <span class="due-tx"><b>{{ balanceDue() | currency:'INR':'symbol':'1.0-0' }} due</b><small>{{ openInvoices() }} unpaid {{ openInvoices() === 1 ? 'invoice' : 'invoices' }} · next {{ nextDue() | date:'d MMM' }}</small></span>
                <span class="due-go">Pay info<app-icon name="chevronRight" /></span>
              </button>
            }

            <section class="view">
              <h2 class="sec">Moments @if (feed().length) { <button type="button" class="see" (click)="tab.set('feed')">View feed</button> }</h2>
              @if (feed().length) {
                <div class="moments">
                  @for (item of feed().slice(0, 8); track item.id; let i = $index) {
                    <button type="button" class="moment" [class.has-img]="!!cover(item)" [attr.data-tone]="tone(i + 1)" (click)="tab.set('feed')">
                      @if (cover(item); as m) { <img [src]="m.url | mediaUrl" [alt]="item.title" loading="lazy" /> }
                      @else { <span class="m-ico"><app-icon name="sparkles" /></span> }
                      <span class="m-cap"><b>{{ item.title }}</b><small>{{ item.occurredAt | date:'d MMM' }}</small></span>
                    </button>
                  }
                </div>
              } @else { <p class="state soft"><span class="state-ico"><app-icon name="camera" /></span>Photos and updates from class will appear here.</p> }
            </section>

            <section class="view">
              <h2 class="sec">Notices @if (notices().length) { <button type="button" class="see" (click)="tab.set('notices')">See all</button> }</h2>
              @for (notice of notices().slice(0, 2); track notice.id) {
                <article class="notice" [class.imp]="notice.important">
                  @if (notice.important) { <span class="flag"><app-icon name="bell" />Important</span> }
                  <h3>{{ notice.title }}</h3>
                  <p class="clamp">{{ preview(notice.body) }}</p>
                  <p class="meta"><span class="mini-av">{{ notice.author[0] }}</span>{{ notice.author }} · {{ notice.postedAt | date:'d MMM' }}</p>
                </article>
              } @empty { <p class="state soft">There are no notices.</p> }
            </section>

            <section class="view">
              <h2 class="sec">Upcoming events @if (events().length) { <button type="button" class="see" (click)="tab.set('events')">See all</button> }</h2>
              @if (events().length) {
                <div class="rail">
                  @for (event of events(); track event.id; let i = $index) {
                    <article class="ticket" [attr.data-tone]="tone(i + 2)">
                      <span class="stub"><b>{{ event.date | date:'MMM' }}</b><span>{{ event.date | date:'d' }}</span><small>{{ event.date | date:'EEE' }}</small></span>
                      <div><h3>{{ event.title }}</h3><p class="meta">{{ daysTo(event.date) }}</p></div>
                    </article>
                  }
                </div>
              } @else { <p class="state soft">There are no upcoming events.</p> }
            </section>
          }

          @case ('feed') {
            <section class="view"><h2 class="vh">Activity feed</h2>
              @for (item of feed(); track item.id) {
                <article class="post">
                  <header><span class="by" aria-hidden="true">{{ item.byName[0] }}</span><div><b>{{ item.byName }}</b><p class="meta">{{ item.occurredAt | date:'d MMM, h:mm a' }}</p></div></header>
                  @if (images(item).length) {
                    <div class="carousel">
                      @for (media of images(item); track $index) {
                        <a [href]="media.url | mediaUrl" target="_blank" rel="noopener noreferrer"><img [src]="media.url | mediaUrl" [alt]="media.fileName || item.title" loading="lazy" /></a>
                      }
                    </div>
                    @if (images(item).length > 1) { <p class="count"><app-icon name="image" />{{ images(item).length }} photos · swipe</p> }
                  }
                  <div class="post-body">
                    <h3>{{ item.title }}</h3>
                    @if (item.details) { <p>{{ item.details }}</p> }
                    @for (media of files(item); track $index) {
                      <a class="file" [href]="media.url | mediaUrl" target="_blank" rel="noopener noreferrer"><app-icon name="paperclip" />{{ media.fileName || 'Open attachment' }}</a>
                    }
                    <p class="tags">@for (n of item.childNames; track n) { <span>{{ n }}</span> }</p>
                  </div>
                </article>
              } @empty { <div class="state"><span class="state-ico"><app-icon name="image" /></span><p>No activities have been shared yet.</p></div> }
              @if (moreFeed()) { <button type="button" class="btn-soft wide" [disabled]="feedBusy()" (click)="loadMoreFeed()">{{ feedBusy() ? 'Loading...' : 'Load more' }}</button> }
            </section>
          }

          @case ('attendance') {
            <section class="view"><h2 class="vh">Attendance</h2>
              @if (children().length) {
                @if (children().length > 1) {
                  <div class="pick" role="group" aria-label="Child">
                    @for (child of children(); track child.id) {
                      <button type="button" [class.on]="child.id === selectedChild()" [attr.aria-pressed]="child.id === selectedChild()" (click)="selectChild(child.id)">{{ child.name }}</button>
                    }
                  </div>
                }
                @if (attendanceLoading()) { <div class="skel" role="status" aria-label="Loading attendance"><i class="tall"></i><i></i></div> }
                @else if (attendanceError()) { <div class="state" role="alert"><p>{{ attendanceError() }}</p><button type="button" class="btn-soft" (click)="selectChild(selectedChild())">Try again</button></div> }
                @else {
                  <div class="att-hero">
                    <div class="ring-chart" [style.--p]="tally().rate" role="img" [attr.aria-label]="tally().rate + '% present on marked days'"><b>{{ tally().rate }}%</b><small>present</small></div>
                    <div class="att-legend">
                      <h3>{{ childName() }}</h3><p class="meta">Last 30 days</p>
                      <span data-state="good"><i></i>Present <b>{{ tally().present }}</b></span>
                      <span data-state="bad"><i></i>Absent <b>{{ tally().absent }}</b></span>
                      <span data-state="warn"><i></i>On leave <b>{{ tally().leave }}</b></span>
                    </div>
                  </div>
                  <div class="cal-card">
                    <div class="cal-grid" aria-hidden="true">
                      @for (d of weekdays; track $index) { <span class="wd">{{ d }}</span> }
                      @for (cell of calendar(); track cell.key) {
                        <span class="cell" [class.blank]="!cell.day" [class.is-today]="cell.today" [attr.data-state]="cell.tone">{{ cell.day }}</span>
                      }
                    </div>
                  </div>
                  <h3 class="sec small">History</h3>
                  <div class="days">
                    @for (mark of attendance(); track mark.date) {
                      <article class="day">
                        <span class="dd"><b>{{ mark.date | date:'d' }}</b><small>{{ mark.date | date:'EEE' }}</small></span>
                        <span class="dm">{{ mark.date | date:'MMMM y' }}</span>
                        <span class="pill" [attr.data-state]="statusOf(mark.status).tone">{{ mark.status ? statusOf(mark.status).label : 'Unmarked' }}@if (mark.time) { · {{ hm(mark.time) }} }</span>
                      </article>
                    } @empty { <p class="state">No attendance records in the last 30 days.</p> }
                  </div>
                }
              } @else { <p class="state">No active children are linked to your account.</p> }
            </section>
          }

          @case ('notices') {
            <section class="view"><h2 class="vh">Notices</h2>
              @for (notice of notices(); track notice.id) {
                <article class="notice" [class.imp]="notice.important">
                  @if (notice.important) { <span class="flag"><app-icon name="bell" />Important</span> }
                  <h3>{{ notice.title }}</h3><p>{{ notice.body }}</p>
                  <p class="meta"><span class="mini-av">{{ notice.author[0] }}</span>{{ notice.author }} · {{ notice.postedAt | date:'mediumDate' }}</p>
                </article>
              } @empty { <p class="state">There are no notices.</p> }
            </section>
          }

          @case ('events') {
            <section class="view"><h2 class="vh">Upcoming events</h2>
              @for (event of events(); track event.id; let i = $index) {
                <article class="ticket wide" [attr.data-tone]="tone(i + 2)">
                  <span class="stub"><b>{{ event.date | date:'MMM' }}</b><span>{{ event.date | date:'d' }}</span><small>{{ event.date | date:'EEE' }}</small></span>
                  <div><h3>{{ event.title }}</h3><p class="meta">{{ event.date | date:'fullDate' }} · {{ daysTo(event.date) }}</p>@if (event.description) { <p class="desc">{{ event.description }}</p> }</div>
                </article>
              } @empty { <p class="state">There are no upcoming events.</p> }
            </section>
          }

          @case ('invoices') {
            <section class="view"><h2 class="vh">Invoices</h2>
              <div class="wallet" [class.clear]="!balanceDue()">
                <div class="w-top"><span>{{ balanceDue() ? 'Balance due' : 'All fees paid' }}</span><app-icon [name]="balanceDue() ? 'wallet' : 'checkCircle'" /></div>
                <b>{{ balanceDue() | currency:'INR':'symbol':'1.0-0' }}</b>
                <div class="w-bar" role="img" [attr.aria-label]="paidPct() + '% of fees paid'"><i [style.width.%]="paidPct()"></i></div>
                <div class="w-foot"><span>Paid {{ totalPaid() | currency:'INR':'symbol':'1.0-0' }} of {{ totalBilled() | currency:'INR':'symbol':'1.0-0' }}</span><span>{{ paidPct() }}%</span></div>
              </div>
              <h3 class="sec small">{{ invoices().length }} {{ invoices().length === 1 ? 'invoice' : 'invoices' }}</h3>
              @for (invoice of invoices(); track invoice.id) {
                <article class="inv" [attr.data-state]="statusOf(invoice.status).tone">
                  <span class="inv-ico"><app-icon name="file" /></span>
                  <div class="inv-main">
                    <div class="inv-top"><h3>{{ invoice.title }}</h3><span class="pill" [attr.data-state]="statusOf(invoice.status).tone">{{ statusOf(invoice.status).label }}</span></div>
                    <p class="meta">{{ invoice.childName }} · {{ invoice.number }} · Due {{ invoice.dueDate | date:'mediumDate' }}</p>
                    <div class="inv-amt"><span>Total <b>{{ invoice.amount | currency:'INR':'symbol':'1.2-2' }}</b></span><span>Balance <b [class.owe]="invoice.balance > 0">{{ invoice.balance | currency:'INR':'symbol':'1.2-2' }}</b></span></div>
                  </div>
                </article>
              } @empty { <p class="state">There are no invoices.</p> }
            </section>
          }

          @case ('notes') {
            <section class="view chat"><h2 class="vh">Messages to school</h2>
              <div class="chat-head"><span class="chat-av"><app-icon name="school" /></span><div><b>{{ auth.user()?.schoolName }}</b><small>Teachers reply here</small></div></div>
              @for (note of notesAsc(); track note.id) {
                <div class="thread">
                  <p class="stamp">{{ note.childName }} · {{ note.sentAt | date:'d MMM, h:mm a' }}</p>
                  <p class="bub me">{{ note.text }}</p>
                  @if (note.reply) { <p class="bub them"><strong>School reply</strong>{{ note.reply }}</p> }
                  @else { <p class="seen"><app-icon name="clock" />Waiting for a reply</p> }
                </div>
              } @empty { <div class="state soft"><span class="state-ico"><app-icon name="message" /></span><p>No messages yet.</p><small>Ask about pick-ups, meals or anything else.</small></div> }
              @if (children().length) {
                <form class="compose" (ngSubmit)="sendNote()">
                  @if (noteError()) { <p role="alert" class="error">{{ noteError() }}</p> }
                  <label for="note-child" class="vh">About</label>
                  <select id="note-child" name="child" [(ngModel)]="noteChild" class="about">
                    @for (child of children(); track child.id) { <option [value]="child.id">About {{ child.name }}</option> }
                  </select>
                  <label for="note" class="vh">Message</label>
                  <div class="send-row">
                    <textarea id="note" name="note" [(ngModel)]="noteText" maxlength="2000" rows="1" placeholder="Message the school…" required></textarea>
                    <button type="submit" class="send" [disabled]="sending()" [attr.aria-label]="sending() ? 'Sending...' : 'Send message'"><app-icon name="send" /></button>
                  </div>
                </form>
              }
            </section>
          }
        }
      }
    </main>

    <nav class="tabbar" aria-label="Family sections">
      @for (item of navTabs; track item.id) {
        <button type="button" [class.active]="isActive(item.id)" [attr.aria-current]="isActive(item.id) ? 'page' : null" (click)="tab.set(item.id)">
          <span class="ti"><app-icon [name]="item.icon" /></span><span class="tl">{{ item.label }}</span>
        </button>
      }
    </nav>
  `,
})
export class Family {
  protected readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  protected readonly tabs: { id: Tab; label: string }[] = [
    { id: 'children', label: 'Children' }, { id: 'feed', label: 'Feed' }, { id: 'attendance', label: 'Attendance' },
    { id: 'notices', label: 'Notices' }, { id: 'events', label: 'Events' }, { id: 'invoices', label: 'Invoices' }, { id: 'notes', label: 'Messages' },
  ];
  /** Bottom tab bar; Notices and Events open from Home. */
  protected readonly navTabs: { id: Tab; label: string; icon: string }[] = [
    { id: 'children', label: 'Home', icon: 'school' }, { id: 'feed', label: 'Feed', icon: 'image' }, { id: 'attendance', label: 'Attendance', icon: 'attendance' },
    { id: 'invoices', label: 'Fees', icon: 'wallet' }, { id: 'notes', label: 'Messages', icon: 'message' },
  ];
  protected readonly tab = signal<Tab>('children');
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly children = signal<Child[]>([]);
  protected readonly feed = signal<FeedItem[]>([]);
  protected readonly notices = signal<Notice[]>([]);
  protected readonly events = signal<Event[]>([]);
  protected readonly invoices = signal<Invoice[]>([]);
  protected readonly notes = signal<Note[]>([]);
  protected readonly attendance = signal<Attendance[]>([]);
  protected readonly selectedChild = signal('');
  protected readonly attendanceLoading = signal(false);
  protected readonly attendanceError = signal('');
  protected readonly moreFeed = signal(false);
  protected readonly feedBusy = signal(false);
  protected readonly sending = signal(false);
  protected readonly noteError = signal('');
  private feedPage = 1;
  noteChild = '';
  noteText = '';

  /* ---------- Presentation helpers ---------- */
  protected readonly now = new Date();
  protected readonly weekdays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  protected readonly firstName = computed(() => (this.auth.user()?.name ?? 'there').split(' ')[0]);
  protected readonly greeting = computed(() => {
    const h = this.now.getHours();
    return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  });
  protected readonly title = computed(() => {
    const t = this.tab();
    return t === 'children' ? 'Home' : t === 'invoices' ? 'Fees' : this.tabs.find((x) => x.id === t)?.label ?? '';
  });
  protected readonly selected = computed(() => this.children().find((c) => c.id === this.selectedChild()) ?? null);
  protected readonly childName = computed(() => this.selected()?.name ?? '');
  private readonly marks = computed(() => new Map(this.attendance().map((a) => [a.date.slice(0, 10), a])));
  protected readonly todayMark = computed(() => this.marks().get(todayIso()) ?? null);
  protected readonly tally = computed(() => {
    const a = this.attendance();
    const n = (...s: string[]) => a.filter((m) => m.status && s.includes(m.status.toLowerCase())).length;
    const present = n('in', 'out'), absent = n('absent'), leave = n('leave');
    const marked = present + absent + leave;
    return { present, absent, leave, rate: marked ? Math.round((present / marked) * 100) : 0 };
  });
  /** Last 30 days laid out on a Sunday-first calendar grid. */
  protected readonly calendar = computed(() => {
    const marks = this.marks();
    const end = new Date(); end.setHours(0, 0, 0, 0);
    const start = new Date(end); start.setDate(end.getDate() - 29);
    const cells: { key: string; day: number | null; tone: string | null; today: boolean }[] = [];
    for (let i = 0; i < start.getDay(); i++) cells.push({ key: 'b' + i, day: null, tone: null, today: false });
    for (const d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const k = iso(d);
      const s = marks.get(k)?.status;
      cells.push({ key: k, day: d.getDate(), tone: s ? this.statusOf(s).tone : null, today: k === todayIso() });
    }
    return cells;
  });
  protected readonly balanceDue = computed(() => this.invoices().reduce((sum, i) => sum + Math.max(0, i.balance), 0));
  protected readonly totalBilled = computed(() => this.invoices().reduce((sum, i) => sum + i.amount, 0));
  protected readonly totalPaid = computed(() => Math.max(0, this.totalBilled() - this.balanceDue()));
  protected readonly paidPct = computed(() => (this.totalBilled() ? Math.round((this.totalPaid() / this.totalBilled()) * 100) : 100));
  protected readonly openInvoices = computed(() => this.invoices().filter((i) => i.balance > 0).length);
  protected readonly nextDue = computed(() => this.invoices().filter((i) => i.balance > 0).map((i) => i.dueDate).sort()[0] ?? null);
  protected readonly importantCount = computed(() => this.notices().filter((n) => n.important).length);
  protected readonly notesAsc = computed(() => [...this.notes()].reverse());

  protected isActive(id: Tab) { const t = this.tab(); return t === id || (id === 'children' && (t === 'notices' || t === 'events')); }
  protected statusOf(s: string | null | undefined) { return STATUS[(s ?? '').toLowerCase()] ?? { label: s ?? 'Not marked', tone: 'none' }; }
  protected tone(i: number) { return TONES[i % TONES.length]; }
  protected hm(t: string | null) { return t ? t.slice(0, 5) : ''; }
  protected preview(s: string) { return s.replace(/\s+/g, ' ').trim(); }
  protected images(item: FeedItem) { return item.media.filter((m) => IMAGE.test(m.fileName || m.url)); }
  protected files(item: FeedItem) { return item.media.filter((m) => !IMAGE.test(m.fileName || m.url)); }
  protected cover(item: FeedItem) { return this.images(item)[0] ?? null; }
  protected ageOf(dob: string) {
    const b = new Date(dob), n = new Date();
    let m = (n.getFullYear() - b.getFullYear()) * 12 + n.getMonth() - b.getMonth() - (n.getDate() < b.getDate() ? 1 : 0);
    m = Math.max(0, m);
    return m < 24 ? `${m} months` : `${Math.floor(m / 12)} yrs ${m % 12} mo`;
  }
  protected daysTo(date: string) {
    const d = Math.round((new Date(date.slice(0, 10)).getTime() - new Date(todayIso()).getTime()) / 86400000);
    return d <= 0 ? 'Today' : d === 1 ? 'Tomorrow' : `In ${d} days`;
  }

  constructor() { void this.load(); }

  protected async load() {
    this.loading.set(true);
    this.error.set('');
    try {
      const [children, feed, notices, events, invoices, notes] = await Promise.all([
        this.api.get<Child[]>('/family/children'), this.api.get<FeedItem[]>('/family/feed'),
        this.api.get<Notice[]>('/family/notices'), this.api.get<Event[]>('/family/events'),
        this.api.get<Invoice[]>('/family/invoices'), this.api.get<Note[]>('/family/notes'),
      ]);
      this.children.set(children); this.feed.set(feed); this.notices.set(notices); this.events.set(events);
      this.invoices.set(invoices); this.notes.set(notes); this.feedPage = 1; this.moreFeed.set(feed.length === 30);
      this.noteChild = children[0]?.id ?? '';
      if (this.noteChild) await this.selectChild(this.noteChild);
    } catch (e) { this.error.set(apiErrorMessage(e)); }
    finally { this.loading.set(false); }
  }

  protected async selectChild(id: string) {
    this.selectedChild.set(id); this.attendanceLoading.set(true); this.attendanceError.set('');
    try {
      const result = await this.api.get<Attendance[]>(`/family/attendance/${encodeURIComponent(id)}`);
      if (this.selectedChild() === id) this.attendance.set(result);
    } catch (e) { if (this.selectedChild() === id) this.attendanceError.set(apiErrorMessage(e)); }
    finally { if (this.selectedChild() === id) this.attendanceLoading.set(false); }
  }

  protected async loadMoreFeed() {
    if (this.feedBusy()) return;
    this.feedBusy.set(true);
    try {
      const next = await this.api.get<FeedItem[]>('/family/feed', { page: this.feedPage + 1 });
      this.feed.update((items) => [...items, ...next]); this.feedPage++; this.moreFeed.set(next.length === 30);
    } catch (e) { this.error.set(apiErrorMessage(e)); }
    finally { this.feedBusy.set(false); }
  }

  protected async sendNote() {
    const text = this.noteText.trim();
    if (!text || !this.noteChild) { this.noteError.set('Select a child and enter a message.'); return; }
    if (this.sending()) return;
    this.sending.set(true); this.noteError.set('');
    try {
      const note = await this.api.post<Note>('/family/notes', { childId: this.noteChild, text });
      this.notes.update((notes) => [note, ...notes]); this.noteText = '';
    } catch (e) { this.noteError.set(apiErrorMessage(e)); }
    finally { this.sending.set(false); }
  }

  protected async switchSchool(id: string) {
    this.loading.set(true);
    const error = await this.auth.switchSchool(id);
    if (error) { this.error.set(error); this.loading.set(false); return; }
    await this.load();
  }

  protected logout() { this.auth.logout(); void this.router.navigateByUrl('/school-login'); }
}
