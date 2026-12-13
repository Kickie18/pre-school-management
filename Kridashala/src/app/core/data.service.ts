import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { API_BASE, ApiService, apiErrorMessage } from './api';
import { ToastService } from './toast.service';
import {
  ActivityLog, Album, Assessment, AssessmentScale, AttStatus, AttendanceMark, CalEvent, Child, Conversation, Driver, Enquiry, EnquiryStatus,
  Expense, ExpenseStatus, InventoryItem, Invoice, LessonPlan, Notice, ParentNote, Program, SchoolProfile, Staff, Subject, Task,
} from './models';

type AttendanceBook = Record<string, Record<string, AttendanceMark>>;
type Kind = 'child' | 'staff';
// Raw JSON from the API; every shape is mapped to the UI models below.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Dto = any;

const pad = (n: number) => String(n).padStart(2, '0');
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const uid = (p = 'id') => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
export const todayIso = () => iso(new Date());
export const nowTime = () => new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
const daysFromToday = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };

/** API activity type <-> label used throughout the UI. */
const ACTIVITY_LABELS: Record<string, string> = {
  attendance: 'Attendance', diary: 'Diary', photos: 'Photos', videos: 'Videos', playAndLearn: 'Play and Learn', observation: 'Observation',
  star: 'Star', food: 'Food', sleep: 'Sleep', potty: 'Potty', health: 'Health',
};

/** "13:05:00" -> "01:05 PM" */
const displayTime = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return `${pad(((h + 11) % 12) + 1)}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`;
};
/** "13:05" -> "13:05:00" */
export const apiTime = (hhmm: string) => (hhmm.length === 5 ? `${hhmm}:00` : hhmm);

const EMPTY_SCHOOL: SchoolProfile = { name: '', registeredName: '', phone: '', email: '', address: '', website: '', locality: '', city: '', state: '', pincode: '', country: '' };

const mapChild = (c: Dto): Child => ({
  id: c.id, name: c.name, programId: c.programId ?? null, gender: c.gender === 'male' ? 'Male' : 'Female', dob: c.dateOfBirth ?? '',
  bloodGroup: c.bloodGroup, regId: c.regId, parentName: c.parentName, parentRelation: String(c.parentRelation).toUpperCase() as Child['parentRelation'],
  parentPhone: c.parentPhone, parentLoggedIn: c.parentLoggedIn, status: c.status,
  graduatedOn: c.graduatedOn ?? undefined, graduatedFrom: c.graduatedFrom ?? undefined, deactivatedOn: c.deactivatedOn ?? undefined,
});
const mapStaff = (s: Dto): Staff => ({
  id: s.id, name: s.name, phone: s.phone, email: s.email, programIds: s.programIds, designation: s.designation, loggedIn: s.loggedIn, lastActive: s.lastActiveAt ?? undefined,
});
const mapDriver = (d: Dto): Driver => ({
  id: d.id, name: d.name, phone: d.phone, license: d.license, callParents: d.callParents, routes: d.routes, loggedIn: d.loggedIn, lastActive: d.lastActiveAt ?? undefined,
});
const mapLog = (l: Dto): ActivityLog => ({
  id: l.id, type: ACTIVITY_LABELS[l.type] ?? l.type, title: l.title, childIds: l.childIds, staffIds: l.staffIds, details: l.details,
  by: l.byName, at: l.occurredAt, tags: l.tags, media: l.media.length ? l.media.map((m: Dto) => m.url) : undefined,
});
const mapNotice = (n: Dto): Notice => ({
  id: n.id, title: n.title, body: n.body, programIds: n.programIds, author: n.author, at: n.postedAt, important: n.important, archived: n.archived,
});
const mapEnquiry = (e: Dto): Enquiry => ({
  id: e.id, name: e.parentName, childName: e.childName, relation: e.relation, phone: e.phone, address: e.address, assignedTo: e.assignedTo ?? '',
  followup: e.followupOn ?? '', status: e.status, labels: e.labels, createdAt: e.createdAt, programInterest: e.programInterest ?? '', notes: e.notes,
});

/**
 * Central store backed by the Kridashala API. Collections are signals filled by loadAll();
 * every mutation calls the API and then refreshes the affected collections.
 */
@Injectable({ providedIn: 'root' })
export class DataService {
  private readonly api = inject(ApiService);
  private readonly http = inject(HttpClient);
  private readonly toast = inject(ToastService);
  private loading: Promise<boolean> | null = null;

