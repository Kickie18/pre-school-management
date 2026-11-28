import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { Icon } from '../shared/icon';
import { ChildPicker, Empty, Modal, ProgramTabs } from '../shared/ui';
import { DataService, todayIso, uid } from '../core/data.service';
import { ToastService } from '../core/toast.service';
import { AuthService } from '../core/auth.service';
import { Conversation, Notice } from '../core/models';
import { readFiles } from '../core/csv';

/* ===================== Parent Notes ===================== */
@Component({
  selector: 'app-parent-notes',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, ProgramTabs, FormsModule, DatePipe, Empty],
  styles: `
    .mi-top { display: flex; align-items: center; gap: 10px; width: 100%; }
    .mi-top .grow { min-width: 0; display: flex; flex-direction: column; }
    .mi-top b, .snip { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .snip { color: var(--text-2); font-size: 13px; }
    .mi-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .who { display: flex; align-items: center; gap: 12px; min-width: 0; }
    .text { white-space: pre-line; line-height: 1.65; color: var(--text); font-size: 14.5px; }
    .reply { background: var(--primary-50); border: 1px solid var(--primary-100); border-radius: var(--radius-sm); padding: 12px 14px; color: var(--text-2); }
    .reply-box { display: flex; gap: 8px; padding: 12px 18px; border-top: 1px solid var(--border-2); background: var(--surface-2); }
  `,
  template: `
    <div class="ws">
      <aside class="ws-rail">
        <app-program-tabs vertical includeAll [counts]="counts()" [(value)]="program" />
        <div class="rail-panel">
          <div class="rail-list" role="tablist" aria-orientation="vertical">
            @for (f of ['All', 'Unanswered', 'Answered']; track f) {
              <button class="rail-item" role="tab" [attr.aria-selected]="filter() === f" [class.active]="filter() === f" (click)="filter.set(f)">{{ f }}</button>
            }
          </div>
        </div>
      </aside>
      <section class="ws-canvas">
        @if (notes().length) {
          <div class="split">
            <div class="master">
              @for (n of notes(); track n.id) {
                @let c = data.children().find(x => x.id === n.childId);
                <button class="master-item" [class.active]="selected()?.id === n.id" [attr.aria-pressed]="selected()?.id === n.id" (click)="selectedId.set(n.id)">
                  <span class="mi-top">
                    <span class="avatar avatar-sm">{{ c?.name?.[0] }}</span>
                    <span class="grow"><b>{{ c?.parentName }}</b><span class="muted small">{{ c?.name }}</span></span>
                  </span>
                  <span class="snip">{{ n.text }}</span>
                  <span class="mi-foot">
                    <span class="muted small">{{ n.at | date: 'd MMM y, h:mm a' }}</span>
                    @if (n.reply) { <span class="badge badge-green">Answered</span> } @else { <span class="badge badge-amber">Unanswered</span> }
                  </span>
                </button>
              }
            </div>
            @if (selected(); as n) {
              @let c = data.children().find(x => x.id === n.childId);
              <div class="detail-pane">
                <div class="pane-head">
                  <div class="who">
                    <span class="avatar">{{ c?.name?.[0] }}</span>
                    <div><b>{{ c?.parentName }} <span class="muted">({{ c?.name }}'s {{ c?.parentRelation === 'FATHER' ? 'Father' : 'Mother' }})</span></b>
                      <div class="muted small">{{ n.at | date: 'd MMM y, h:mm a' }}</div></div>
                  </div>
                  <span class="badge badge-purple">{{ data.programName(c?.programId) }}</span>
                </div>
                <div class="pane-body">
                  <p class="text">{{ n.text }}</p>
                  @if (n.reply) { <div class="reply"><b>You replied:</b> {{ n.reply }}</div> }
                </div>
                @if (!n.reply) {
                  <div class="reply-box">
                    <input class="input" placeholder="Write a reply…" [(ngModel)]="drafts[n.id]" (keyup.enter)="reply(n.id)" />
                    <button class="btn btn-primary" (click)="reply(n.id)"><app-icon name="send" />Reply</button>
                  </div>
                }
              </div>
            }
          </div>
        } @else {
          <div class="card"><app-empty icon="message" title="No updates of notes for this program" text="Notes sent by parents from the Kridaverse app will appear here." /></div>
        }
      </section>
    </div>
  `,
})
export class ParentNotes {
  protected readonly data = inject(DataService);
  private readonly toast = inject(ToastService);
  protected readonly program = signal('all');
  protected readonly filter = signal('All');
  protected drafts: Record<string, string> = {};

