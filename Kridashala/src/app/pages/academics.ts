import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { Icon } from '../shared/icon';
import { Empty, Modal, ProgramTabs } from '../shared/ui';
import { DataService, todayIso, uid } from '../core/data.service';
import { ToastService } from '../core/toast.service';
import { LessonPlan } from '../core/models';

/* ===================== LMS ===================== */
@Component({
  selector: 'app-lms',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, FormsModule, DatePipe, Empty, Modal, ProgramTabs],
  styles: `
    .plans { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 14px; }
    .plan { border: 1px solid var(--border-2); border-radius: 16px; padding: 16px; background: var(--surface); display: flex; flex-direction: column; gap: 8px; }
  `,
  template: `
    <div class="page">
      <div class="card row between wrap">
        <div class="seg">@for (t of tabs; track t) { <button [class.active]="tab() === t" (click)="tab.set(t)">{{ t }}</button> }</div>
        @if (tab() !== 'Configurations') { <button class="btn btn-primary" (click)="openNew()"><app-icon name="plus" />Add {{ tab() === 'Lessons' ? 'Lesson' : 'Lesson Plan' }}</button> }
      </div>
      <div class="card"><app-program-tabs [(value)]="program" /></div>
      <div class="card">
        @switch (tab()) {
          @case ('Configurations') {
            <h3 class="section-title"><app-icon name="settings" />LMS Configurations</h3>
            <div class="grid" style="margin-top:14px;max-width:520px">
              @for (s of subjects(); track s) { <div class="row between"><span>{{ s }}</span><button class="icon-btn" (click)="removeSubject(s)"><app-icon name="trash" /></button></div> }
              <div class="row"><input class="input" placeholder="Add subject" [(ngModel)]="newSubject" /><button class="btn btn-primary" (click)="addSubject()">Add</button></div>
            </div>
          }
          @default {
            <div class="plans">
              @for (p of plans(); track p.id) {
                <div class="plan">
                  <div class="row between"><span class="badge badge-purple">{{ p.subject }}</span>
                    <span class="badge" [class.badge-green]="p.status === 'published'">{{ p.status }}</span></div>
                  <b>{{ p.title }}</b>
                  <p class="muted">{{ p.objectives }}</p>
                  <div class="row between"><span class="muted small">{{ p.date | date: 'EEE, d MMM y' }}</span>
                    <span class="row" style="gap:4px">
                      @if (p.status === 'draft') { <button class="btn btn-sm btn-success-soft" (click)="publish(p.id)">Publish</button> }
                      <button class="icon-btn" (click)="remove(p.id)"><app-icon name="trash" /></button></span></div>
                </div>
              }
            </div>
            @if (!plans().length) { <app-empty icon="book" title="No lesson plans yet" text="Create a lesson plan for this program to get started." /> }
          }
        }
      </div>
    </div>
    @if (formOpen()) {
      <app-modal title="New Lesson Plan" (closed)="formOpen.set(false)">
        <div class="field"><label>Title <span class="req">*</span></label><input class="input" [(ngModel)]="form.title" /></div>
        <div class="form-grid">
          <div class="field"><label>Subject</label><select class="select" [(ngModel)]="form.subject">@for (s of subjects(); track s) { <option>{{ s }}</option> }</select></div>
          <div class="field"><label>Date</label><input class="input" type="date" [(ngModel)]="form.date" /></div>
        </div>
        <div class="field"><label>Objectives</label><textarea class="textarea" [(ngModel)]="form.objectives"></textarea></div>
        <ng-container footer><button class="btn btn-outline" (click)="formOpen.set(false)">Cancel</button><button class="btn btn-primary" (click)="save()">Save</button></ng-container>
      </app-modal>
    }
  `,
})
export class Lms {
  protected readonly data = inject(DataService);
  private readonly toast = inject(ToastService);
  protected readonly tabs = ['Staff View', 'Lesson Plans', 'Lessons', 'Configurations'];
  protected readonly tab = signal('Lesson Plans');
  protected readonly program = signal(this.data.programs()[0]?.id ?? '');
  protected readonly formOpen = signal(false);
  protected readonly subjects = signal(['Math', 'Language', 'Science', 'Art', 'Music', 'Physical Education']);
  protected newSubject = '';
  protected form = { title: '', subject: 'Math', date: todayIso(), objectives: '' };
  protected readonly plans = computed(() => this.data.lessonPlans().filter((p) => p.programId === this.program()));

