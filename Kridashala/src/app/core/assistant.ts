/**
 * "Ask Kridaverse": an offline, zero-cost assistant that answers questions from the school data already
 * loaded in the browser. No model and no network calls: the question is normalised, typo-corrected and
 * mapped to concepts; names, programs and dates are recognised; the best-scoring intent then
 * queries the data directly, so every number it reports is exact.
 */
import { NAV } from './nav';
import {
  AttendanceMark, CalEvent, Child, Enquiry, Expense, InventoryItem, Invoice, Notice, ParentNote, Program, Staff, Task,
} from './models';

export interface AssistantData {
  today: string;
  programs: Program[]; children: Child[]; staff: Staff[]; invoices: Invoice[]; expenses: Expense[]; enquiries: Enquiry[];
  events: CalEvent[]; inventory: InventoryItem[]; tasks: Task[]; notices: Notice[]; parentNotes: ParentNote[];
  childAttendance: Record<string, Record<string, AttendanceMark>>;
  staffAttendance: Record<string, Record<string, AttendanceMark>>;
}
export interface ReplyItem { title: string; meta?: string; }
export interface Reply { text: string; items?: ReplyItem[]; more?: number; link?: { label: string; path: string }; suggestions?: string[]; }

export const STARTER_QUESTIONS = [
  'Whose fees are pending?', 'Who is absent today?', 'Follow-ups due', 'Birthdays this month', 'Upcoming events', 'Parents not on the app',
];
const MAX_ITEMS = 15;
const LOW_STOCK = 5;
const OPEN_INVOICE = ['due', 'partly', 'pending', 'overdue'];

// ------------------------------------------------------------------ language

/** Concept -> words that express it. Words are stemmed when the lookup table is built. */
const CONCEPTS: Record<string, string[]> = {
  fee: ['fee', 'invoice', 'tuition', 'billing', 'bill', 'payment', 'installment', 'receipt'],
  pending: ['pending', 'unpaid', 'outstanding', 'owe', 'owing', 'owed', 'balance', 'due', 'remaining', 'defaulter', 'arrear', 'uncleared'],
  overdue: ['overdue', 'late', 'delayed', 'lapsed', 'defaulter'],
  paid: ['paid', 'collected', 'collection', 'received', 'cleared', 'settled', 'revenue', 'income', 'earning'],
  attendance: ['attendance', 'attend', 'attended', 'checkin', 'checkout', 'checked', 'marked', 'roll'],
  present: ['present', 'came', 'arrived', 'presence'],
  absent: ['absent', 'absentee', 'absence', 'missing'],
  leave: ['leave', 'vacation', 'sick'],
  unmarked: ['unmarked'],
  frequent: ['most', 'frequently', 'frequent', 'often', 'regularly', 'repeatedly', 'chronic', 'highest', 'maximum'],
  child: ['child', 'children', 'kid', 'student', 'pupil', 'learner', 'enrolment', 'enrollment', 'strength'],
  boy: ['boy', 'male'], girl: ['girl', 'female'],
  graduated: ['graduated', 'alumni', 'graduate'], deactivated: ['deactivated', 'inactive', 'withdrawn', 'discontinued'],
  staff: ['staff', 'teacher', 'employee', 'faculty', 'caretaker', 'nanny', 'helper', 'educator', 'coordinator'],
  teach: ['teach', 'teaches', 'teaching', 'handle', 'handles', 'assigned', 'incharge'],
  program: ['program', 'programme', 'class', 'section', 'batch', 'classroom'],
  enquiry: ['enquiry', 'inquiry', 'enquire', 'inquire', 'lead', 'prospect', 'admission', 'walkin'],
  followup: ['followup', 'callback'],
  enrolled: ['enrolled', 'converted', 'joined', 'admitted'], closed: ['closed', 'lost', 'rejected', 'dropped'],
  event: ['event', 'calendar', 'holiday', 'function', 'celebration', 'meeting', 'ptm', 'trip', 'upcoming', 'schedule', 'festival', 'outing', 'picnic'],
  birthday: ['birthday', 'bday', 'birth', 'born', 'dob'],
  parent: ['parent', 'father', 'mother', 'guardian', 'dad', 'mom', 'mum', 'papa', 'mama'],
  contact: ['phone', 'contact', 'mobile', 'call', 'reach', 'whatsapp'],
  login: ['login', 'logged', 'signin', 'signed', 'app', 'invite', 'invited', 'onboard', 'onboarded', 'installed', 'notlogged'],
  negate: ['not', 'never', 'yet', 'notlogged', 'havent', 'hasnt', 'without'],
  note: ['note', 'reply', 'unanswered', 'unreplied', 'concern', 'complaint'],
  expense: ['expense', 'spend', 'spent', 'spending', 'expenditure', 'vendor', 'purchase', 'payout'],
  stock: ['stock', 'inventory', 'item', 'supply', 'supplies', 'material', 'reorder', 'quantity', 'qty'],
  low: ['low', 'finishing', 'running', 'short', 'shortage', 'empty', 'reorder'],
  task: ['task', 'todo', 'chore', 'reminder'],
  notice: ['notice', 'announcement', 'circular', 'bulletin', 'news'],
  important: ['important', 'urgent', 'critical'],
  count: ['count', 'total', 'number', 'howmany'],
  amount: ['amount', 'howmuch', 'sum', 'value', 'worth', 'money', 'rupee'],
  list: ['who', 'which', 'list', 'show', 'name', 'names', 'give', 'display', 'whose', 'whom'],
  info: ['about', 'profile', 'info', 'information', 'detail', 'details'],
  open: ['open', 'go', 'goto', 'navigate', 'take', 'visit', 'jump'],
  greet: ['hi', 'hello', 'hey', 'namaste', 'hii', 'hiya'],
  thanks: ['thanks', 'thank', 'thx', 'great', 'awesome', 'cool', 'ok', 'okay'],
  help: ['help', 'capability', 'feature', 'assist', 'whatcanyoudo'],
};
const PERIOD_WORDS = ['today', 'now', 'tonight', 'yesterday', 'tomorrow', 'week', 'month', 'next', 'last', 'previous', 'this', 'coming'];
/** Program-ish words that must not identify a specific program on their own. */
const PROGRAM_GENERIC = new Set(['class', 'grade', 'section', 'sec', 'group', 'batch', 'room']);
const PROGRAM_FILLER = new Set(['sec', 'section', 'class']);
const STOP = new Set(['the', 'a', 'an', 'is', 'are', 'was', 'were', 'of', 'for', 'to', 'in', 'on', 'and', 'or', 'me', 'my', 'with', 'has', 'have', 'had',
  'who', 'what', 'when', 'where', 'how', 'do', 'does', 'did', 'any', 'all', 'there', 'their', 'from', 'by', 'at', 'be', 'it', 'this', 'that', 'can', 'you',
  'please', 'pls', 'tell', 'i', 'we', 'our', 'us', 'so', 'far', 'still', 'yet', 'get', 'need', 'want', 'know', 'many', 'much', 'out', 'up']);

