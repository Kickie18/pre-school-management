import { Injectable, WritableSignal, computed, effect, signal } from '@angular/core';
import { buildSeed, iso } from './seed';
import {
  ActivityLog, Album, Assessment, AssessmentScale, AttendanceMark, CalEvent, Child, Conversation, Driver, Enquiry, Expense,
  InventoryItem, Invoice, LessonPlan, Notice, ParentNote, Program, SchoolProfile, Staff, Task,
} from './models';

const PREFIX = 'kridaverse.v1.';
const LEGACY_PREFIX = 'kriyo.v1.';
type AttendanceBook = Record<string, Record<string, AttendanceMark>>;

export const uid = (p = 'id') => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
export const todayIso = () => iso(new Date());
export const nowTime = () => new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

/** Central in-browser store. Every collection is a signal persisted to localStorage. */
@Injectable({ providedIn: 'root' })
export class DataService {
  private readonly seed = buildSeed();

  readonly programs = this.persist<Program[]>('programs', this.seed.programs);
  readonly children = this.persist<Child[]>('children', this.seed.children);
  readonly staff = this.persist<Staff[]>('staff', this.seed.staff);
  readonly drivers = this.persist<Driver[]>('drivers', this.seed.drivers);
  readonly notices = this.persist<Notice[]>('notices', this.seed.notices);
  readonly logs = this.persist<ActivityLog[]>('logs', this.seed.logs);
  readonly parentNotes = this.persist<ParentNote[]>('parentNotes', this.seed.parentNotes);
  readonly conversations = this.persist<Conversation[]>('conversations', this.seed.conversations);
  readonly invoices = this.persist<Invoice[]>('invoices', this.seed.invoices);
  readonly expenses = this.persist<Expense[]>('expenses', this.seed.expenses);
  readonly enquiries = this.persist<Enquiry[]>('enquiries', this.seed.enquiries);
  readonly events = this.persist<CalEvent[]>('events', this.seed.events);
  readonly inventory = this.persist<InventoryItem[]>('inventory', this.seed.inventory);
  readonly albums = this.persist<Album[]>('albums', this.seed.albums);
  readonly scales = this.persist<AssessmentScale[]>('scales', this.seed.scales);
  readonly assessments = this.persist<Assessment[]>('assessments', this.seed.assessments);
  readonly lessonPlans = this.persist<LessonPlan[]>('lessonPlans', this.seed.lessonPlans);
  readonly tasks = this.persist<Task[]>('tasks', this.seed.tasks);
  readonly school = this.persist<SchoolProfile>('school', this.seed.school);
  readonly childAttendance = this.persist<AttendanceBook>('childAttendance', {});
  readonly staffAttendance = this.persist<AttendanceBook>('staffAttendance', this.seedStaffAttendance());
  readonly diaryTemplates = this.persist<{ id: string; name: string; body: string }[]>('diaryTemplates', [
    { id: 'tpl1', name: 'Homework', body: 'Dear Parents,\n\nToday\'s homework: ' },
    { id: 'tpl2', name: 'Birthday Wishes', body: 'Wishing our little star a very Happy Birthday! 🎂' },
  ]);

  readonly activeChildren = computed(() => this.children().filter((c) => c.status === 'active'));

  programName(id: string | null | undefined) {
    return this.programs().find((p) => p.id === id)?.name ?? 'untagged';
  }
  childName(id: string) { return this.children().find((c) => c.id === id)?.name ?? 'Unknown'; }
  childrenIn(programId: string | null) {
    return this.activeChildren().filter((c) => (programId === null ? !c.programId : c.programId === programId));
  }
  staffIn(programId: string) { return this.staff().filter((s) => s.programIds.includes(programId)); }

  addLog(entry: Omit<ActivityLog, 'id' | 'at'> & { at?: string }) {
    this.logs.update((l) => [{ ...entry, id: uid('log'), at: entry.at ?? new Date().toISOString() }, ...l]);
  }

  markAttendance(kind: 'child' | 'staff', date: string, ids: string[], status: AttendanceMark['status'] | null, time: string) {
    const book = kind === 'child' ? this.childAttendance : this.staffAttendance;
    book.update((b) => {
      const day = { ...(b[date] ?? {}) };
      for (const id of ids) {
        if (status) day[id] = { status, time }; else delete day[id];
      }
      return { ...b, [date]: day };
    });
  }

  resetDemo() {
    Object.keys(localStorage).filter((k) => k.startsWith(PREFIX) || k.startsWith(LEGACY_PREFIX)).forEach((k) => localStorage.removeItem(k));
    location.reload();
  }

  private seedStaffAttendance(): AttendanceBook {
    const day: Record<string, AttendanceMark> = {};
    this.seed.staff.slice(0, 9).forEach((s, i) => {
      day[s.id] = { status: i < 6 ? 'in' : i < 8 ? 'out' : 'leave', time: ['08:45 AM', '09:02 AM', '09:26 AM', '09:30 AM', '12:10 PM'][i % 5] };
    });
    return { [todayIso()]: day };
  }

  private persist<T>(key: string, initial: T): WritableSignal<T> {
    let value = initial;
    try {
      const storageKey = PREFIX + key;
      const current = localStorage.getItem(storageKey);
      const raw = current ?? localStorage.getItem(LEGACY_PREFIX + key);
      if (raw) value = JSON.parse(raw) as T;
      if (current === null && raw !== null) localStorage.setItem(storageKey, raw);
    } catch { /* corrupted storage falls back to seed */ }
    const s = signal<T>(value);
    effect(() => {
      try { localStorage.setItem(PREFIX + key, JSON.stringify(s())); } catch { /* quota exceeded – keep in memory */ }
    });
    return s;
  }
}
