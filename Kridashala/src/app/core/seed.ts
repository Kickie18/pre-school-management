import {
  Album, Assessment, AssessmentScale, CalEvent, Child, Conversation, Driver, Enquiry, Expense, InventoryItem,
  Invoice, LessonPlan, Notice, ParentNote, Program, SchoolProfile, Staff, Task, ActivityLog,
} from './models';

/** Deterministic PRNG so the demo data is stable between reloads. */
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}
const r = rng(42);
const pick = <T>(arr: T[]): T => arr[Math.floor(r() * arr.length)];
const int = (min: number, max: number) => Math.floor(r() * (max - min + 1)) + min;
const pad = (n: number) => String(n).padStart(2, '0');
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const daysAgo = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return d; };
const phone = () => `9${int(100000000, 999999999)}`;

const FIRST_B = ['Aditya', 'Arjun', 'Vihaan', 'Reyansh', 'Kabir', 'Ishaan', 'Rohan', 'Dhruv', 'Aryan', 'Shaurya', 'Vivaan', 'Krish', 'Yash', 'Atharv', 'Ved', 'Neel', 'Om', 'Rudra', 'Laksh', 'Tanay'];
const FIRST_G = ['Ananya', 'Diya', 'Saanvi', 'Aadhya', 'Myra', 'Kiara', 'Ira', 'Navya', 'Anika', 'Riya', 'Tara', 'Meera', 'Sia', 'Avni', 'Pari', 'Kavya', 'Nila', 'Ishita', 'Zara', 'Mahi'];
const LAST = ['Sharma', 'Iyer', 'Nair', 'Reddy', 'Menon', 'Rao', 'Pillai', 'Kumar', 'Das', 'Joshi', 'Gupta', 'Bhat', 'Varma', 'Shetty', 'Mehta', 'Kapoor', 'Sen', 'Patel'];
const PARENT_M = ['Rahul', 'Vikram', 'Suresh', 'Arvind', 'Karthik', 'Manoj', 'Prakash', 'Anand', 'Sanjay', 'Naveen'];
const PARENT_F = ['Priya', 'Lakshmi', 'Divya', 'Kavitha', 'Sneha', 'Pooja', 'Revathi', 'Shalini', 'Nandini', 'Swathi'];
const BLOOD = ['A+', 'B+', 'O+', 'AB+', 'A-', 'O-', '--'];

export const SEED_PROGRAMS: Program[] = [
  { id: 'p-daycare', name: 'Day care' },
  { id: 'p-grade1', name: 'Grade 1' },
  { id: 'p-nura', name: 'Nursery Sec A' },
  { id: 'p-nurb', name: 'Nursery Sec B' },
  { id: 'p-play', name: 'Playgroup' },
];
const PROGRAM_SIZES: Record<string, number> = { 'p-daycare': 22, 'p-grade1': 6, 'p-nura': 14, 'p-nurb': 15, 'p-play': 14 };

function makeChildren(): Child[] {
  const list: Child[] = [];
  let n = 1;
  const used = new Set<string>();
  const uniqueName = (g: 'Male' | 'Female') => {
    for (;;) {
      const name = `${pick(g === 'Male' ? FIRST_B : FIRST_G)} ${pick(LAST)}`;
      if (!used.has(name)) { used.add(name); return name; }
    }
  };
  const mk = (programId: string | null, status: Child['status']): Child => {
    const gender = r() > 0.5 ? 'Male' : 'Female';
    const rel = r() > 0.5 ? 'FATHER' : 'MOTHER';
    const name = uniqueName(gender);
    const dob = iso(new Date(2020 + int(0, 3), int(0, 11), int(1, 28)));
    return {
      id: `c${n}`, regId: `KS${String(1000 + n++)}`, name, programId, gender, dob, bloodGroup: pick(BLOOD),
      parentName: `${pick(rel === 'FATHER' ? PARENT_M : PARENT_F)} ${name.split(' ')[1]}`, parentRelation: rel,
      parentPhone: phone(), parentLoggedIn: r() > 0.25, status,
    };
  };
  for (const p of SEED_PROGRAMS) for (let i = 0; i < PROGRAM_SIZES[p.id]; i++) list.push(mk(p.id, 'active'));
  list.push(mk(null, 'active'));
  for (let i = 0; i < 5; i++) {
    const c = mk(null, 'graduated');
    c.graduatedFrom = pick(['Nursery Sec B', 'PP1', 'PP2', 'Playgroup']);
    c.graduatedOn = iso(daysAgo(int(60, 500)));
    list.push(c);
  }
  for (let i = 0; i < 3; i++) { const c = mk(pick(SEED_PROGRAMS).id, 'deactivated'); c.deactivatedOn = iso(daysAgo(int(10, 200))); list.push(c); }
  return list.sort((a, b) => a.name.localeCompare(b.name));
}

