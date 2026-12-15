import { DatePipe, CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService, MediaUrlPipe, apiErrorMessage } from '../core/api';
import { AuthService } from '../core/auth.service';

interface Child { id: string; name: string; regId: string; programName: string; dateOfBirth: string | null; }
interface FeedItem { id: string; title: string; details: string; byName: string; occurredAt: string; childNames: string[]; media: { url: string; fileName: string | null }[]; }
interface Attendance { date: string; status: string | null; time: string | null; }
interface Notice { id: string; title: string; body: string; author: string; postedAt: string; important: boolean; }
interface Event { id: string; title: string; date: string; description: string; }
interface Invoice { id: string; number: string; title: string; childName: string; amount: number; balance: number; status: string; dueDate: string; }
interface Note { id: string; childName: string; text: string; sentAt: string; reply: string | null; }
type Tab = 'children' | 'feed' | 'attendance' | 'notices' | 'events' | 'invoices' | 'notes';

@Component({
  selector: 'app-family',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, CurrencyPipe, FormsModule, MediaUrlPipe],
  styleUrl: './family.scss',
  template: `
    <main class="family">
      <header class="header">
        <div class="brand"><img src="app-logo.png" alt="Kridashala logo" width="56" height="56" /><div><p>Kridaverse Families</p><h1>Welcome, {{ auth.user()?.name }}</h1></div></div>
        <button type="button" class="secondary" (click)="logout()">Log out</button>
      </header>
      @if ((auth.user()?.schools?.length ?? 0) > 1) {
        <label class="school">School
          <select [ngModel]="auth.user()?.schoolId" [disabled]="loading() || feedBusy() || sending() || attendanceLoading()" (ngModelChange)="switchSchool($event)">
            @for (school of auth.user()?.schools; track school.id) { <option [value]="school.id">{{ school.name }}</option> }
          </select>
        </label>
      } @else { <p class="school-name">{{ auth.user()?.schoolName }}</p> }

      <nav class="tabs" aria-label="Family sections">
        @for (item of tabs; track item.id) {
          <button type="button" [class.active]="tab() === item.id" [attr.aria-current]="tab() === item.id ? 'page' : null" (click)="tab.set(item.id)">{{ item.label }}</button>
        }
      </nav>

      @if (loading()) { <p role="status">Loading family information...</p> }
      @else if (error()) { <div class="state" role="alert"><p>{{ error() }}</p><button class="secondary" type="button" (click)="load()">Try again</button></div> }
      @else {
        @switch (tab()) {
          @case ('children') {
            <section><h2>Children</h2>
              @for (child of children(); track child.id) {
                <article><h3>{{ child.name }}</h3><p>{{ child.programName || 'No program assigned' }}</p><p>Registration: {{ child.regId }}</p>
                  @if (child.dateOfBirth) { <p>Birthday: {{ child.dateOfBirth | date:'mediumDate' }}</p> }
                </article>
              } @empty { <p class="state">No active children are linked to your account.</p> }
            </section>
          }
          @case ('feed') {
            <section><h2>Activity feed</h2>
              @for (item of feed(); track item.id) {
                <article><h3>{{ item.title }}</h3><p class="meta">{{ item.childNames.join(', ') }} · {{ item.occurredAt | date:'medium' }}</p><p>{{ item.details }}</p><p class="meta">Shared by {{ item.byName }}</p>
                  @for (media of item.media; track $index) { <p><a [href]="media.url | mediaUrl" target="_blank" rel="noopener noreferrer">{{ media.fileName || 'Open attachment' }}</a></p> }
                </article>
              } @empty { <p class="state">No activities have been shared yet.</p> }
              @if (moreFeed()) { <button type="button" class="secondary" [disabled]="feedBusy()" (click)="loadMoreFeed()">{{ feedBusy() ? 'Loading...' : 'Load more' }}</button> }
            </section>
          }
          @case ('attendance') {
            <section><h2>Attendance</h2>
              @if (children().length) {
                <label>Child<select [ngModel]="selectedChild()" (ngModelChange)="selectChild($event)">
                  @for (child of children(); track child.id) { <option [value]="child.id">{{ child.name }}</option> }
                </select></label>
                @if (attendanceLoading()) { <p role="status">Loading attendance...</p> }
                @else if (attendanceError()) { <div class="state" role="alert">{{ attendanceError() }} <button type="button" class="secondary" (click)="selectChild(selectedChild())">Try again</button></div> }
                @else {
                  @for (mark of attendance(); track mark.date) { <article class="row"><strong>{{ mark.date | date:'mediumDate' }}</strong><span>{{ mark.status || 'Unmarked' }} @if (mark.time) { · {{ mark.time }} }</span></article> }
                  @empty { <p class="state">No attendance records in the last 30 days.</p> }
                }
              } @else { <p class="state">No active children are linked to your account.</p> }
            </section>
          }
          @case ('notices') {
            <section><h2>Notices</h2>
              @for (notice of notices(); track notice.id) { <article><h3>{{ notice.title }} @if (notice.important) { <span class="badge">Important</span> }</h3><p class="meta">{{ notice.author }} · {{ notice.postedAt | date:'mediumDate' }}</p><p>{{ notice.body }}</p></article> }
              @empty { <p class="state">There are no notices.</p> }
            </section>
          }
          @case ('events') {
            <section><h2>Upcoming events</h2>
              @for (event of events(); track event.id) { <article><h3>{{ event.title }}</h3><p class="meta">{{ event.date | date:'fullDate' }}</p><p>{{ event.description }}</p></article> }
              @empty { <p class="state">There are no upcoming events.</p> }
            </section>
          }
          @case ('invoices') {
            <section><h2>Invoices</h2>
              @for (invoice of invoices(); track invoice.id) { <article><h3>{{ invoice.title }}</h3><p class="meta">{{ invoice.childName }} · {{ invoice.number }}</p><p>Total {{ invoice.amount | currency:'INR':'symbol':'1.2-2' }} · Balance {{ invoice.balance | currency:'INR':'symbol':'1.2-2' }}</p><p>Due {{ invoice.dueDate | date:'mediumDate' }} · {{ invoice.status }}</p></article> }
              @empty { <p class="state">There are no invoices.</p> }
            </section>
          }
          @case ('notes') {
            <section><h2>Messages to school</h2>
              @if (children().length) {
                <form (ngSubmit)="sendNote()">
                  <label for="note-child">Child</label>
                  <select id="note-child" name="child" [(ngModel)]="noteChild">
                    @for (child of children(); track child.id) { <option [value]="child.id">{{ child.name }}</option> }
                  </select>
                  <label for="note">Message</label>
                  <textarea id="note" name="note" [(ngModel)]="noteText" maxlength="2000" rows="4" required></textarea>
                  @if (noteError()) { <p role="alert" class="error">{{ noteError() }}</p> }
                  <button type="submit" class="primary" [disabled]="sending()">{{ sending() ? 'Sending...' : 'Send message' }}</button>
                </form>
              }
              @for (note of notes(); track note.id) { <article><h3>{{ note.childName }}</h3><p class="meta">{{ note.sentAt | date:'medium' }}</p><p>{{ note.text }}</p>@if (note.reply) { <p><strong>School reply:</strong> {{ note.reply }}</p> }</article> }
              @empty { <p class="state">No messages yet.</p> }
            </section>
          }
        }
      }
    </main>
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