  readonly programs = signal<Program[]>([]);
  readonly children = signal<Child[]>([]);
  readonly staff = signal<Staff[]>([]);
  readonly drivers = signal<Driver[]>([]);
  readonly notices = signal<Notice[]>([]);
  readonly logs = signal<ActivityLog[]>([]);
  readonly parentNotes = signal<ParentNote[]>([]);
  readonly conversations = signal<Conversation[]>([]);
  readonly invoices = signal<Invoice[]>([]);
  readonly expenses = signal<Expense[]>([]);
  readonly enquiries = signal<Enquiry[]>([]);
  readonly events = signal<CalEvent[]>([]);
  readonly inventory = signal<InventoryItem[]>([]);
  readonly albums = signal<Album[]>([]);
  readonly scales = signal<AssessmentScale[]>([]);
  readonly assessments = signal<Assessment[]>([]);
  readonly lessonPlans = signal<LessonPlan[]>([]);
  readonly subjects = signal<Subject[]>([]);
  readonly tasks = signal<Task[]>([]);
  readonly school = signal<SchoolProfile>(EMPTY_SCHOOL);
  readonly childAttendance = signal<AttendanceBook>({});
  readonly staffAttendance = signal<AttendanceBook>({});
  readonly diaryTemplates = signal<{ id: string; name: string; body: string }[]>([]);

  readonly activeChildren = computed(() => this.children().filter((c) => c.status === 'active'));

  programName(id: string | null | undefined) {
    return this.programs().find((p) => p.id === id)?.name ?? 'untagged';
  }
  childName(id: string) { return this.children().find((c) => c.id === id)?.name ?? 'Unknown'; }
  childrenIn(programId: string | null) {
    return this.activeChildren().filter((c) => (programId === null ? !c.programId : c.programId === programId));
  }
  staffIn(programId: string) { return this.staff().filter((s) => s.programIds.includes(programId)); }

  // ---------------------------------------------------------------- loading

  /** Loads the whole school once per session (used by the route guard). */
  ensureLoaded(): Promise<boolean> {
    this.loading ??= this.loadAll().then(() => true).catch((e) => { this.loading = null; console.error(e); return false; });
    return this.loading;
  }

  /** Forget the loaded school (logout / login / school switch); the next guard pass reloads it. */
  invalidate() { this.loading = null; }

  /** Re-fetches everything from the server (avatar menu → Reload data, school switch). */
  async reload() {
    this.loading = null;
    const ok = await this.ensureLoaded();
    if (ok) this.toast.show('Data refreshed from the server');
    return ok;
  }

  private async loadAll() {
    await Promise.all([
      this.loadSchool(), this.loadPrograms(), this.loadChildren(), this.loadStaff(), this.loadDrivers(), this.loadNotices(), this.loadLogs(),
      this.loadParentNotes(), this.loadConversations(), this.loadInvoices(), this.loadExpenses(), this.loadEnquiries(), this.loadEvents(),
      this.loadInventory(), this.loadAlbums(), this.loadScales(), this.loadAssessments(), this.loadLessonPlans(), this.loadSubjects(),
      this.loadTasks(), this.loadDiaryTemplates(), this.loadAttendanceRange('child', daysFromToday(-30), todayIso()),
      this.loadAttendanceRange('staff', daysFromToday(-30), todayIso()),
    ]);
  }