  openNew() { this.form = { title: '', subject: this.subjects()[0], date: todayIso(), objectives: '' }; this.formOpen.set(true); }
  save() {
    if (!this.form.title.trim()) { this.toast.error('Title is required'); return; }
    const p: LessonPlan = { id: uid('lp'), ...this.form, programId: this.program(), status: 'draft' };
    this.data.lessonPlans.update((l) => [p, ...l]);
    this.formOpen.set(false); this.toast.show('Lesson plan saved as draft');
  }
  publish(id: string) { this.data.lessonPlans.update((l) => l.map((p) => (p.id === id ? { ...p, status: 'published' } : p))); this.toast.show('Published'); }
  remove(id: string) { this.data.lessonPlans.update((l) => l.filter((p) => p.id !== id)); }
  addSubject() { const s = this.newSubject.trim(); if (s && !this.subjects().includes(s)) this.subjects.update((x) => [...x, s]); this.newSubject = ''; }
  removeSubject(s: string) { this.subjects.update((x) => x.filter((y) => y !== s)); }
}

/* ===================== Assessments ===================== */
@Component({
  selector: 'app-assessments',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, FormsModule, Empty, Modal, ProgramTabs],
  styles: `
    .layout { display: grid; grid-template-columns: 240px 1fr; gap: 16px; }
    @media (max-width: 800px) { .layout { grid-template-columns: 1fr; } }
    .side { display: flex; flex-direction: column; gap: 4px; }
    .side button { display: flex; align-items: center; gap: 10px; padding: 12px; border-radius: 10px; border: 0; background: transparent; font-weight: 600; color: var(--text-2); text-align: left; }
    .side button.on { background: var(--primary-50); color: var(--primary); }
    .side app-icon { width: 18px; height: 18px; }
    td select { height: 32px; }
  `,
  template: `
    <div class="layout">
      <div class="card side">
        <h3 class="section-title" style="padding:4px 8px 10px"><app-icon name="grad" />Assessments</h3>
        @for (s of sections; track s.id) { <button [class.on]="section() === s.id" (click)="section.set(s.id)"><app-icon [name]="s.icon" />{{ s.label }}</button> }
      </div>
      <div class="page">
        @switch (section()) {
          @case ('home') {
            <div class="card"><app-program-tabs [(value)]="program" /></div>
            <div class="card">
              <div class="seg" style="margin-bottom:14px">@for (v of ['Assessment Wise', 'Children Wise']; track v) { <button [class.active]="view() === v" (click)="view.set(v)">{{ v }}</button> }</div>
              @if (!list().length) {
                <app-empty icon="grad" title="No assessments added yet!" text="Please add assessments in this program">
                  <button class="btn btn-primary" (click)="openNew()"><app-icon name="plus" />Add Assessments</button>
                </app-empty>
              } @else if (view() === 'Assessment Wise') {
                <div class="row" style="justify-content:flex-end;margin-bottom:10px"><button class="btn btn-primary" (click)="openNew()"><app-icon name="plus" />Add Assessments</button></div>
                @for (a of list(); track a.id) {
                  <h3 style="margin:12px 0 8px">{{ a.name }} <span class="muted small">· {{ scaleName(a.scaleId) }}</span></h3>
                  <div class="table-wrap"><table class="table">
                    <thead><tr><th>Child</th>@for (s of a.skills; track s) { <th>{{ s }}</th> }</tr></thead>
                    <tbody>@for (c of kids(); track c.id) {
                      <tr><td>{{ c.name }}</td>@for (s of a.skills; track s) {
                        <td><select class="select" [ngModel]="a.scores[c.id]?.[s] ?? ''" (ngModelChange)="score(a.id, c.id, s, $event)">
                          <option value="">—</option>@for (l of levels(a.scaleId); track l) { <option>{{ l }}</option> }</select></td> }</tr>
                    }</tbody></table></div>
                }
              } @else {
                <div class="table-wrap"><table class="table"><thead><tr><th>Child</th><th>Assessments scored</th></tr></thead><tbody>
                  @for (c of kids(); track c.id) { <tr><td>{{ c.name }}</td><td>{{ scoredFor(c.id) }} / {{ totalSkills() }}</td></tr> }
                </tbody></table></div>
              }
            </div>
          }
          @case ('scales') {
            <div class="card">
              <div class="row between"><h3 class="section-title">Assessment Scales</h3></div>
              <div class="grid" style="margin-top:12px">
                @for (s of data.scales(); track s.id) { <div class="row between" style="padding:10px;border:1px solid var(--border-2);border-radius:12px"><b>{{ s.name }}</b>
                  <span class="row wrap">@for (l of s.levels; track l) { <span class="badge badge-purple">{{ l }}</span> }</span></div> }
              </div>
              <div class="row" style="margin-top:14px"><input class="input" placeholder="Scale name" [(ngModel)]="scaleForm.name" />
                <input class="input" placeholder="Levels, comma separated" [(ngModel)]="scaleForm.levels" /><button class="btn btn-primary" (click)="addScale()">Add</button></div>
            </div>
          }
          @case ('templates') {
            <div class="card">
              <h3 class="section-title">Assessment Templates</h3>
              <p class="muted" style="margin:8px 0 14px">Reusable skill sets that can be applied when creating an assessment.</p>
              @for (t of templates(); track t.name) { <div style="padding:10px 0;border-bottom:1px solid var(--border-2)"><b>{{ t.name }}</b><div class="muted small">{{ t.skills.join(' · ') }}</div></div> }
            </div>
          }
        }
      </div>
    </div>
    @if (formOpen()) {
      <app-modal title="Add Assessment" (closed)="formOpen.set(false)">
        <div class="field"><label>Name <span class="req">*</span></label><input class="input" [(ngModel)]="form.name" /></div>
        <div class="field"><label>Scale</label><select class="select" [(ngModel)]="form.scaleId">@for (s of data.scales(); track s.id) { <option [value]="s.id">{{ s.name }}</option> }</select></div>
        <div class="field"><label>Template</label><select class="select" [(ngModel)]="form.template">@for (t of templates(); track t.name) { <option>{{ t.name }}</option> }</select></div>
        <ng-container footer><button class="btn btn-outline" (click)="formOpen.set(false)">Cancel</button><button class="btn btn-primary" (click)="save()">Create</button></ng-container>
      </app-modal>
    }
  `,
})
export class Assessments {
  protected readonly data = inject(DataService);
  private readonly toast = inject(ToastService);
  protected readonly sections = [
    { id: 'home', label: 'Assessment Home', icon: 'grid' }, { id: 'scales', label: 'Assessment Scales', icon: 'layers' }, { id: 'templates', label: 'Assessment Template', icon: 'file' },
  ];
  protected readonly section = signal('home');
  protected readonly view = signal('Assessment Wise');
  protected readonly program = signal(this.data.programs()[0]?.id ?? '');
  protected readonly formOpen = signal(false);
  protected readonly templates = signal([
    { name: 'Early Years Development', skills: ['Language', 'Numeracy', 'Motor Skills', 'Social'] },
    { name: 'Term Review', skills: ['Reading', 'Writing', 'Math', 'Art'] },
  ]);
  protected form = { name: '', scaleId: 'sc1', template: 'Early Years Development' };
  protected scaleForm = { name: '', levels: '' };
  protected readonly list = computed(() => this.data.assessments().filter((a) => a.programId === this.program()));
  protected readonly kids = computed(() => this.data.childrenIn(this.program()));
  protected readonly totalSkills = computed(() => this.list().reduce((s, a) => s + a.skills.length, 0));