const PHRASES: [RegExp, string][] = [
  [/\bwhat can you do\b|\bwhat do you do\b/g, ' whatcanyoudo '],
  [/\bhow many\b/g, ' howmany '], [/\bhow much\b/g, ' howmuch '],
  [/\bnot (yet )?paid\b|\bhaven?t paid\b|\bhasn?t paid\b|\bdid not pay\b|\bnot pay\b/g, ' unpaid '],
  [/\bnot (yet )?marked\b/g, ' unmarked '],
  [/\b(did not|didn?t|not) (come|came|turn up|show up)\b/g, ' absent '],
  [/\bnot (yet )?(logged|signed)( in)?\b|\bnever (logged|signed)( in)?\b/g, ' notlogged '],
  [/\blog ?in\b|\bsign ?in\b/g, ' login '],
  [/\bfollow[ -]?ups?\b/g, ' followup '], [/\bcall ?backs?\b/g, ' callback '],
  [/\bto[ -]?dos?\b/g, ' todo '], [/\bwalk[ -]?ins?\b/g, ' walkin '],
  [/\bcheck(ed)?[ -]?in\b/g, ' checkin '], [/\bcheck(ed)?[ -]?out\b/g, ' checkout '],
  [/\brunning (low|out)\b|\bout of stock\b/g, ' low stock '],
  [/\bin ?charge\b/g, ' incharge '], [/\bpast due\b/g, ' overdue '],
];

export const normalize = (s: string) => {
  let q = ` ${s.toLowerCase().replace(/[’‘`]/g, "'")} `;
  q = q.replace(/n't\b/g, ' not').replace(/'s\b/g, '').replace(/'/g, '');
  for (const [re, to] of PHRASES) q = q.replace(re, to);
  return q.replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
};

const stem = (w: string) => {
  if (w.length > 4 && w.endsWith('ies')) return w.slice(0, -3) + 'y';
  if (w.length > 4 && /(ss|sh|ch|x)es$/.test(w)) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') && !w.endsWith('us')) return w.slice(0, -1);
  return w;
};

/** Optimal-string-alignment distance, bailing out once `max` is exceeded. */
export function distance(a: string, b: string, max = 2): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...new Array<number>(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    let rowMin = Infinity;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      rowMin = Math.min(rowMin, d[i][j]);
    }
    if (rowMin > max) return max + 1;
  }
  return d[a.length][b.length];
}
const tolerance = (w: string) => (w.length >= 7 ? 2 : w.length >= 4 ? 1 : 0);
const similar = (a: string, b: string) => a === b || stem(a) === stem(b) || (b.length >= 5 && distance(a, b, 1) <= 1);

const WORD_CONCEPTS = new Map<string, string[]>();
for (const [concept, words] of Object.entries(CONCEPTS)) {
  for (const w of words) {
    const k = stem(w);
    WORD_CONCEPTS.set(k, [...(WORD_CONCEPTS.get(k) ?? []), concept]);
  }
}
const VOCAB = [...WORD_CONCEPTS.keys(), ...PERIOD_WORDS];

/** Maps a word to the closest vocabulary word, tolerating typos ("pendng fess" -> "pending fee"). */
function correct(w: string): string {
  if (WORD_CONCEPTS.has(w) || PERIOD_WORDS.includes(w) || STOP.has(w) || /\d/.test(w)) return w;
  const tol = tolerance(w);
  if (!tol) return w;
  let best = w, bestD = tol + 1;
  for (const v of VOCAB) {
    if (v.length < 3) continue;
    const dd = Math.min(distance(w, v, tol), distance(w, v + 's', tol));
    if (dd < bestD) { best = v; bestD = dd; }
  }
  return best;
}

// ------------------------------------------------------------------ dates

const pad = (n: number) => String(n).padStart(2, '0');
const toIso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromIso = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s: string, n: number) => { const d = fromIso(s); d.setDate(d.getDate() + n); return toIso(d); };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const fmtDate = (s: string) => { const d = fromIso(s); return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`; };
const money = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');
const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;

interface Period { from: string; to: string; label: string; explicit: boolean; }