  private async loadSchool() {
    const s = await this.api.get<Dto>('/school');
    this.school.set({
      name: s.name, registeredName: s.registeredName, phone: s.phone, email: s.email, address: s.address, website: s.website, locality: s.locality,
      city: s.city, state: s.state, pincode: s.pincode, country: s.country, logo: s.logoUrl ?? undefined,
    });
  }
  private async loadPrograms() { this.programs.set((await this.api.get<Dto[]>('/programs')).map((p) => ({ id: p.id, name: p.name }))); }
  private async loadChildren() {
    const lists = await Promise.all(['active', 'deactivated', 'graduated', 'archived'].map((status) => this.api.get<Dto[]>('/children', { status })));
    this.children.set(lists.flat().map(mapChild).sort((a, b) => a.name.localeCompare(b.name)));
  }
  private async loadStaff() { this.staff.set((await this.api.get<Dto[]>('/staff')).map(mapStaff)); }
  private async loadDrivers() { this.drivers.set((await this.api.get<Dto[]>('/drivers')).map(mapDriver)); }
  private async loadNotices() {
    const [live, archived] = await Promise.all([this.api.get<Dto[]>('/notices'), this.api.get<Dto[]>('/notices', { archived: true })]);
    this.notices.set([...live, ...archived].map(mapNotice));
  }
  /** Last 90 days of the activity timeline (all pages). */
  private async loadLogs() {
    const all: ActivityLog[] = [];
    for (let page = 1; page <= 10; page++) {
      const res = await this.api.get<Dto>('/activity-logs', { from: daysFromToday(-90), to: todayIso(), page, pageSize: 200 });
      all.push(...res.items.map(mapLog));
      if (all.length >= res.total) break;
    }
    this.logs.set(all);
  }
  private async loadParentNotes() {
    this.parentNotes.set((await this.api.get<Dto[]>('/parent-notes')).map((n) => ({
      id: n.id, childId: n.childId, text: n.text, at: n.sentAt, reply: n.reply ?? undefined, repliedAt: n.repliedAt ?? undefined,
    })));
  }
  private async loadConversations() {
    const list = await this.api.get<Dto[]>('/conversations');
    const details = await Promise.all(list.map((c) => this.api.get<Dto>(`/conversations/${c.id}`)));
    this.conversations.set(details.map((c) => ({
      id: c.id, kind: c.kind, title: c.title, staffIds: c.staffIds,
      messages: c.messages.map((m: Dto) => ({ from: m.mine ? 'me' : m.from, text: m.text, at: m.sentAt })),
    })));
  }
  private async loadInvoices() {
    this.invoices.set((await this.api.get<Dto[]>('/invoices')).map((i) => ({
      id: i.id, number: i.number, childId: i.childId, programId: i.programId, amount: i.amount, paid: i.paid, status: i.status,
      dueDate: i.dueDate, year: i.academicYear, title: i.title,
    })));
  }
  private async loadExpenses() {
    this.expenses.set((await this.api.get<Dto[]>('/expenses')).map((e) => ({
      id: e.id, date: e.date, name: e.name, amount: e.amount, payee: e.payee, category: e.category, account: e.account, method: e.method, status: e.status,
    })));
  }
  private async loadEnquiries() { this.enquiries.set((await this.api.get<Dto[]>('/enquiries')).map(mapEnquiry)); }
  private async loadEvents() {
    this.events.set((await this.api.get<Dto[]>('/calendar-events', { from: daysFromToday(-366), to: daysFromToday(366) })).map((e) => ({
      id: e.id, title: e.title, date: e.date, programIds: e.programIds, description: e.description, color: e.color,
    })));
  }
  private async loadInventory() {
    this.inventory.set((await this.api.get<Dto[]>('/inventory')).map((i) => ({
      id: i.id, name: i.name, category: i.category, qty: i.quantity, cost: i.costPrice, sell: i.sellingPrice,
    })));
  }
  private async loadAlbums() {
    this.albums.set((await this.api.get<Dto[]>('/albums')).map((a) => ({ id: a.id, name: a.name, date: a.date, programIds: a.programIds, photos: a.photos })));
  }
  private async loadScales() { this.scales.set((await this.api.get<Dto[]>('/assessment-scales')).map((s) => ({ id: s.id, name: s.name, levels: s.levels }))); }
  private async loadAssessments() {
    const list = await this.api.get<Dto[]>('/assessments');
    const details = await Promise.all(list.map((a) => this.api.get<Dto>(`/assessments/${a.id}`)));
    this.assessments.set(details.map((a) => {
      const skillName: Record<string, string> = {};
      const skillIds: Record<string, string> = {};
      for (const s of a.skills) { skillName[s.id] = s.name; skillIds[s.name] = s.id; }
      const scores: Record<string, Record<string, string>> = {};
      for (const s of a.scores) (scores[s.childId] ??= {})[skillName[s.skillId]] = s.level;
      return { id: a.id, name: a.name, programId: a.programId, scaleId: a.scaleId, date: a.date, skills: a.skills.map((s: Dto) => s.name), scores, skillIds };
    }));
  }
  private async loadLessonPlans() {
    this.lessonPlans.set((await this.api.get<Dto[]>('/lesson-plans')).map((l) => ({
      id: l.id, title: l.title, programId: l.programId, date: l.date, subject: l.subject ?? '', objectives: l.objectives, status: l.status,
    })));
  }
  private async loadSubjects() { this.subjects.set(await this.api.get<Subject[]>('/subjects')); }
  private async loadTasks() {
    this.tasks.set((await this.api.get<Dto[]>('/tasks')).map((t) => ({ id: t.id, title: t.title, due: t.dueDate ?? '', done: t.done, assignee: t.assignee ?? '' })));
  }
  private async loadDiaryTemplates() { this.diaryTemplates.set(await this.api.get<{ id: string; name: string; body: string }[]>('/diary-templates')); }

