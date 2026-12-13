export type AttStatus = 'in' | 'out' | 'absent' | 'leave';

export interface Program { id: string; name: string; }
export interface Child {
  id: string; name: string; programId: string | null; gender: 'Male' | 'Female';
  dob: string; bloodGroup: string; regId: string; parentName: string; parentRelation: 'FATHER' | 'MOTHER' | 'GUARDIAN';
  parentPhone: string; parentLoggedIn: boolean; status: 'active' | 'deactivated' | 'graduated' | 'archived';
  graduatedOn?: string; graduatedFrom?: string; deactivatedOn?: string;
}
export interface Staff {
  id: string; name: string; phone: string; email: string; programIds: string[]; designation: string;
  loggedIn: boolean; lastActive?: string;
}
export interface Driver { id: string; name: string; phone: string; license: string; callParents: boolean; routes: string[]; loggedIn: boolean; lastActive?: string; }
export interface AttendanceMark { status: AttStatus; time: string; }
export interface Notice {
  id: string; title: string; body: string; programIds: string[]; author: string; at: string; important: boolean; archived: boolean;
}
export interface ActivityLog {
  id: string; type: string; title: string; childIds: string[]; staffIds?: string[]; details: string; by: string; at: string;
  tags: string[]; media?: string[];
}
export interface ParentNote { id: string; childId: string; text: string; at: string; reply?: string; repliedAt?: string; }
export interface Conversation { id: string; kind: 'direct' | 'group' | 'broadcast'; title: string; staffIds: string[]; messages: { from: string; text: string; at: string }[]; }
export type InvoiceStatus = 'paid' | 'due' | 'overdue' | 'partly' | 'clearance' | 'pending' | 'refund';
export interface Invoice { id: string; number: string; childId: string; programId: string; amount: number; paid: number; status: InvoiceStatus; dueDate: string; year: string; title: string; }
export type ExpenseStatus = 'paid' | 'due' | 'overdue' | 'pending' | 'processing' | 'clearance';
export interface Expense { id: string; date: string; name: string; amount: number; payee: string; category: string; account: string; method: string; status: ExpenseStatus; }
export type EnquiryStatus = 'open' | 'enrolled' | 'closed' | 'followup';
export interface Enquiry { id: string; name: string; childName: string; relation: string; phone: string; address: string; assignedTo: string; followup: string; status: EnquiryStatus; labels: string[]; createdAt: string; programInterest: string; notes: string; }
export interface CalEvent { id: string; title: string; date: string; programIds: string[]; description: string; color: string; }
export interface InventoryItem { id: string; name: string; category: string; qty: number; cost: number; sell: number; }
export interface Album { id: string; name: string; date: string; programIds: string[]; photos: string[]; }
export interface Assessment { id: string; name: string; programId: string; scaleId: string; date: string; skills: string[]; scores: Record<string, Record<string, string>>; /** skill name -> API skill id */ skillIds: Record<string, string>; }
export interface AssessmentScale { id: string; name: string; levels: string[]; }
export interface LessonPlan { id: string; title: string; programId: string; date: string; subject: string; objectives: string; status: 'draft' | 'published'; }
export interface SchoolProfile {
  name: string; registeredName: string; phone: string; email: string; address: string; website: string;
  locality: string; city: string; state: string; pincode: string; country: string; logo?: string;
}
export interface Task { id: string; title: string; due: string; done: boolean; assignee: string; }
export interface Subject { id: string; name: string; }