function resolvePeriod(words: Set<string>, today: string): Period {
  const prev = words.has('last') || words.has('previous');
  const next = words.has('next') || words.has('coming');
  if (words.has('yesterday')) { const d = addDays(today, -1); return { from: d, to: d, label: 'yesterday', explicit: true }; }
  if (words.has('tomorrow')) { const d = addDays(today, 1); return { from: d, to: d, label: 'tomorrow', explicit: true }; }
  if (words.has('week')) {
    const monday = addDays(today, -((fromIso(today).getDay() + 6) % 7));
    const from = addDays(monday, prev ? -7 : next ? 7 : 0);
    return { from, to: addDays(from, 6), label: prev ? 'last week' : next ? 'next week' : 'this week', explicit: true };
  }
  if (words.has('month')) {
    const t = fromIso(today);
    const first = new Date(t.getFullYear(), t.getMonth() + (prev ? -1 : next ? 1 : 0), 1);
    const last = new Date(first.getFullYear(), first.getMonth() + 1, 0);
    return { from: toIso(first), to: toIso(last), label: prev ? 'last month' : next ? 'next month' : 'this month', explicit: true };
  }
  const explicit = words.has('today') || words.has('now') || words.has('tonight');
  return { from: today, to: today, label: 'today', explicit };
}
const days = (p: Period) => { const out: string[] = []; for (let d = p.from; d <= p.to && out.length < 400; d = addDays(d, 1)) out.push(d); return out; };

// ------------------------------------------------------------------ entities

function matchPrograms(raw: string[], programs: Program[]): Program[] {
  const scored = programs.map((p) => {
    const pt = normalize(p.name).split(' ').filter((t) => t && !PROGRAM_FILLER.has(t));
    if (!pt.length) return { p, s: 0 };
    if (pt.length > 1 && raw.includes(pt.join(''))) return { p, s: 1 };
    let best = 0;
    raw.forEach((w, i) => {
      if (!similar(w, pt[0])) return;
      let k = 1, j = i + 1;
      while (k < pt.length && j < raw.length && j <= i + pt.length + 1) {
        if (PROGRAM_FILLER.has(raw[j])) { j++; continue; }
        if (similar(raw[j], pt[k])) { k++; j++; } else break;
      }
      const s = k / pt.length;
      if (s === 1 || !PROGRAM_GENERIC.has(pt[0])) best = Math.max(best, s);
    });
    return { p, s: best };
  });
  const max = Math.max(0, ...scored.map((x) => x.s));
  return max >= 0.5 ? scored.filter((x) => x.s === max).map((x) => x.p) : [];
}

function matchPeople<T extends { name: string }>(raw: string[], people: T[]): T[] {
  const candidates = raw.filter((w) => w.length >= 3 && !STOP.has(w) && !WORD_CONCEPTS.has(stem(w)) && !PERIOD_WORDS.includes(w));
  if (!candidates.length) return [];
  const nameEq = (a: string, b: string) => a === b || (b.length >= 5 && distance(a, b, 1) <= 1);
  const scored = people.map((p) => {
    const parts = normalize(p.name).split(' ').filter(Boolean);
    const hits = parts.filter((part) => candidates.some((w) => nameEq(w, part))).length;
    const first = candidates.some((w) => nameEq(w, parts[0]));
    return { p, s: hits === parts.length ? 2 + hits : first ? 1 + hits : 0 };
  });
  const max = Math.max(0, ...scored.map((x) => x.s));
  return max > 0 ? scored.filter((x) => x.s === max).map((x) => x.p) : [];
}

function matchPage(stemmed: string[]): { label: string; path: string } | null {
  const pages = [{ label: 'Home', path: '/home' }, ...NAV.flatMap((g) => g.children ?? [{ label: g.label, path: g.path! }])];
  let best: { label: string; path: string } | null = null, bestScore = 0;
  for (const p of pages) {
    const words = normalize(p.label).split(' ').filter((w) => w && !STOP.has(w) && w !== 'lms').map(stem);
    const hits = words.filter((w) => stemmed.some((t) => similar(t, w))).length;
    if (hits === words.length && hits > bestScore) { best = p; bestScore = hits; }
  }
  return best;
}

// ------------------------------------------------------------------ context

interface Ctx {
  d: AssistantData;
  concepts: Set<string>;
  programs: Program[];
  kids: Child[];
  staffs: Staff[];
  period: Period;
  page: { label: string; path: string } | null;
  /** The question starts with a navigation verb ("open fee invoices", "go to calendar"). */
  command: boolean;
  has: (...c: string[]) => boolean;
}

function parse(question: string, d: AssistantData): Ctx {
  const raw = normalize(question).split(' ').filter(Boolean);
  const programs = matchPrograms(raw, d.programs);
  const programWords = new Set(programs.flatMap((p) => normalize(p.name).split(' ')));
  const nameSource = raw.filter((w) => !programWords.has(w));
  const kids = matchPeople(nameSource, d.children);
  const staffs = matchPeople(nameSource, d.staff);
  const nameWords = new Set([...kids, ...staffs].flatMap((p) => normalize(p.name).split(' ')));
  const words = raw.map((w) => (nameWords.has(w) || programWords.has(w) ? w : correct(stem(w))));
  const concepts = new Set(words.flatMap((w) => WORD_CONCEPTS.get(w) ?? []));
  const wordSet = new Set(words);
  const lead = words.find((w) => !['please', 'pls', 'can', 'could', 'you', 'kindly', 'i', 'want', 'to', 'me'].includes(w));
  return {
    d, concepts, programs, staffs, page: matchPage(words), period: resolvePeriod(wordSet, d.today),
    command: !!lead && (WORD_CONCEPTS.get(lead) ?? []).includes('open'),
    kids: kids.some((k) => k.status === 'active') ? kids.filter((k) => k.status === 'active') : kids,
    has: (...c) => c.some((x) => concepts.has(x)),
  };
}