  protected readonly counts = computed(() => {
    const c: Record<string, number> = { all: 0 };
    for (const n of this.data.parentNotes()) {
      if (n.reply) continue;
      const p = this.data.children().find((x) => x.id === n.childId)?.programId ?? 'untagged';
      c[p] = (c[p] ?? 0) + 1; c['all']++;
    }
    return c;
  });
  protected readonly notes = computed(() => this.data.parentNotes().filter((n) => {
    const p = this.data.children().find((x) => x.id === n.childId)?.programId;
    if (this.program() !== 'all' && p !== this.program()) return false;
    if (this.filter() === 'Unanswered') return !n.reply;
    if (this.filter() === 'Answered') return !!n.reply;
    return true;
  }).sort((a, b) => b.at.localeCompare(a.at)));
  protected readonly selectedId = signal<string | null>(null);
  protected readonly selected = computed(() => this.notes().find((n) => n.id === this.selectedId()) ?? this.notes()[0]);

  reply(id: string) {
    const text = (this.drafts[id] ?? '').trim();
    if (!text) return;
    this.data.parentNotes.update((l) => l.map((n) => (n.id === id ? { ...n, reply: text, repliedAt: new Date().toISOString() } : n)));
    delete this.drafts[id];
    this.toast.show('Reply sent');
  }
}

/* ===================== Staff Connect ===================== */
@Component({
  selector: 'app-staff-connect',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, FormsModule, DatePipe, Empty, Modal, ChildPicker],
  styles: `
    .conv { min-height: 52px; align-items: center; }
    .conv .ct { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 2px; }
    .conv .ct b, .conv .ct .muted { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .conv .badge { align-self: flex-start; }
    .thread { display: flex; flex-direction: column; min-height: 520px; }
    .msgs { flex: 1; display: flex; flex-direction: column; gap: 8px; padding: 18px; overflow-y: auto; max-height: calc(100vh - var(--sticky-top, 72px) - 300px); min-height: 320px; background: var(--surface-2); }
    .msg { align-self: flex-end; max-width: 70%; background: var(--primary); color: var(--on-primary); padding: 10px 14px; border-radius: 14px 14px 4px 14px; box-shadow: var(--shadow-xs); }
    .msg small { display: block; opacity: .8; font-size: 11px; margin-top: 4px; }
    .compose { display: flex; gap: 8px; padding: 12px 18px; border-top: 1px solid var(--border-2); }
  `,
  template: `
    <div class="ws">
      <aside class="ws-rail">
        <div class="rail-panel">
          <div class="rail-list" role="tablist" aria-orientation="vertical">
            @for (f of ['All', 'Group', 'Broadcast']; track f) {
              <button class="rail-item" role="tab" [attr.aria-selected]="filter() === f" [class.active]="filter() === f" (click)="filter.set(f)">{{ f }}<span class="count">{{ kindCounts()[f] }}</span></button>
            }
          </div>
        </div>
        <div class="rail-panel">
          <div class="rail-list">
            @for (c of convs(); track c.id) {
              <button class="rail-item conv" [class.active]="active() === c.id" [attr.aria-pressed]="active() === c.id" (click)="active.set(c.id)">
                <span class="avatar avatar-sm">{{ c.title[0] }}</span>
                <span class="ct"><b>{{ c.title }}</b><span class="muted small">{{ c.messages.at(-1)?.text?.slice(0, 40) }}</span><span class="badge">{{ c.kind }}</span></span>
              </button>
            } @empty { <app-empty icon="message" title="No conversations found" text="To connect with staff, you can send a message" /> }
          </div>
        </div>
      </aside>
      <section class="ws-canvas">
        <div class="canvas-head">
          <div class="ch-title"><h2>Staff Connect</h2></div>
          <div class="toolbar-float"><button class="btn btn-primary" (click)="newOpen.set(true)"><app-icon name="plus" />Add Message</button></div>
        </div>
        <div class="detail-pane thread">
          @if (current(); as c) {
            <div class="pane-head"><h3>{{ c.title }}</h3><span class="muted small">{{ c.staffIds.length }} member(s)</span></div>
            <div class="msgs">@for (m of c.messages; track $index) { <div class="msg">{{ m.text }}<small>{{ m.at | date: 'd MMM, h:mm a' }}</small></div> }</div>
            <form class="compose" (submit)="$event.preventDefault(); send()">
              <input class="input" name="msg" placeholder="Type a message" [(ngModel)]="text" />
              <button class="btn btn-primary" type="submit" aria-label="Send"><app-icon name="send" /></button>
            </form>
          } @else { <div class="pane-body"><app-empty icon="chat" title="Select a conversation" text="Pick a conversation on the left or start a new one." /></div> }
        </div>
      </section>
    </div>
    @if (newOpen()) {
      <app-modal title="New Message" (closed)="newOpen.set(false)">
        <div class="seg">@for (k of kinds; track k) { <button [class.active]="kind === k" (click)="kind = k">{{ k }}</button> }</div>
        <app-child-picker staffMode [(selected)]="recipients" />
        @if (kind === 'group') { <div class="field"><label>Group name</label><input class="input" [(ngModel)]="groupName" /></div> }
        <div class="field"><label>Message</label><textarea class="textarea" [(ngModel)]="firstMsg"></textarea></div>
        <ng-container footer><button class="btn btn-outline" (click)="newOpen.set(false)">Cancel</button><button class="btn btn-primary" (click)="create()">Send</button></ng-container>
      </app-modal>
    }
  `,
})
export class StaffConnect {
  protected readonly data = inject(DataService);
  private readonly toast = inject(ToastService);
  protected readonly filter = signal('All');
  protected readonly active = signal<string | null>(null);
  protected readonly newOpen = signal(false);
  protected readonly kinds: Conversation['kind'][] = ['direct', 'group', 'broadcast'];
  protected text = ''; protected kind: Conversation['kind'] = 'direct'; protected groupName = ''; protected firstMsg = '';
  protected recipients = signal<string[]>([]);