function makeStaff(): Staff[] {
  const staff: [string, string, string[]][] = [
    ['Anitha Admin', 'Administrator', ['p-daycare', 'p-grade1', 'p-nura', 'p-nurb', 'p-play']],
    ['Bhavana Raghavan', 'Principal', ['p-daycare', 'p-grade1', 'p-nura', 'p-nurb', 'p-play']],
    ['Chitra Sundar', 'Teacher', ['p-nura']],
    ['Deepika Mohan', 'Teacher', ['p-nurb']],
    ['Esha Krishnan', 'Teacher', ['p-play']],
    ['Farah Siddiqui', 'Teacher', ['p-grade1']],
    ['Gowri Shankar', 'Caretaker', ['p-daycare']],
    ['Hema Latha', 'Helper', []],
    ['Indira Venkat', 'Helper', []],
    ['Janani Prasad', 'Teacher', ['p-play', 'p-nura']],
    ['Kamala Devi', 'Caretaker', ['p-daycare']],
    ['Lavanya Ramesh', 'Accountant', []],
    ['Malini Arun', 'Teacher', ['p-nurb']],
    ['Nirmala Joseph', 'Helper', []],
  ];
  return staff.map(([name, designation, programIds], i) => ({
    id: `s${i + 1}`, name, designation, programIds, phone: phone(),
    email: r() > 0.4 ? `${name.split(' ')[0].toLowerCase()}@kridashala.edu` : '',
    loggedIn: r() > 0.25, lastActive: r() > 0.25 ? daysAgo(int(0, 120)).toISOString() : undefined,
  }));
}