const list = (items: ReplyItem[]): Pick<Reply, 'items' | 'more'> =>
  ({ items: items.slice(0, MAX_ITEMS), more: items.length > MAX_ITEMS ? items.length - MAX_ITEMS : undefined });
const programName = (d: AssistantData, id: string | null | undefined) => d.programs.find((p) => p.id === id)?.name ?? 'No program';
const inScope = (x: Ctx) => (x.programs.length ? ` in ${x.programs.map((p) => p.name).join(' / ')}` : '');

// ------------------------------------------------------------------ intents

function fees(x: Ctx): Reply {
  const { d } = x;
  const link = { label: 'Open Fee Invoices', path: '/billing/program-invoices' };
  let inv = d.invoices.filter((i) => i.status !== 'refund');
  if (x.programs.length) inv = inv.filter((i) => x.programs.some((p) => p.id === i.programId));
  if (x.kids.length) inv = inv.filter((i) => x.kids.some((k) => k.id === i.childId));
  const child = (id: string) => d.children.find((c) => c.id === id);

  if (x.kids.length && !x.has('pending', 'overdue', 'paid')) {
    const owed = inv.filter((i) => OPEN_INVOICE.includes(i.status)).reduce((s, i) => s + i.amount - i.paid, 0);
    const who = x.kids.map((k) => k.name).join(', ');
    if (!inv.length) return { text: `I couldn't find any invoices for ${who}.`, link };
    return {
      text: owed ? `${who} ${x.kids.length > 1 ? 'owe' : 'owes'} ${money(owed)} in total. Invoices:` : `${who} ${x.kids.length > 1 ? 'have' : 'has'} no pending fees. Invoices:`,
      ...list(inv.sort((a, b) => b.dueDate.localeCompare(a.dueDate)).map((i) => ({
        title: `${i.number} · ${i.title}`,
        meta: `${money(i.amount)} · paid ${money(i.paid)} · ${i.status} · due ${fmtDate(i.dueDate)}${x.kids.length > 1 ? ` · ${child(i.childId)?.name}` : ''}`,
      }))),
      link,
    };
  }

  if (x.has('paid') && !x.has('pending', 'overdue')) {
    const billed = inv.reduce((s, i) => s + i.amount, 0), paid = inv.reduce((s, i) => s + i.paid, 0);
    const byProgram = d.programs.map((p) => {
      const l = inv.filter((i) => i.programId === p.id);
      return { p, billed: l.reduce((s, i) => s + i.amount, 0), paid: l.reduce((s, i) => s + i.paid, 0) };
    }).filter((r) => r.billed > 0).sort((a, b) => b.paid - a.paid);
    return {
      text: `${money(paid)} collected of ${money(billed)} billed${inScope(x)} (${billed ? Math.round((paid / billed) * 100) : 0}%).`,
      ...list(byProgram.map((r) => ({ title: r.p.name, meta: `${money(r.paid)} of ${money(r.billed)} collected` }))),
      link,
    };
  }

  const onlyOverdue = x.has('overdue') && !x.has('pending');
  const open = inv.filter((i) => (onlyOverdue ? i.status === 'overdue' : OPEN_INVOICE.includes(i.status)));
  const byChild = new Map<string, { balance: number; count: number; overdue: number; programs: Set<string> }>();
  for (const i of open) {
    const r = byChild.get(i.childId) ?? { balance: 0, count: 0, overdue: 0, programs: new Set<string>() };
    r.balance += i.amount - i.paid; r.count++; r.programs.add(programName(d, i.programId));
    if (i.status === 'overdue') r.overdue += i.amount - i.paid;
    byChild.set(i.childId, r);
  }
  const rows = [...byChild.entries()].filter(([, r]) => r.balance > 0).sort((a, b) => b[1].balance - a[1].balance);
  const kind = onlyOverdue ? 'overdue' : 'pending';
  if (!rows.length) return { text: `Good news: no ${kind} fees${inScope(x)}.`, link };
  const total = rows.reduce((s, [, r]) => s + r.balance, 0), overdue = rows.reduce((s, [, r]) => s + r.overdue, 0);
  return {
    text: `${plural(rows.length, 'child', 'children')} ${rows.length === 1 ? 'has' : 'have'} ${kind} fees${inScope(x)}, totalling ${money(total)}` +
      (!onlyOverdue && overdue ? ` (${money(overdue)} overdue).` : '.'),
    ...list(rows.map(([id, r]) => ({
      title: child(id)?.name ?? 'Unknown child',
      meta: `${[...r.programs].join(', ')} · ${money(r.balance)} · ${plural(r.count, 'invoice')}${r.overdue ? ' · overdue' : ''}`,
    }))),
    link,
  };
}