  protected readonly convs = computed(() => this.data.conversations().filter((c) =>
    this.filter() === 'All' || c.kind === this.filter().toLowerCase()));
  protected readonly current = computed(() => this.data.conversations().find((c) => c.id === this.active()));
  protected readonly kindCounts = computed(() => {
    const l = this.data.conversations();
    return { All: l.length, Group: l.filter((c) => c.kind === 'group').length, Broadcast: l.filter((c) => c.kind === 'broadcast').length } as Record<string, number>;
  });

  send() {
    const t = this.text.trim(); if (!t) return;
    this.data.conversations.update((l) => l.map((c) => (c.id === this.active() ? { ...c, messages: [...c.messages, { from: 'me', text: t, at: new Date().toISOString() }] } : c)));
    this.text = '';
  }
  create() {
    const ids = this.recipients();
    if (!ids.length || !this.firstMsg.trim()) { this.toast.error('Select recipients and write a message'); return; }
    const names = ids.map((id) => this.data.staff().find((s) => s.id === id)?.name ?? '');
    const title = this.kind === 'group' ? this.groupName.trim() || 'New group' : this.kind === 'broadcast' ? `Broadcast (${ids.length})` : names[0];
    const c: Conversation = { id: uid('cv'), kind: this.kind, title, staffIds: ids, messages: [{ from: 'me', text: this.firstMsg.trim(), at: new Date().toISOString() }] };
    this.data.conversations.update((l) => [c, ...l]);
    this.active.set(c.id); this.newOpen.set(false); this.firstMsg = ''; this.groupName = ''; this.recipients.set([]);
    this.toast.show('Message sent');
  }
}