  scaleName(id: string) { return this.data.scales().find((s) => s.id === id)?.name ?? ''; }
  levels(id: string) { return this.data.scales().find((s) => s.id === id)?.levels ?? []; }
  scoredFor(cid: string) { return this.list().reduce((n, a) => n + Object.values(a.scores[cid] ?? {}).filter(Boolean).length, 0); }
  openNew() { this.form = { name: '', scaleId: this.data.scales()[0]?.id ?? '', template: this.templates()[0].name }; this.formOpen.set(true); }
  save() {
    if (!this.form.name.trim()) { this.toast.error('Name is required'); return; }
    const skills = this.templates().find((t) => t.name === this.form.template)?.skills ?? [];
    this.data.assessments.update((l) => [...l, { id: uid('as'), name: this.form.name.trim(), programId: this.program(), scaleId: this.form.scaleId, date: todayIso(), skills, scores: {} }]);
    this.formOpen.set(false); this.toast.show('Assessment created');
  }
  score(aid: string, cid: string, skill: string, v: string) {
    this.data.assessments.update((l) => l.map((a) => a.id !== aid ? a : { ...a, scores: { ...a.scores, [cid]: { ...(a.scores[cid] ?? {}), [skill]: v } } }));
  }
  addScale() {
    const levels = this.scaleForm.levels.split(',').map((s) => s.trim()).filter(Boolean);
    if (!this.scaleForm.name.trim() || levels.length < 2) { this.toast.error('Enter a name and at least two levels'); return; }
    this.data.scales.update((l) => [...l, { id: uid('sc'), name: this.scaleForm.name.trim(), levels }]);
    this.scaleForm = { name: '', levels: '' }; this.toast.show('Scale added');
  }
}