  /** Fills the attendance book for a date range (used on load, by the date picker and by reports). */
  async loadAttendanceRange(kind: Kind, from: string, to: string) {
    const rows = await this.api.get<Dto[]>(`/attendance/${kind}/report`, { from, to });
    const book = kind === 'child' ? this.childAttendance : this.staffAttendance;
    book.update((b) => {
      const next = { ...b };
      for (let d = new Date(from); iso(d) <= to; d.setDate(d.getDate() + 1)) next[iso(d)] = {};
      for (const r of rows) next[r.date][r.personId] = { status: r.status, time: displayTime(r.time) };
      return next;
    });
  }

  // ---------------------------------------------------------------- mutations

  /** Runs an API call, shows API errors as a toast and returns undefined on failure. */
  private async run<T>(call: () => Promise<T>): Promise<T | undefined> {
    try { return await call(); } catch (e) { this.toast.error(apiErrorMessage(e)); return undefined; }
  }
  private async ok(call: () => Promise<unknown>, ...refresh: (() => Promise<void>)[]): Promise<boolean> {
    const done = await this.run(async () => { await call(); return true; });
    if (done) await Promise.all(refresh.map((r) => r().catch(() => undefined)));
    return !!done;
  }

  /** Uploads files and returns their public URLs (served by the API under /uploads). */
  async upload(files: File[]): Promise<string[] | undefined> {
    if (!files.length) return [];
    const form = new FormData();
    for (const f of files) form.append('files', f, f.name);
    const res = await this.run(() => firstValueFrom(this.http.post<{ url: string }[]>(`${API_BASE}/media`, form)));
    return res?.map((r) => r.url);
  }

  saveSchool(f: SchoolProfile) {
    return this.ok(() => this.api.put('/school', { ...f, logoUrl: f.logo ?? null, email: f.email || null }), () => this.loadSchool());
  }

  saveProgram(id: string | null, name: string) {
    return this.ok(() => (id ? this.api.put(`/programs/${id}`, { name }) : this.api.post('/programs', { name })), () => this.loadPrograms());
  }
  deleteProgram(id: string) {
    return this.ok(() => this.api.delete(`/programs/${id}`), () => this.loadPrograms(), () => this.loadStaff(), () => this.loadChildren());
  }

  addChild(f: { name: string; gender: Child['gender']; dob: string; programId: string; bloodGroup: string; parentName: string; parentRelation: Child['parentRelation']; parentPhone: string }) {
    return this.ok(() => this.api.post('/children', {
      name: f.name, gender: f.gender.toLowerCase(), dateOfBirth: f.dob || null, programId: f.programId || null, bloodGroup: f.bloodGroup,
      parentName: f.parentName, parentRelation: f.parentRelation.toLowerCase(), parentPhone: f.parentPhone,
    }), () => this.loadChildren());
  }
  moveChild(id: string, programId: string) {
    return this.ok(() => this.api.put(`/children/${id}/program`, { programId: programId || null }), () => this.loadChildren());
  }
  setChildStatus(id: string, status: Child['status']) {
    return this.ok(() => this.api.post(`/children/${id}/status`, { status }), () => this.loadChildren());
  }
  restoreChildren(ids: string[]) {
    return this.ok(() => this.api.post('/children/restore', { ids }), () => this.loadChildren());
  }

  saveStaff(id: string | null, f: { name: string; designation: string; phone: string; email: string; programIds: string[] }) {
    const body = { ...f, name: f.name.trim(), email: f.email || null };
    return this.ok(() => (id ? this.api.put(`/staff/${id}`, body) : this.api.post('/staff', body)), () => this.loadStaff());
  }
  deleteStaff(id: string) { return this.ok(() => this.api.delete(`/staff/${id}`), () => this.loadStaff()); }