/* ===================== Notice Board ===================== */
@Component({
  selector: 'app-notice-board',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, ProgramTabs, FormsModule, DatePipe, Empty, Modal],
  styles: `
    .feed { display: flex; flex-direction: column; gap: 12px; }
    .notice { flex-direction: row; gap: 14px; padding: 18px; }
    .notice.sel { border-color: var(--red); background: var(--red-50); box-shadow: inset 0 0 0 1px var(--red); }
    .notice.on { border-color: var(--primary); }
    .notice h3 { font-size: 17px; font-weight: 640; text-align: left; color: var(--text); }
    .notice h3 button { all: unset; cursor: pointer; } .notice h3 button:hover { color: var(--primary); }
    .notice h3 button:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; border-radius: 4px; }
    .body { white-space: pre-line; color: var(--text-2); line-height: 1.6; margin-top: 10px; }
    .body.clamp { display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
    .meta { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; margin-top: 6px; }
    .progs { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 10px; }
    .acts { display: flex; gap: 4px; }
  `,
  template: `
    <div class="ws" [class.with-inspector]="!!inspected()">
      <aside class="ws-rail">
        <div class="rail-panel"><div class="rail-fields">
          <div class="search"><app-icon name="search" /><input class="input" placeholder="Search by title" aria-label="Search by title" [ngModel]="q()" (ngModelChange)="q.set($event)" /></div>
        </div></div>
        <app-program-tabs vertical includeAll [(value)]="program" />
        <div class="rail-panel">
          <div class="rail-list" role="tablist" aria-orientation="vertical">
            @for (f of ['All', 'Important', 'Archived']; track f) {
              <button class="rail-item" role="tab" [attr.aria-selected]="filter() === f" [class.active]="filter() === f" (click)="filter.set(f)">
                <app-icon [name]="f === 'Important' ? 'star' : f === 'Archived' ? 'archive' : 'message'" />{{ f }}</button>
            }
          </div>
        </div>
      </aside>
      <section class="ws-canvas">
        <div class="canvas-head">
          <div class="ch-title"><h2>Notice Board</h2></div>
          <div class="toolbar-float">
            <button class="btn btn-danger-soft" (click)="deleteSelected()"><app-icon name="trash" />{{ deleteMode() ? 'Delete (' + picked().length + ')' : 'Delete' }}</button>
            @if (deleteMode()) { <button class="btn btn-outline" (click)="deleteMode.set(false); picked.set([])">Cancel</button> }
            <button class="btn btn-primary" (click)="openEditor()"><app-icon name="plus" />Add Notice</button>
          </div>
        </div>
        <div class="feed">
          @for (n of list(); track n.id) {
            <article class="data-card notice" [class.sel]="picked().includes(n.id)" [class.on]="inspected()?.id === n.id">
              @if (deleteMode()) { <label class="check"><input type="checkbox" [checked]="picked().includes(n.id)" (change)="togglePick(n.id)" [attr.aria-label]="n.title" /></label> }
              <div class="grow">
                <div class="row between">
                  <h3><button (click)="inspectId.set(n.id)">{{ n.title }}</button></h3>
                  <div class="acts">
                    <button class="icon-btn" title="Toggle important" (click)="patch(n.id, { important: !n.important })"><app-icon name="star" [style.color]="n.important ? 'var(--marigold)' : ''" /></button>
                    <button class="icon-btn" title="Edit" (click)="openEditor(n)"><app-icon name="edit" /></button>
                    <button class="icon-btn" [title]="n.archived ? 'Unarchive' : 'Archive'" (click)="patch(n.id, { archived: !n.archived })"><app-icon name="archive" /></button>
                  </div>
                </div>
                <div class="meta">
                  @if (n.important) { <span class="badge badge-red">Important</span> }
                  @if (n.archived) { <span class="badge">Archived</span> }
                  <span class="muted small"><b>{{ n.author }}</b> · {{ n.at | date: 'h:mm a' }} · {{ n.at | date: 'd MMM y' }}</span>
                </div>
                <div class="progs">@for (p of n.programIds; track p) { <span class="badge badge-purple">{{ data.programName(p) }}</span> }</div>
                <p class="body" [class.clamp]="!expanded().includes(n.id)">{{ n.body }}</p>
                <button class="link small" (click)="toggleExpand(n.id)">{{ expanded().includes(n.id) ? 'Show less' : 'Read more' }}</button>
              </div>
            </article>
          } @empty { <div class="card"><app-empty icon="message" title="No notices found" text="Notices you post will appear here for parents." /></div> }
        </div>
        @if (picked().length) {
          <div class="action-bar">
            <span class="ab-count">{{ picked().length }} selected</span>
            <button class="btn btn-outline btn-sm" (click)="deleteMode.set(false); picked.set([])">Cancel</button>
            <button class="btn btn-danger-soft btn-sm" (click)="deleteSelected()"><app-icon name="trash" />{{ 'Delete (' + picked().length + ')' }}</button>
          </div>
        }
      </section>
      @if (inspected(); as n) {
        <aside class="ws-inspector">
          <div class="inspector">
            <div class="pane-head"><h3>{{ n.title }}</h3>
              <button class="icon-btn" aria-label="Close" (click)="inspectId.set(null)"><app-icon name="close" /></button></div>
            <div class="pane-body">
              <div class="meta">
                @if (n.important) { <span class="badge badge-red">Important</span> }
                @if (n.archived) { <span class="badge">Archived</span> }
                <span class="muted small"><b>{{ n.author }}</b> · {{ n.at | date: 'h:mm a' }} · {{ n.at | date: 'd MMM y' }}</span>
              </div>
              <div class="progs">@for (p of n.programIds; track p) { <span class="badge badge-purple">{{ data.programName(p) }}</span> }</div>
              <p class="body">{{ n.body }}</p>
              <div class="acts">
                <button class="icon-btn" title="Toggle important" (click)="patch(n.id, { important: !n.important })"><app-icon name="star" [style.color]="n.important ? 'var(--marigold)' : ''" /></button>
                <button class="icon-btn" title="Edit" (click)="openEditor(n)"><app-icon name="edit" /></button>
                <button class="icon-btn" [title]="n.archived ? 'Unarchive' : 'Archive'" (click)="patch(n.id, { archived: !n.archived })"><app-icon name="archive" /></button>
              </div>
            </div>
          </div>
        </aside>
      }
    </div>
    @if (editor()) {
      <app-modal [title]="editing ? 'Edit Notice' : 'Add Notice'" wide (closed)="editor.set(false)">
        <div class="field"><label>Title <span class="req">*</span></label><input class="input" [(ngModel)]="form.title" maxlength="120" /></div>
        <div class="field"><label>Programs <span class="req">*</span></label>
          <div class="row wrap">@for (p of data.programs(); track p.id) {
            <button class="chip" [class.active]="form.programIds.includes(p.id)" (click)="toggleProg(p.id)">{{ p.name }}</button> }</div></div>
        <div class="field"><label>Message <span class="req">*</span><span class="muted">{{ form.body.length }}/2000</span></label><textarea class="textarea" maxlength="2000" [(ngModel)]="form.body" style="min-height:180px"></textarea></div>
        <label class="check"><input type="checkbox" [(ngModel)]="form.important" />Mark as important</label>
        <ng-container footer><button class="btn btn-outline" (click)="editor.set(false)">Cancel</button><button class="btn btn-primary" (click)="save()">{{ editing ? 'Update' : 'Post Notice' }}</button></ng-container>
      </app-modal>
    }
  `,
})
export class NoticeBoard {
  protected readonly data = inject(DataService);
  private readonly toast = inject(ToastService);
  private readonly auth = inject(AuthService);
  protected readonly program = signal('all');
  protected readonly filter = signal('All');
  protected readonly q = signal('');
  protected readonly deleteMode = signal(false);
  protected readonly picked = signal<string[]>([]);
  protected readonly expanded = signal<string[]>([]);
  protected readonly editor = signal(false);
  protected editing: string | null = null;
  protected form = { title: '', body: '', programIds: [] as string[], important: false };