function attendance(x: Ctx): Reply {
  const { d, period } = x;
  const isStaff = (x.has('staff') && !x.has('child')) || (!!x.staffs.length && !x.kids.length);
  const book = isStaff ? d.staffAttendance : d.childAttendance;
  const link = isStaff ? { label: 'Open Staff Attendance', path: '/staff-attendance' } : { label: 'Open Children Attendance', path: '/children-attendance' };
  const noun = isStaff ? ['staff member', 'staff'] : ['child', 'children'];
  let people: { id: string; name: string; group: string }[] = isStaff
    ? d.staff.filter((s) => !x.programs.length || s.programIds.some((id) => x.programs.some((p) => p.id === id)))
      .map((s) => ({ id: s.id, name: s.name, group: s.designation }))
    : d.children.filter((c) => c.status === 'active' && (!x.programs.length || x.programs.some((p) => p.id === c.programId)))
      .map((c) => ({ id: c.id, name: c.name, group: programName(d, c.programId) }));
  const named = isStaff ? x.staffs : x.kids;
  if (named.length) people = named.map((p) => ({ id: p.id, name: p.name, group: '' }));

  if (period.from > d.today) return { text: "Attendance can't be checked for future dates.", link };
  const range = period.explicit && period.from !== period.to ? period : x.has('frequent') || named.length
    ? { from: addDays(d.today, -29), to: d.today, label: 'the last 30 days', explicit: true } : period;
  const label = (s: AttendanceMark['status'] | undefined) =>
    s === 'in' ? 'present' : s === 'out' ? 'present (checked out)' : s === 'absent' ? 'absent' : s === 'leave' ? 'on leave' : 'not marked';

  if (range.from !== range.to) {
    const dates = days({ ...range, to: range.to > d.today ? d.today : range.to });
    const tally = people.map((p) => {
      const marks = dates.map((day) => book[day]?.[p.id]?.status).filter(Boolean);
      return { p, present: marks.filter((s) => s === 'in' || s === 'out').length, absent: marks.filter((s) => s === 'absent').length,
        leave: marks.filter((s) => s === 'leave').length };
    });
    if (named.length) {
      const today = (id: string) => label(book[d.today]?.[id]?.status);
      return {
        text: `Attendance for ${range.label}:`,
        ...list(tally.map((t) => ({ title: t.p.name, meta: `${t.present} present · ${t.absent} absent · ${t.leave} leave · today ${today(t.p.id)}` }))),
        link,
      };
    }
    const key = x.has('leave') ? 'leave' : x.has('present') && !x.has('absent') ? 'present' : 'absent';
    const ranked = tally.filter((t) => t[key] > 0).sort((a, b) => b[key] - a[key]);
    if (!ranked.length) return { text: `No ${noun[1]}${inScope(x)} were ${key === 'leave' ? 'on leave' : key} in ${range.label}.`, link };
    return {
      text: `${plural(ranked.length, noun[0], noun[1])}${inScope(x)} ${key === 'leave' ? 'took leave' : `were ${key}`} in ${range.label}, most first:`,
      ...list(ranked.map((t) => ({ title: t.p.name, meta: `${plural(t[key], 'day')}${t.p.group ? ` · ${t.p.group}` : ''}` }))),
      link,
    };
  }

  const day = range.from, marks = book[day] ?? {};
  const verb = day === d.today ? 'are' : 'were';
  if (named.length) {
    return { text: `Attendance ${range.label === 'today' ? 'today' : `on ${fmtDate(day)}`}:`,
      ...list(people.map((p) => ({ title: p.name, meta: label(marks[p.id]?.status) + (marks[p.id]?.time ? ` at ${marks[p.id].time}` : '') }))), link };
  }
  const groups = {
    present: people.filter((p) => marks[p.id]?.status === 'in' || marks[p.id]?.status === 'out'),
    absent: people.filter((p) => marks[p.id]?.status === 'absent'),
    leave: people.filter((p) => marks[p.id]?.status === 'leave'),
    unmarked: people.filter((p) => !marks[p.id]),
  };
  const when = range.label === 'today' ? 'today' : range.label;
  const status = x.has('absent') ? 'absent' : x.has('leave') ? 'leave' : x.has('unmarked') ? 'unmarked' : x.has('present') ? 'present' : null;
  if (!status) {
    return {
      text: `${when[0].toUpperCase() + when.slice(1)}${inScope(x)}: ${groups.present.length} of ${people.length} ${noun[1]} ${verb} present, ` +
        `${groups.absent.length} absent, ${groups.leave.length} on leave and ${groups.unmarked.length} not marked.`,
      link, suggestions: [`Who is absent ${when}?`, `Who is not marked ${when}?`],
    };
  }
  const words = { present: 'present', absent: 'absent', leave: 'on leave', unmarked: 'not marked yet' }[status];
  const g = groups[status];
  if (!g.length) return { text: `No ${noun[1]}${inScope(x)} ${verb} ${words} ${when}.`, link };
  return {
    text: `${g.length} of ${people.length} ${noun[1]}${inScope(x)} ${verb} ${words} ${when}:`,
    ...list(g.map((p) => ({ title: p.name, meta: [p.group, marks[p.id]?.time].filter(Boolean).join(' · ') }))),
    link,
  };
}