export function buildSeed() {
  const children = makeChildren();
  const staff = makeStaff();
  const active = children.filter((c) => c.status === 'active' && c.programId);
  const drivers: Driver[] = [{ id: 'd1', name: 'Murugan Selvam', phone: phone(), license: 'TN22X2019000123', callParents: false, routes: [], loggedIn: true, lastActive: daysAgo(40).toISOString() }];

  const notices: Notice[] = [
    { id: 'n1', title: 'Invitation to Parent Orientation Program', important: true, archived: false, author: 'Bhavana Raghavan', at: daysAgo(3).toISOString(),
      programIds: ['p-daycare', 'p-grade1', 'p-play', 'p-nura'],
      body: 'Dear Parents,\n\nWe are delighted to invite you to our Parent Orientation Program, designed to give you an insight into your child\'s exciting journey at our school.\n\nDate: Saturday\nTime: 9:30 am – 12:30 pm\nVenue: School Auditorium\n\nThis session will provide an overview of our curriculum, daily routines, school policies, and ways you can support your child\'s learning at home. It\'s also a great opportunity to meet our teachers.' },
    { id: 'n2', title: 'Annual Day Rehearsals', important: false, archived: false, author: 'Chitra Sundar', at: daysAgo(6).toISOString(), programIds: ['p-nura', 'p-nurb'],
      body: 'Annual day rehearsals will be held every afternoon this week. Please send your child with a water bottle and comfortable clothes.' },
    { id: 'n3', title: 'Holiday on account of Diwali', important: true, archived: false, author: 'Anitha Admin', at: daysAgo(20).toISOString(), programIds: SEED_PROGRAMS.map((p) => p.id),
      body: 'The school will remain closed for Diwali. Wishing all our families a safe and joyful festival of lights!' },
    { id: 'n4', title: 'Fee payment reminder – Term 2', important: false, archived: true, author: 'Lavanya Ramesh', at: daysAgo(45).toISOString(), programIds: SEED_PROGRAMS.map((p) => p.id),
      body: 'This is a gentle reminder that Term 2 fees are due by the end of this month.' },
  ];

  const now = new Date();
  const logs: ActivityLog[] = [];
  const types = [
    ['Attendance', 'Checked-In'], ['Attendance', 'Checked-Out'], ['Food', 'Lunch'], ['Sleep', 'Nap'],
    ['Play and Learn', 'Art'], ['Star', 'Helping'], ['Diary', 'Homework'], ['Health', 'Medicine'], ['Potty', 'Diaper – Dry'],
  ];
  for (let i = 0; i < 26; i++) {
    const [type, title] = pick(types);
    const d = new Date(now.getTime() - int(0, 7 * 24) * 3600_000);
    const cnt = int(1, 6);
    const childIds = Array.from({ length: cnt }, () => pick(active).id).filter((v, idx, a) => a.indexOf(v) === idx);
    logs.push({ id: `l${i}`, type, title, childIds, details: type === 'Diary' ? 'Please practise the rhyme taught today.' : '', by: pick(staff).name, at: d.toISOString(), tags: [title] });
  }
  logs.sort((a, b) => b.at.localeCompare(a.at));

  const parentNotes: ParentNote[] = [
    { id: 'pn1', childId: active[30]?.id ?? active[0].id, text: 'My child has a mild cold, please ensure warm water is given.', at: daysAgo(1).toISOString() },
    { id: 'pn2', childId: active[35]?.id ?? active[1].id, text: 'Will pick up early today at 2 PM.', at: daysAgo(2).toISOString(), reply: 'Noted, thank you!', repliedAt: daysAgo(2).toISOString() },
    { id: 'pn3', childId: active[50]?.id ?? active[2].id, text: 'Please share the list of items needed for the craft activity.', at: daysAgo(4).toISOString() },
    { id: 'pn4', childId: active[55]?.id ?? active[3].id, text: 'Thank you for the lovely photos from the field trip!', at: daysAgo(5).toISOString() },
  ];

  const invoices: Invoice[] = [];
  let inv = 1;
  for (const c of active) {
    for (const term of ['Term 1', 'Term 2', 'Term 3']) {
      if (c.programId === 'p-grade1') continue;
      const amount = pick([12000, 15000, 18000, 9000]);
      const status = pick<Invoice['status']>(['paid', 'paid', 'paid', 'due', 'overdue', 'partly', 'pending']);
      invoices.push({ id: `i${inv}`, number: `INV-${String(inv++).padStart(4, '0')}`, childId: c.id, programId: c.programId!, title: `${term} Fees`, amount,
        paid: status === 'paid' ? amount : status === 'partly' ? amount / 2 : 0, status, year: '2026-27', dueDate: iso(daysAgo(int(-40, 90))) });
    }
  }

  const expenses: Expense[] = Array.from({ length: 14 }, (_, i) => ({
    id: `e${i}`, date: iso(daysAgo(i * 2 + 1)), name: pick(['Notebook Distribution', 'Milk Supply', 'Stationery Restock', 'Cleaning Supplies', 'Electricity Bill', 'Craft Materials', 'Snacks', 'Internet Bill']),
    amount: pick([96, 190, 450, 1200, 3500, 780, 2600]), payee: pick(['Supplies Vendor', 'Fresh Dairy', 'City Power', 'Office Mart', 'Net Connect']),
    category: pick(['Stationery', 'Food', 'Utilities', 'Maintenance']), account: pick(['Main Account', 'Petty Cash']),
    method: pick(['UPI', 'Cash', 'Bank Transfer', 'Card']), status: pick<Expense['status']>(['paid', 'paid', 'clearance', 'due', 'pending']),
  }));

  const enquiries: Enquiry[] = Array.from({ length: 18 }, (_, i) => {
    const g = r() > 0.5 ? 'Male' : 'Female';
    const child = pick(g === 'Male' ? FIRST_B : FIRST_G);
    const rel = r() > 0.5 ? 'Mother' : 'Father';
    const parent = `${pick(rel === 'Mother' ? PARENT_F : PARENT_M)} ${pick(LAST)}`;
    return {
      id: `q${i}`, name: parent, childName: child, relation: rel, phone: phone(), address: pick(['Perumbakkam, Chennai', 'Sholinganallur, Chennai', 'Medavakkam, Chennai', 'Velachery, Chennai']),
      assignedTo: pick(staff.slice(0, 3)).name, followup: r() > 0.5 ? iso(daysAgo(int(-10, 5))) : '', status: pick<Enquiry['status']>(['open', 'enrolled', 'enrolled', 'closed', 'followup']),
      labels: r() > 0.6 ? ['Walk-in'] : [], createdAt: daysAgo(int(1, 120)).toISOString(), programInterest: pick(SEED_PROGRAMS).name, notes: '',
    };
  });

  const m = now.getMonth(); const y = now.getFullYear();
  const events: CalEvent[] = [
    { id: 'ev1', title: "Children's Day Celebration", date: iso(new Date(y, m, 14)), programIds: SEED_PROGRAMS.map((p) => p.id), description: 'Fun games and performances.', color: '#8b5cf6' },
    { id: 'ev2', title: 'Parent-Teacher Meeting', date: iso(new Date(y, m, 21)), programIds: ['p-nura', 'p-nurb'], description: 'Term progress review.', color: '#0891b2' },
    { id: 'ev3', title: 'Field Trip – Farm Visit', date: iso(new Date(y, m, 27)), programIds: ['p-play'], description: 'Bring a cap and water bottle.', color: '#059669' },
    { id: 'ev4', title: 'Art Exhibition', date: iso(new Date(y, m, 8)), programIds: ['p-grade1'], description: '', color: '#d97706' },
  ];

  const inventory: InventoryItem[] = [
    ['A4 Black Sheets pack', 'Stationery', 180], ['Glitter Pen', 'Stationery', 10], ['Skewer Stick', 'Stationery', 80], ['Glue Stick', 'Stationery', 18],
    ['Normal Chart', 'Stationery', 7], ['Chalk Box', 'Stationery', 50], ['Crepe Paper', 'Stationery', 9], ['Colour Charts', 'Stationery', 12],
    ['School Bag', 'Uniform', 650], ['T-Shirt (S)', 'Uniform', 350], ['Water Bottle', 'Accessories', 220], ['Building Blocks Set', 'Toys', 1200],
  ].map(([name, category, price], i) => ({ id: `inv${i}`, name: name as string, category: category as string, qty: int(0, 40), cost: price as number, sell: price as number }));

  const scales: AssessmentScale[] = [
    { id: 'sc1', name: 'Emerging / Developing / Achieved', levels: ['Emerging', 'Developing', 'Achieved'] },
    { id: 'sc2', name: 'Grades A–D', levels: ['A', 'B', 'C', 'D'] },
  ];
  const assessments: Assessment[] = [];
  const lessonPlans: LessonPlan[] = [
    { id: 'lp1', title: 'Shapes Around Us', programId: 'p-nura', date: iso(daysAgo(-2)), subject: 'Math', objectives: 'Identify circle, square and triangle in the environment.', status: 'published' },
    { id: 'lp2', title: 'Rhyme Time: Twinkle Twinkle', programId: 'p-play', date: iso(daysAgo(-1)), subject: 'Language', objectives: 'Recite with actions.', status: 'draft' },
  ];
  const conversations: Conversation[] = [];
  const albums: Album[] = [];
  const tasks: Task[] = [
    { id: 't1', title: 'Review Term 2 invoices', due: iso(daysAgo(-3)), done: false, assignee: 'Anitha Admin' },
    { id: 't2', title: 'Prepare annual day schedule', due: iso(daysAgo(-7)), done: false, assignee: 'Bhavana Raghavan' },
  ];

  const school: SchoolProfile = {
    name: 'Kridashala - BHS', registeredName: 'Kridashala Learning Centre', phone: '9876543210', email: 'hello@kridashala.edu',
    address: 'Block 5, Hillside Villas', website: '', locality: 'Perumbakkam', city: 'Chennai', state: 'Tamil Nadu', pincode: '600126', country: 'India',
  };

  return { programs: SEED_PROGRAMS, children, staff, drivers, notices, logs, parentNotes, invoices, expenses, enquiries, events, inventory, scales, assessments, lessonPlans, conversations, albums, tasks, school };
}
