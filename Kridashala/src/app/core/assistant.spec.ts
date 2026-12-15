import { describe, expect, it } from 'vitest';
import { AssistantData, ask } from './assistant';
import { Child, Invoice } from './models';

const kid = (id: string, name: string, programId: string, extra: Partial<Child> = {}): Child => ({
  id, name, programId, gender: 'Male', dob: '2021-12-20', bloodGroup: 'O+', regId: `KS${id}`, parentName: `Parent ${name}`, parentRelation: 'MOTHER',
  parentPhone: '9000000000', parentLoggedIn: true, status: 'active', ...extra,
});
const inv = (id: string, childId: string, programId: string, amount: number, paid: number, status: Invoice['status']): Invoice =>
  ({ id, number: `INV-${id}`, childId, programId, amount, paid, status, dueDate: '2026-12-01', year: '2026-27', title: 'Term fee' });

const data: AssistantData = {
  today: '2026-12-15',
  programs: [{ id: 'pa', name: 'Nursery Sec A' }, { id: 'pb', name: 'Nursery Sec B' }, { id: 'pg', name: 'Playgroup' }],
  children: [
    kid('1', 'Aarav Sharma', 'pa'), kid('2', 'Diya Patel', 'pb', { gender: 'Female', parentLoggedIn: false }), kid('3', 'Kabir Rao', 'pg'),
  ],
  staff: [{ id: 's1', name: 'Meena Iyer', phone: '9111111111', email: '', programIds: ['pa'], designation: 'Teacher', loggedIn: true }],
  invoices: [
    inv('1', '1', 'pa', 10000, 4000, 'overdue'), inv('2', '2', 'pb', 5000, 0, 'due'), inv('3', '3', 'pg', 8000, 8000, 'paid'),
  ],
  expenses: [], enquiries: [], events: [], inventory: [], tasks: [], notices: [], parentNotes: [],
  childAttendance: { '2026-12-15': { '1': { status: 'in', time: '09:00 AM' }, '2': { status: 'absent', time: '' } } },
  staffAttendance: {},
};

describe('ask (offline assistant)', () => {
  it('lists children with pending fees, largest balance first', () => {
    const r = ask("Who's fees are pending?", data);
    expect(r.text).toContain('2 children have pending fees');
    expect(r.text).toContain('₹11,000');
    expect(r.items?.map((i) => i.title)).toEqual(['Aarav Sharma', 'Diya Patel']);
  });

  it('tolerates typos and narrows to overdue only', () => {
    const r = ask('show ovredue fess', data);
    expect(r.text).toContain('overdue fees');
    expect(r.items?.map((i) => i.title)).toEqual(['Aarav Sharma']);
  });

  it('filters by program without confusing similar program names', () => {
    expect(ask('unpaid fees in nursery b', data).items?.map((i) => i.title)).toEqual(['Diya Patel']);
    expect(ask('pending fees nursery', data).items).toHaveLength(2);
  });

  it('answers per-child questions by name', () => {
    expect(ask('fee status of aarav', data).text).toContain('Aarav Sharma owes ₹6,000');
    expect(ask("what is diya's mother phone number", data).text).toContain('9000000000');
  });

  it('reports attendance by status for today', () => {
    expect(ask('who is absent today', data).items?.map((i) => i.title)).toEqual(['Diya Patel']);
    expect(ask('who didnt come today?', data).items?.map((i) => i.title)).toEqual(['Diya Patel']);
    expect(ask('which kids are not marked', data).items?.map((i) => i.title)).toEqual(['Kabir Rao']);
  });

  it('routes other intents and falls back with suggestions', () => {
    expect(ask('parents not logged in', data).items?.[0].meta).toContain('Diya Patel');
    expect(ask('birthdays this week', data).items).toHaveLength(3);
    expect(ask('who teaches nursery a', data).items?.map((i) => i.title)).toEqual(['Meena Iyer']);
    expect(ask('open fee invoices', data).link?.path).toBe('/billing/program-invoices');
    expect(ask('blah blah', data).suggestions?.length).toBeGreaterThan(0);
  });
});