function enquiries(x: Ctx): Reply {
  const { d } = x;
  const link = { label: 'Open Enquiries', path: '/enquiries' };
  let e = d.enquiries;
  if (x.programs.length) e = e.filter((q) => x.programs.some((p) => normalize(q.programInterest).includes(normalize(p.name))));
  const active = e.filter((q) => q.status === 'open' || q.status === 'followup');
  const item = (q: Enquiry): ReplyItem => ({
    title: `${q.childName} (${q.relation ? q.relation.toLowerCase() + ' ' : ''}${q.name})`,
    meta: [q.phone, q.status, q.followup ? `follow-up ${fmtDate(q.followup)}` : '', q.assignedTo].filter(Boolean).join(' · '),
  });
  if (x.has('followup', 'pending')) {
    const until = x.period.explicit ? x.period.to : d.today;
    const due = active.filter((q) => q.followup && q.followup <= until).sort((a, b) => a.followup.localeCompare(b.followup));
    if (!due.length) return { text: `No enquiry follow-ups due${x.period.explicit ? ` by ${x.period.label}` : ' today'}.`, link };
    return { text: `${plural(due.length, 'follow-up')} due${x.period.explicit ? ` by end of ${x.period.label}` : ' (today or earlier)'}:`, ...list(due.map(item)), link };
  }
  const status = x.has('enrolled') ? 'enrolled' : x.has('closed') ? 'closed' : null;
  if (status) {
    const l = e.filter((q) => q.status === status);
    return { text: `${plural(l.length, 'enquiry', 'enquiries')} ${status}${inScope(x)}.`, ...list(l.map(item)), link };
  }
  const count = (s: string) => e.filter((q) => q.status === s).length;
  return {
    text: `${plural(e.length, 'enquiry', 'enquiries')}${inScope(x)}: ${count('open')} open, ${count('followup')} in follow-up, ${count('enrolled')} enrolled, ${count('closed')} closed. Active ones:`,
    ...list(active.map(item)), link,
  };
}

function events(x: Ctx): Reply {
  const { d } = x;
  const range = x.period.explicit ? x.period : { from: d.today, to: addDays(d.today, 30), label: 'the next 30 days', explicit: false };
  const l = d.events
    .filter((e) => e.date >= range.from && e.date <= range.to && (!x.programs.length || !e.programIds.length || e.programIds.some((id) => x.programs.some((p) => p.id === id))))
    .sort((a, b) => a.date.localeCompare(b.date));
  const link = { label: 'Open Calendar', path: '/calendar' };
  if (!l.length) return { text: `No events ${range.label === 'today' ? 'today' : `in ${range.label}`}${inScope(x)}.`, link };
  return { text: `${plural(l.length, 'event')} ${range.label === 'today' ? 'today' : `in ${range.label}`}${inScope(x)}:`,
    ...list(l.map((e) => ({ title: e.title, meta: fmtDate(e.date) + (e.description ? ` · ${e.description}` : '') }))), link };
}

function birthdays(x: Ctx): Reply {
  const { d } = x;
  const range = x.period.explicit ? x.period : resolvePeriod(new Set(['month']), d.today);
  const dates = days(range);
  const byMd = new Map(dates.map((day) => [day.slice(5), day]));
  const l = d.children
    .filter((c) => c.status === 'active' && c.dob && byMd.has(c.dob.slice(5)) && (!x.programs.length || x.programs.some((p) => p.id === c.programId)))
    .map((c) => ({ c, on: byMd.get(c.dob.slice(5))! }))
    .sort((a, b) => a.on.localeCompare(b.on));
  const when = range.label === 'today' ? 'today' : range.label;
  if (!l.length) return { text: `No birthdays ${when}${inScope(x)}.` };
  return {
    text: `${plural(l.length, 'birthday')} ${when}${inScope(x)} 🎂`,
    ...list(l.map(({ c, on }) => ({ title: c.name, meta: `${fmtDate(on)} · turns ${Number(on.slice(0, 4)) - Number(c.dob.slice(0, 4))} · ${programName(d, c.programId)}` }))),
  };
}

function childProfile(x: Ctx): Reply {
  const { d } = x;
  const today = d.childAttendance[d.today] ?? {};
  const items = x.kids.slice(0, 5).map((c) => {
    const owed = d.invoices.filter((i) => i.childId === c.id && OPEN_INVOICE.includes(i.status)).reduce((s, i) => s + i.amount - i.paid, 0);
    const att = today[c.id]?.status;
    return {
      title: `${c.name} · ${programName(d, c.programId)}`,
      meta: [
        `${c.parentRelation.toLowerCase()} ${c.parentName}, ${c.parentPhone}`, c.parentLoggedIn ? 'parent on app' : 'parent not on app',
        `today ${att === 'in' || att === 'out' ? 'present' : att === 'absent' ? 'absent' : att === 'leave' ? 'on leave' : 'not marked'}`,
        owed ? `${money(owed)} fees pending` : 'no fees pending', c.regId, c.status !== 'active' ? c.status : '',
      ].filter(Boolean).join(' · '),
    };
  });
  const first = x.kids[0];
  const text = x.kids.length > 1 ? `I found ${x.kids.length} matching children:`
    : x.has('contact', 'parent') ? `${first.name}'s ${first.parentRelation.toLowerCase()} is ${first.parentName}, phone ${first.parentPhone}.` : `Here's ${first.name}:`;
  return { text, items, link: { label: 'Open Children Profiles', path: '/children-profiles' } };
}

function children(x: Ctx): Reply {
  const { d } = x;
  const status = x.has('graduated') ? 'graduated' : x.has('deactivated') ? 'deactivated' : 'active';
  const gender = x.has('boy') && !x.has('girl') ? 'Male' : x.has('girl') && !x.has('boy') ? 'Female' : null;
  const l = d.children.filter((c) => c.status === status && (!gender || c.gender === gender) && (!x.programs.length || x.programs.some((p) => p.id === c.programId)));
  const what = `${status} ${gender === 'Male' ? 'boys' : gender === 'Female' ? 'girls' : 'children'}`;
  const link = { label: 'Open Children Profiles', path: status === 'active' ? '/children-profiles' : `/${status}-profiles` };
  if (!x.programs.length && !gender && status === 'active' && !x.has('list')) {
    const rows = [...d.programs.map((p) => ({ name: p.name, n: l.filter((c) => c.programId === p.id).length })),
      { name: 'No program', n: l.filter((c) => !c.programId).length }].filter((r) => r.n);
    return { text: `${plural(l.length, 'active child', 'active children')} across ${plural(d.programs.length, 'program')}.`,
      ...list(rows.map((r) => ({ title: r.name, meta: plural(r.n, 'child', 'children') }))), link };
  }
  return { text: `${l.length} ${what}${inScope(x)}.`, ...list(l.map((c) => ({ title: c.name, meta: `${programName(d, c.programId)} · ${c.regId}` }))), link };
}