  addDriver(f: { name: string; phone: string; license: string; routes: string[] }) {
    return this.ok(() => this.api.post('/drivers', f), () => this.loadDrivers());
  }
  setDriverCallParents(id: string, allowed: boolean) {
    return this.ok(() => this.api.put(`/drivers/${id}/call-parents`, { allowed }), () => this.loadDrivers());
  }
  deleteDriver(id: string) { return this.ok(() => this.api.delete(`/drivers/${id}`), () => this.loadDrivers()); }

  sendInvite(kind: 'parent' | 'staff' | 'driver', id: string) {
    return this.run(() => this.api.post<{ message: string }>(`/invites/${kind}/${id}`)).then((r) => r?.message);
  }
  sendBulkInvites(kind: 'parent' | 'staff' | 'driver', reinvite: boolean) {
    return this.run(() => this.api.post<{ message: string }>(`/invites/${kind}/bulk`, { reinvite })).then((r) => r?.message);
  }

  /** status null = unmark. hhmm is the 24h time from the time picker. */
  async markAttendance(kind: Kind, date: string, ids: string[], status: AttStatus | null, hhmm: string) {
    const day = await this.run(() => this.api.post<Dto>(`/attendance/${kind}`, { date, ids, status, time: apiTime(hhmm) }));
    if (!day) return false;
    const marks: Record<string, AttendanceMark> = {};
    for (const p of day.people) if (p.status) marks[p.id] = { status: p.status, time: displayTime(p.time) };
    // The response lists everyone of this kind for the date, so it replaces the whole day.
    (kind === 'child' ? this.childAttendance : this.staffAttendance).update((b) => ({ ...b, [date]: marks }));
    if (kind === 'child' && status) await this.loadLogs().catch(() => undefined);
    return true;
  }

  async createActivity(body: Record<string, unknown>) {
    return this.ok(() => this.api.post('/activities', body), () => this.loadLogs());
  }
  async addDiaryTemplate(name: string, body: string) {
    return this.ok(() => this.api.post('/diary-templates', { name, body }), () => this.loadDiaryTemplates());
  }

  replyToNote(id: string, text: string) { return this.ok(() => this.api.post(`/parent-notes/${id}/reply`, { text }), () => this.loadParentNotes()); }

  async sendMessage(conversationId: string, text: string) {
    return this.ok(() => this.api.post(`/conversations/${conversationId}/messages`, { text }), () => this.loadConversations());
  }
  async createConversation(kind: Conversation['kind'], staffIds: string[], groupName: string, message: string): Promise<string | undefined> {
    const c = await this.run(() => this.api.post<Dto>('/conversations', { kind, staffIds, groupName, message }));
    if (c) await this.loadConversations();
    return c?.id;
  }

  saveNotice(id: string | null, f: { title: string; body: string; programIds: string[]; important: boolean }) {
    return this.ok(() => (id ? this.api.put(`/notices/${id}`, f) : this.api.post('/notices', f)), () => this.loadNotices());
  }
  patchNotice(id: string, p: { important?: boolean; archived?: boolean }) {
    return this.ok(() => this.api.patch(`/notices/${id}`, p), () => this.loadNotices());
  }
  deleteNotices(ids: string[]) { return this.ok(() => this.api.post('/notices/bulk-delete', { ids }), () => this.loadNotices()); }

  createAlbum(name: string, programIds: string[], photos: string[]) {
    return this.ok(() => this.api.post('/albums', { name, programIds, photos }), () => this.loadAlbums());
  }
  deleteAlbum(id: string) { return this.ok(() => this.api.delete(`/albums/${id}`), () => this.loadAlbums()); }

  addSubject(name: string) { return this.ok(() => this.api.post('/subjects', { name }), () => this.loadSubjects()); }
  deleteSubject(name: string) {
    const s = this.subjects().find((x) => x.name === name);
    return s ? this.ok(() => this.api.delete(`/subjects/${s.id}`), () => this.loadSubjects(), () => this.loadLessonPlans()) : Promise.resolve(false);
  }
  addLessonPlan(f: { title: string; programId: string; subject: string; date: string; objectives: string }) {
    const subjectId = this.subjects().find((s) => s.name === f.subject)?.id ?? null;
    return this.ok(() => this.api.post('/lesson-plans', { title: f.title, programId: f.programId, subjectId, date: f.date || null, objectives: f.objectives }),
      () => this.loadLessonPlans());
  }
  publishLessonPlan(id: string) { return this.ok(() => this.api.post(`/lesson-plans/${id}/publish`), () => this.loadLessonPlans()); }
  deleteLessonPlan(id: string) { return this.ok(() => this.api.delete(`/lesson-plans/${id}`), () => this.loadLessonPlans()); }