  protected readonly list = computed(() => this.data.notices().filter((n) => {
    if (this.program() !== 'all' && !n.programIds.includes(this.program())) return false;
    if (this.filter() === 'Important' && !n.important) return false;
    if (this.filter() === 'Archived') { if (!n.archived) return false; } else if (n.archived) return false;
    return n.title.toLowerCase().includes(this.q().toLowerCase());
  }).sort((a, b) => b.at.localeCompare(a.at)));
  protected readonly inspectId = signal<string | null>(null);
  protected readonly inspected = computed(() => this.list().find((n) => n.id === this.inspectId()));

  patch(id: string, p: Partial<Notice>) { this.data.notices.update((l) => l.map((n) => (n.id === id ? { ...n, ...p } : n))); }
  togglePick(id: string) { this.picked.update((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id])); }
  toggleExpand(id: string) { this.expanded.update((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id])); }
  toggleProg(id: string) { const s = this.form.programIds; this.form.programIds = s.includes(id) ? s.filter((x) => x !== id) : [...s, id]; }

  deleteSelected() {
    if (!this.deleteMode()) { this.deleteMode.set(true); this.toast.info('Select notices to delete'); return; }
    const ids = this.picked();
    if (!ids.length) { this.toast.error('No notices selected'); return; }
    if (!confirm(`Delete ${ids.length} notice(s)?`)) return;
    this.data.notices.update((l) => l.filter((n) => !ids.includes(n.id)));
    this.picked.set([]); this.deleteMode.set(false);
    this.toast.show('Notice(s) deleted');
  }
  openEditor(n?: Notice) {
    this.editing = n?.id ?? null;
    this.form = n ? { title: n.title, body: n.body, programIds: [...n.programIds], important: n.important }
      : { title: '', body: '', programIds: this.program() !== 'all' ? [this.program()] : [], important: false };
    this.editor.set(true);
  }
  save() {
    const f = this.form;
    if (!f.title.trim() || !f.body.trim() || !f.programIds.length) { this.toast.error('Title, programs and message are required'); return; }
    if (this.editing) this.patch(this.editing, { ...f, title: f.title.trim() });
    else this.data.notices.update((l) => [{ id: uid('n'), ...f, title: f.title.trim(), author: this.auth.user()?.name ?? 'You', at: new Date().toISOString(), archived: false }, ...l]);
    this.editor.set(false);
    this.toast.show(this.editing ? 'Notice updated' : 'Notice posted');
  }
}