function staffList(x: Ctx): Reply {
  const { d } = x;
  const link = { label: 'Open Staff Profiles', path: '/staff-profiles' };
  const l = x.staffs.length ? x.staffs : d.staff.filter((s) => !x.programs.length || s.programIds.some((id) => x.programs.some((p) => p.id === id)));
  if (!l.length) return { text: `No staff assigned${inScope(x)}.`, link };
  return {
    text: x.programs.length ? `${plural(l.length, 'staff member')} ${l.length === 1 ? 'handles' : 'handle'}${inScope(x)}:` : `${plural(l.length, 'staff member')}:`,
    ...list(l.map((s) => ({ title: s.name, meta: [s.designation, s.programIds.map((id) => programName(d, id)).join(', '), s.phone].filter(Boolean).join(' · ') }))),
    link,
  };
}

function logins(x: Ctx): Reply {
  const { d } = x;
  if (x.has('staff')) {
    const off = d.staff.filter((s) => !s.loggedIn);
    return { text: `${d.staff.length - off.length} of ${d.staff.length} staff are on the app.${off.length ? ' Not logged in yet:' : ''}`,
      ...list(off.map((s) => ({ title: s.name, meta: `${s.designation} · ${s.phone}` }))), link: { label: 'Open Staff Invite', path: '/staff-invite' } };
  }
  const kids = d.children.filter((c) => c.status === 'active' && (!x.programs.length || x.programs.some((p) => p.id === c.programId)));
  const off = kids.filter((c) => !c.parentLoggedIn);
  return {
    text: `${kids.length - off.length} of ${kids.length} parents${inScope(x)} are on the app.${off.length ? ' Not logged in yet:' : ''}`,
    ...list(off.map((c) => ({ title: c.parentName || `Parent of ${c.name}`, meta: `parent of ${c.name} · ${c.parentPhone} · ${programName(d, c.programId)}` }))),
    link: { label: 'Open Parent Invite', path: '/parent-invite' },
  };
}

function parentNotes(x: Ctx): Reply {
  const { d } = x;
  const link = { label: 'Open Parent Notes', path: '/parent-notes' };
  const open = d.parentNotes.filter((n) => !n.reply).sort((a, b) => b.at.localeCompare(a.at));
  if (!open.length) return { text: 'All parent notes have been answered. 🎉', link };
  const name = (id: string) => d.children.find((c) => c.id === id)?.name ?? 'Unknown child';
  return { text: `${plural(open.length, 'parent note')} waiting for a reply:`,
    ...list(open.map((n) => ({ title: name(n.childId), meta: `"${n.text.length > 80 ? n.text.slice(0, 77) + '…' : n.text}" · ${fmtDate(n.at.slice(0, 10))}` }))), link };
}

function expenses(x: Ctx): Reply {
  const { d } = x;
  const link = { label: 'Open Expenses', path: '/expenses' };
  if (x.has('pending', 'overdue')) {
    const l = d.expenses.filter((e) => ['due', 'overdue', 'pending', 'processing'].includes(e.status) && (!x.has('overdue') || e.status === 'overdue'));
    if (!l.length) return { text: 'No unpaid expenses.', link };
    return { text: `${plural(l.length, 'unpaid expense')} totalling ${money(l.reduce((s, e) => s + e.amount, 0))}:`,
      ...list(l.map((e: Expense) => ({ title: e.name, meta: `${money(e.amount)} · ${e.payee} · ${e.status} · ${fmtDate(e.date)}` }))), link };
  }
  const p = x.period.explicit ? x.period : resolvePeriod(new Set(['month']), d.today);
  const l = d.expenses.filter((e) => e.date >= p.from && e.date <= p.to);
  const byCat = new Map<string, number>();
  for (const e of l) byCat.set(e.category || 'Other', (byCat.get(e.category || 'Other') ?? 0) + e.amount);
  return { text: `${money(l.reduce((s, e) => s + e.amount, 0))} spent ${p.label} across ${plural(l.length, 'expense')}.`,
    ...list([...byCat.entries()].sort((a, b) => b[1] - a[1]).map(([c, n]) => ({ title: c, meta: money(n) }))), link };
}

function inventory(x: Ctx): Reply {
  const { d } = x;
  const link = { label: 'Open Inventory', path: '/inventory/current-stock' };
  const low = d.inventory.filter((i: InventoryItem) => i.qty <= LOW_STOCK).sort((a, b) => a.qty - b.qty);
  if (!low.length) return { text: `All ${plural(d.inventory.length, 'item')} have more than ${LOW_STOCK} in stock.`, link };
  return { text: `${plural(low.length, 'item')} running low (${LOW_STOCK} or fewer left):`, ...list(low.map((i) => ({ title: i.name, meta: `${i.qty} left · ${i.category}` }))), link };
}