  addScale(name: string, levels: string[]) { return this.ok(() => this.api.post('/assessment-scales', { name, levels }), () => this.loadScales()); }
  createAssessment(name: string, programId: string, scaleId: string, skills: string[]) {
    return this.ok(() => this.api.post('/assessments', { name, programId, scaleId, skills }), () => this.loadAssessments());
  }
  /** Saves one score and updates the grid in place (no full reload while the teacher is scoring). */
  async setScore(assessmentId: string, childId: string, skill: string, level: string) {
    const a = this.assessments().find((x) => x.id === assessmentId);
    const skillId = a?.skillIds[skill];
    if (!a || !skillId) return false;
    const done = await this.ok(() => this.api.put(`/assessments/${assessmentId}/scores`, { childId, skillId, level: level || null }));
    if (done) this.assessments.update((l) => l.map((x) => x.id !== assessmentId ? x
      : { ...x, scores: { ...x.scores, [childId]: { ...(x.scores[childId] ?? {}), [skill]: level } } }));
    return done;
  }

  createInvoice(f: { childId: string; title: string; amount: number; dueDate: string; year: string }) {
    return this.ok(() => this.api.post('/invoices', { childId: f.childId, title: f.title, amount: f.amount, dueDate: f.dueDate, academicYear: f.year }),
      () => this.loadInvoices());
  }
  markInvoicePaid(id: string) { return this.ok(() => this.api.post(`/invoices/${id}/mark-paid`), () => this.loadInvoices()); }

  addExpense(f: Omit<Expense, 'id'>) { return this.ok(() => this.api.post('/expenses', f), () => this.loadExpenses()); }
  setExpenseStatus(id: string, status: ExpenseStatus) { return this.ok(() => this.api.put(`/expenses/${id}/status`, { status }), () => this.loadExpenses()); }
  deleteExpense(id: string) { return this.ok(() => this.api.delete(`/expenses/${id}`), () => this.loadExpenses()); }

  addEnquiry(f: { name: string; relation: string; childName: string; phone: string; address: string; programInterest: string; assignedTo: string; followup: string }) {
    return this.ok(() => this.api.post('/enquiries', {
      parentName: f.name, childName: f.childName, relation: f.relation, phone: f.phone, address: f.address,
      programInterestId: this.programs().find((p) => p.name === f.programInterest)?.id ?? null,
      assignedToStaffId: this.staff().find((s) => s.name === f.assignedTo)?.id ?? null,
      followupOn: f.followup || null,
    }), () => this.loadEnquiries());
  }
  setEnquiryStatus(id: string, status: EnquiryStatus) {
    return this.ok(() => this.api.put(`/enquiries/${id}/status`, { status }), () => this.loadEnquiries());
  }
  deleteEnquiry(id: string) { return this.ok(() => this.api.delete(`/enquiries/${id}`), () => this.loadEnquiries()); }

  saveEvent(id: string | null, f: { title: string; date: string; programIds: string[]; description: string; color: string }) {
    const body = { ...f, title: f.title.trim(), color: /^#[0-9a-fA-F]{6}$/.test(f.color) ? f.color : null };
    return this.ok(() => (id ? this.api.put(`/calendar-events/${id}`, body) : this.api.post('/calendar-events', body)), () => this.loadEvents());
  }
  deleteEvents(ids: string[]) { return this.ok(() => this.api.post('/calendar-events/bulk-delete', { ids }), () => this.loadEvents()); }

  saveInventoryItem(id: string | null, f: { name: string; category: string; qty: number; cost: number; sell: number }) {
    const body = { name: f.name, category: f.category, quantity: f.qty, costPrice: f.cost, sellingPrice: f.sell };
    return this.ok(() => (id ? this.api.put(`/inventory/${id}`, body) : this.api.post('/inventory', body)), () => this.loadInventory());
  }
  adjustStock(id: string, delta: number) { return this.ok(() => this.api.post(`/inventory/${id}/adjust`, { delta }), () => this.loadInventory()); }
  deleteInventoryItem(id: string) { return this.ok(() => this.api.delete(`/inventory/${id}`), () => this.loadInventory()); }
}