/* ===================== Albums ===================== */
@Component({
  selector: 'app-albums',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, ProgramTabs, FormsModule, DatePipe, Empty, Modal],
  styles: `
    .albums { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 16px; }
    .album { position: relative; display: block; width: 100%; padding: 0; border-radius: var(--radius-xl); overflow: hidden; border: 1px solid var(--border-2); background: var(--surface); text-align: left; color: var(--text);
      box-shadow: var(--shadow-xs); transition: transform var(--dur) var(--ease-out), box-shadow var(--dur) var(--ease-out); }
    .album:hover { transform: translateY(-2px); box-shadow: var(--shadow); }
    .album:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
    .cover { aspect-ratio: 4/5; background: var(--rail); display: grid; place-items: center; color: var(--rail-accent); }
    .cover app-icon { width: 36px; height: 36px; }
    .cover img { width: 100%; height: 100%; object-fit: cover; }
    .album .info { position: absolute; left: 8px; right: 8px; bottom: 8px; padding: 10px 12px; border-radius: var(--radius-sm); background: var(--surface); box-shadow: var(--shadow-sm); display: flex; flex-direction: column; gap: 2px; }
    .gallery { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 10px; }
    .gallery img { width: 100%; aspect-ratio: 1; object-fit: cover; border-radius: 10px; }
  `,
  template: `
    <div class="ws">
      <aside class="ws-rail">
        <div class="rail-panel"><div class="rail-fields">
          <div class="field"><label>FROM</label><input class="input" type="date" [ngModel]="from()" (ngModelChange)="from.set($event)" /></div>
          <div class="field"><label>TO</label><input class="input" type="date" [ngModel]="to()" (ngModelChange)="to.set($event)" /></div>
        </div></div>
        <app-program-tabs vertical includeAll [counts]="progCounts()" [(value)]="program" />
      </aside>
      <section class="ws-canvas">
        <div class="canvas-head">
          <div class="ch-title"><p>{{ from() | date: 'd MMM y' }} → {{ to() | date: 'd MMM y' }}</p></div>
          <div class="toolbar-float"><button class="btn btn-primary" (click)="newOpen.set(true)"><app-icon name="plus" />New Album</button></div>
        </div>
        @if (shown().length) {
          <div class="albums">
            @for (a of shown(); track a.id) {
              <button class="album" (click)="view.set(a.id)">
                <div class="cover">@if (a.photos[0]) { <img [src]="a.photos[0]" [alt]="a.name" /> } @else { <app-icon name="image" /> }</div>
                <div class="info"><b>{{ a.name }}</b><span class="muted small">{{ a.date | date: 'd MMM y' }} · {{ a.photos.length }} photos</span></div>
              </button>
            }
          </div>
        } @else {
          <div class="card"><app-empty icon="image" title="No Albums are found for the selected duration!" text="Try adjusting your filters or check back later" /></div>
        }
      </section>
    </div>
    @if (newOpen()) {
      <app-modal title="New Album" (closed)="newOpen.set(false)">
        <div class="field"><label>Album name <span class="req">*</span></label><input class="input" [(ngModel)]="name" /></div>
        <div class="field"><label>Programs</label><div class="row wrap">@for (p of data.programs(); track p.id) {
          <button class="chip" [class.active]="progs.includes(p.id)" (click)="progs = progs.includes(p.id) ? progs.filter(x => x !== p.id) : [...progs, p.id]">{{ p.name }}</button> }</div></div>
        <label class="btn btn-outline" style="cursor:pointer"><app-icon name="upload" />Choose photos ({{ photos().length }})
          <input type="file" multiple accept="image/png,image/jpeg" hidden (change)="pick($any($event.target).files)" /></label>
        <ng-container footer><button class="btn btn-outline" (click)="newOpen.set(false)">Cancel</button><button class="btn btn-primary" (click)="create()">Create</button></ng-container>
      </app-modal>
    }
    @if (current(); as a) {
      <app-modal [title]="a.name" wide (closed)="view.set(null)">
        <div class="gallery">@for (p of a.photos; track $index) { <img [src]="p" alt="" /> }</div>
        @if (!a.photos.length) { <p class="muted">This album has no photos.</p> }
        <ng-container footer><button class="btn btn-danger-soft" (click)="remove(a.id)"><app-icon name="trash" />Delete album</button></ng-container>
      </app-modal>
    }
  `,
})
export class Albums {
  protected readonly data = inject(DataService);
  private readonly toast = inject(ToastService);
  protected readonly from = signal(new Date(Date.now() - 30 * 864e5).toLocaleDateString('en-CA'));
  protected readonly to = signal(todayIso());
  protected readonly newOpen = signal(false);
  protected readonly view = signal<string | null>(null);
  protected readonly photos = signal<string[]>([]);
  protected name = ''; protected progs: string[] = [];
  protected readonly list = computed(() => this.data.albums().filter((a) => a.date >= this.from() && a.date <= this.to()));
  protected readonly current = computed(() => this.data.albums().find((a) => a.id === this.view()));
  protected readonly program = signal('all');
  protected readonly shown = computed(() => this.list().filter((a) => this.program() === 'all' || a.programIds.includes(this.program())));
  protected readonly progCounts = computed(() => {
    const c: Record<string, number> = { all: this.list().length };
    for (const a of this.list()) for (const p of a.programIds) c[p] = (c[p] ?? 0) + 1;
    return c;
  });

  async pick(files: FileList | null) { this.photos.set(await readFiles(files, 12)); }
  create() {
    if (!this.name.trim()) { this.toast.error('Album name is required'); return; }
    this.data.albums.update((l) => [{ id: uid('al'), name: this.name.trim(), date: todayIso(), programIds: this.progs, photos: this.photos() }, ...l]);
    this.name = ''; this.progs = []; this.photos.set([]); this.newOpen.set(false);
    this.toast.show('Album created');
  }
  remove(id: string) { this.data.albums.update((l) => l.filter((a) => a.id !== id)); this.view.set(null); this.toast.show('Album deleted'); }
}