function tasks(x: Ctx): Reply {
  const { d } = x;
  const link = { label: 'Open My Tasks', path: '/my-tasks' };
  let l = d.tasks.filter((t: Task) => !t.done);
  if (x.has('overdue')) l = l.filter((t) => t.due && t.due < d.today);
  else if (x.period.explicit) l = l.filter((t) => t.due && t.due <= x.period.to);
  if (!l.length) return { text: 'No open tasks. 🎉', link };
  return { text: `${plural(l.length, 'open task')}:`,
    ...list(l.sort((a, b) => (a.due || '9').localeCompare(b.due || '9')).map((t) => ({ title: t.title,
      meta: [t.due ? `due ${fmtDate(t.due)}${t.due < d.today ? ' (overdue)' : ''}` : '', t.assignee].filter(Boolean).join(' · ') }))), link };
}

function notices(x: Ctx): Reply {
  const { d } = x;
  const l = d.notices.filter((n: Notice) => !n.archived && (!x.has('important') || n.important)).sort((a, b) => b.at.localeCompare(a.at));
  const link = { label: 'Open Notice Board', path: '/notice-board' };
  if (!l.length) return { text: x.has('important') ? 'No important notices right now.' : 'The notice board is empty.', link };
  return { text: `Latest ${x.has('important') ? 'important ' : ''}notices:`,
    ...list(l.map((n) => ({ title: (n.important ? '⭐ ' : '') + n.title, meta: `${n.author} · ${fmtDate(n.at.slice(0, 10))}` }))), link };
}

const help = (): Reply => ({
  text: 'I answer questions from your school data, right here in the browser. Try asking about pending fees, attendance, enquiries, ' +
    'events, birthdays, children or staff in a program, parents not on the app, unanswered parent notes, expenses, low stock or open tasks. ' +
    'You can name a child ("fees of Aarav") or a program ("absent in Playgroup") and add "yesterday", "this week" or "this month".',
  suggestions: STARTER_QUESTIONS,
});

interface Intent { run: (x: Ctx) => Reply; need: (x: Ctx) => boolean; w: Record<string, number>; kid?: number; program?: number; }
const INTENTS: Intent[] = [
  { run: fees, need: (x) => x.has('fee', 'pending', 'overdue', 'paid'), w: { fee: 4, pending: 3, overdue: 3, paid: 2, amount: 1 }, kid: 1, program: 1 },
  { run: attendance, need: (x) => x.has('attendance', 'present', 'absent', 'leave', 'unmarked'), w: { attendance: 4, present: 3, absent: 3, leave: 3, unmarked: 3, frequent: 1 }, kid: 1, program: 1 },
  { run: enquiries, need: (x) => x.has('enquiry', 'followup'), w: { enquiry: 5, followup: 5, enrolled: 1, closed: 1 } },
  { run: events, need: (x) => x.has('event'), w: { event: 4 }, program: 0.5 },
  { run: birthdays, need: (x) => x.has('birthday'), w: { birthday: 6 } },
  { run: logins, need: (x) => x.has('login'), w: { login: 5, parent: 1, negate: 1 } },
  { run: parentNotes, need: (x) => x.has('note'), w: { note: 4, parent: 1, pending: 1 } },
  { run: expenses, need: (x) => x.has('expense'), w: { expense: 5, pending: 1, amount: 1 } },
  { run: inventory, need: (x) => x.has('stock'), w: { stock: 5, low: 1 } },
  { run: tasks, need: (x) => x.has('task'), w: { task: 5, pending: 1, overdue: 1 } },
  { run: notices, need: (x) => x.has('notice'), w: { notice: 5, important: 1 } },
  { run: childProfile, need: (x) => x.kids.length > 0, w: { contact: 3, parent: 3, info: 2 }, kid: 2 },
  { run: staffList, need: (x) => x.has('staff', 'teach') || (x.staffs.length > 0 && !x.kids.length), w: { staff: 2, teach: 2, list: 0.5, contact: 1 }, program: 1 },
  { run: children, need: (x) => x.has('child', 'program', 'boy', 'girl', 'graduated', 'deactivated') || x.programs.length > 0,
    w: { child: 1.5, program: 1.5, count: 0.5, list: 0.5, boy: 1, girl: 1, graduated: 2, deactivated: 2 }, program: 1 },
];

/** Answers a question from the loaded school data. Pure: no I/O, no randomness. */
export function ask(question: string, data: AssistantData): Reply {
  if (!question.trim()) return help();
  const x = parse(question, data);
  let best: Intent | null = null, bestScore = 0;
  for (const intent of INTENTS) {
    if (!intent.need(x)) continue;
    const score = Object.entries(intent.w).reduce((s, [c, w]) => s + (x.concepts.has(c) ? w : 0), 0)
      + (x.kids.length ? intent.kid ?? 0 : 0) + (x.programs.length ? intent.program ?? 0 : 0);
    if (score > bestScore) { best = intent; bestScore = score; }
  }
  if (x.command && x.page) return { text: `${x.page.label} is one click away:`, link: { label: `Open ${x.page.label}`, path: x.page.path } };
  if (best && bestScore >= 1.5) return best.run(x);
  if (x.page) return { text: `Looking for ${x.page.label}?`, link: { label: `Open ${x.page.label}`, path: x.page.path } };
  if (x.has('help')) return help();
  if (x.has('greet')) return { text: 'Hello! 👋 What would you like to know about your school today?', suggestions: STARTER_QUESTIONS };
  if (x.has('thanks')) return { text: "You're welcome! Anything else?", suggestions: STARTER_QUESTIONS.slice(0, 3) };
  return { text: "Sorry, I didn't catch that. I can answer questions about fees, attendance, enquiries, events, birthdays, children, staff, parent notes, expenses, stock and tasks. Try one of these:",
    suggestions: STARTER_QUESTIONS };
}
