import { appendAudit, db, wait } from '@/api/store';
import {
  validatePartnerRequest,
  type PartnerFirmSize,
  type PartnerRole,
} from '@/lib/partnerRequest';
import type {
  Case,
  Client,
  ConsentRecord,
  ConsentStatus,
  Document,
  Hearing,
  Lead,
  LeadStatus,
  Message,
  Task,
  TaskStatus,
} from '@/types';

const genFileRef = () => `FILE/2026/${String(Math.floor(Math.random() * 9000) + 1000).padStart(4, '0')}`;

// Clients
export async function listClients(): Promise<Client[]> {
  await wait(70);
  return [...db.clients];
}

export async function getClient(id: string): Promise<Client | null> {
  await wait(60);
  const found = db.clients.find(c => c.id === id) || null;
  if (found) appendAudit('Viewed record', `${found.name} (${found.lskRef})`, 'Client');
  return found ? { ...found } : null;
}

export async function createClient(input: Omit<Client, 'id' | 'date' | 'lskRef' | 'tags'> & { lskRef?: string; tags?: string[] }): Promise<Client> {
  await wait(100);
  const created: Client = {
    ...input,
    id: `c_${Math.random().toString(36).slice(2, 8)}`,
    date: new Date().toISOString().split('T')[0],
    lskRef: input.lskRef || genFileRef(),
    tags: input.tags || [],
  };
  db.clients = [created, ...db.clients];
  appendAudit('Created record', `${created.name} (${created.lskRef})`, 'Client');
  return created;
}

export async function updateClient(id: string, patch: Partial<Client>): Promise<Client> {
  await wait(90);
  const idx = db.clients.findIndex(c => c.id === id);
  if (idx === -1) throw new Error('Client not found');
  const updated = { ...db.clients[idx], ...patch };
  db.clients[idx] = updated;
  appendAudit('Updated record', `${updated.name} (${updated.lskRef})`, 'Client');
  return updated;
}

export async function deleteClient(id: string): Promise<Client[]> {
  await wait(90);
  const backup = [...db.clients];
  const target = db.clients.find(c => c.id === id);
  db.clients = db.clients.filter(c => c.id !== id);
  if (target) appendAudit('Deleted record', `${target.name} (${target.lskRef})`, 'Client');
  return backup;
}

export async function restoreClients(snapshot: Client[]): Promise<void> {
  await wait(50);
  db.clients = [...snapshot];
}

// Cases
export async function listCases(): Promise<Case[]> {
  await wait(70);
  return [...db.cases];
}

export async function getCase(id: string): Promise<Case | null> {
  await wait(60);
  const idx = db.cases.findIndex(c => c.id === id);
  if (idx === -1) return null;
  db.cases[idx] = { ...db.cases[idx], lastOpened: new Date().toISOString() };
  appendAudit('Viewed record', db.cases[idx].caseNo, 'Case');
  return { ...db.cases[idx] };
}

export async function createCase(input: Omit<Case, 'id' | 'filingDate'> & { filingDate?: string }): Promise<Case> {
  await wait(100);
  const created: Case = {
    ...input,
    id: `cs_${Math.random().toString(36).slice(2, 8)}`,
    filingDate: input.filingDate || new Date().toISOString().split('T')[0],
    lastOpened: new Date().toISOString(),
  };
  db.cases = [created, ...db.cases];
  appendAudit('Created record', created.caseNo, 'Case');
  return created;
}

export async function updateCase(id: string, patch: Partial<Case>): Promise<Case> {
  await wait(90);
  const idx = db.cases.findIndex(c => c.id === id);
  if (idx === -1) throw new Error('Case not found');
  const updated = { ...db.cases[idx], ...patch };
  db.cases[idx] = updated;
  appendAudit('Updated record', updated.caseNo, 'Case');
  return updated;
}

export async function deleteCase(id: string): Promise<Case[]> {
  await wait(90);
  const backup = [...db.cases];
  const target = db.cases.find(c => c.id === id);
  db.cases = db.cases.filter(c => c.id !== id);
  if (target) appendAudit('Deleted record', target.caseNo, 'Case');
  return backup;
}

export async function restoreCases(snapshot: Case[]): Promise<void> {
  await wait(50);
  db.cases = [...snapshot];
}

// Hearings
export async function listHearings(): Promise<Hearing[]> {
  await wait(70);
  return [...db.hearings];
}

export async function createHearing(input: Omit<Hearing, 'id'>): Promise<Hearing> {
  await wait(90);
  const created: Hearing = { ...input, id: `h_${Math.random().toString(36).slice(2, 8)}` };
  db.hearings = [created, ...db.hearings];
  appendAudit('Created record', created.title, 'Hearing');
  return created;
}

export async function deleteHearing(id: string): Promise<Hearing[]> {
  await wait(80);
  const backup = [...db.hearings];
  const target = db.hearings.find(h => h.id === id);
  db.hearings = db.hearings.filter(h => h.id !== id);
  if (target) appendAudit('Deleted record', target.title, 'Hearing');
  return backup;
}

export async function restoreHearings(snapshot: Hearing[]): Promise<void> {
  await wait(50);
  db.hearings = [...snapshot];
}

// Documents
export async function listDocuments(): Promise<Document[]> {
  await wait(70);
  return [...db.documents];
}

export async function createDocument(input: Omit<Document, 'id' | 'uploaded' | 'version'>): Promise<Document> {
  await wait(90);
  const created: Document = {
    ...input,
    id: `d_${Math.random().toString(36).slice(2, 8)}`,
    uploaded: new Date().toISOString().split('T')[0],
    version: 1,
  };
  db.documents = [created, ...db.documents];
  appendAudit('Created record', created.name, 'Document');
  return created;
}

export async function deleteDocument(id: string): Promise<Document[]> {
  await wait(80);
  const backup = [...db.documents];
  const target = db.documents.find(d => d.id === id);
  db.documents = db.documents.filter(d => d.id !== id);
  if (target) appendAudit('Deleted record', target.name, 'Document');
  return backup;
}

export async function restoreDocuments(snapshot: Document[]): Promise<void> {
  await wait(50);
  db.documents = [...snapshot];
}

// Tasks
export async function listTasks(): Promise<Task[]> {
  await wait(70);
  return [...db.tasks];
}

export async function createTask(input: Omit<Task, 'id'>): Promise<Task> {
  await wait(90);
  const created: Task = { ...input, id: `tk_${Math.random().toString(36).slice(2, 8)}` };
  db.tasks = [created, ...db.tasks];
  appendAudit('Created record', created.title, 'Task');
  return created;
}

export async function cycleTaskStatus(id: string): Promise<Task> {
  await wait(60);
  const cycle: TaskStatus[] = ['Pending', 'In Progress', 'Done'];
  const idx = db.tasks.findIndex(t => t.id === id);
  if (idx === -1) throw new Error('Task not found');
  const nextStatus = cycle[(cycle.indexOf(db.tasks[idx].status) + 1) % 3];
  db.tasks[idx] = { ...db.tasks[idx], status: nextStatus };
  appendAudit('Updated record', db.tasks[idx].title, 'Task');
  return db.tasks[idx];
}

export async function bulkCompleteTasks(ids: string[]): Promise<Task[]> {
  await wait(80);
  const backup = [...db.tasks];
  const idSet = new Set(ids);
  db.tasks = db.tasks.map(t => (idSet.has(t.id) ? { ...t, status: 'Done' } : t));
  appendAudit('Updated record', `${ids.length} task(s) completed`, 'Task');
  return backup;
}

export async function deleteTask(id: string): Promise<Task[]> {
  await wait(80);
  const backup = [...db.tasks];
  const target = db.tasks.find(t => t.id === id);
  db.tasks = db.tasks.filter(t => t.id !== id);
  if (target) appendAudit('Deleted record', target.title, 'Task');
  return backup;
}

export async function restoreTasks(snapshot: Task[]): Promise<void> {
  await wait(50);
  db.tasks = [...snapshot];
}

// Communications
export async function listMessages(): Promise<Message[]> {
  await wait(70);
  return [...db.messages];
}

export async function createMessage(input: Omit<Message, 'id' | 'date'>): Promise<Message> {
  await wait(90);
  const created: Message = {
    ...input,
    id: `m_${Math.random().toString(36).slice(2, 8)}`,
    date: new Date().toISOString().split('T')[0],
  };
  db.messages = [created, ...db.messages];
  appendAudit('Created record', `Communication (${created.type})`, 'Communication');
  return created;
}

export async function deleteMessage(id: string): Promise<Message[]> {
  await wait(80);
  const backup = [...db.messages];
  db.messages = db.messages.filter(m => m.id !== id);
  appendAudit('Deleted record', 'Communication entry', 'Communication');
  return backup;
}

export async function restoreMessages(snapshot: Message[]): Promise<void> {
  await wait(50);
  db.messages = [...snapshot];
}

// Leads
export async function listLeads(): Promise<Lead[]> {
  await wait(70);
  return [...db.leads];
}

export async function createLead(input: Omit<Lead, 'id' | 'date' | 'status'> & { status?: LeadStatus }): Promise<Lead> {
  await wait(100);
  const created: Lead = {
    ...input,
    id: `l_${Math.random().toString(36).slice(2, 8)}`,
    status: input.status || 'NEW',
    date: new Date().toISOString().split('T')[0],
  };
  db.leads = [created, ...db.leads];
  appendAudit('Created record', created.fullName, 'Lead');
  return created;
}

export async function updateLeadStatus(id: string, status: LeadStatus): Promise<Lead> {
  await wait(80);
  const idx = db.leads.findIndex(l => l.id === id);
  if (idx === -1) throw new Error('Lead not found');
  db.leads[idx] = { ...db.leads[idx], status };
  appendAudit('Updated record', `${db.leads[idx].fullName} (${status})`, 'Lead');
  return db.leads[idx];
}

export async function convertLeadToClient(id: string): Promise<Client> {
  await wait(120);
  const idx = db.leads.findIndex(l => l.id === id);
  if (idx === -1) throw new Error('Lead not found');
  const lead = db.leads[idx];
  db.leads[idx] = { ...lead, status: 'CONVERTED' };
  const client: Client = {
    id: `c_${Math.random().toString(36).slice(2, 8)}`,
    name: lead.fullName,
    email: lead.email,
    phone: lead.phone,
    caseType: (lead.practiceArea as Client['caseType']) || 'Commercial Dispute',
    status: 'Active',
    priority: 'Medium',
    location: lead.county || 'Nairobi',
    notes: lead.matterSummary,
    date: new Date().toISOString().split('T')[0],
    lskRef: genFileRef(),
    tags: ['Converted Lead'],
  };
  db.clients = [client, ...db.clients];
  appendAudit('Created record', `${client.name} (${client.lskRef})`, 'Client');
  return client;
}

// Consent (append-only timeline)
export async function listConsentRecords(entityType: 'client' | 'case', entityId: string): Promise<ConsentRecord[]> {
  await wait(60);
  return db.consentRecords
    .filter(r => r.entityType === entityType && r.entityId === entityId)
    .sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime());
}

export async function recordConsentEntry(input: {
  entityType: 'client' | 'case';
  entityId: string;
  purpose: string;
  lawfulBasis: string;
  status: ConsentStatus;
  policyVersion: string;
  recordedBy: string;
}): Promise<ConsentRecord> {
  await wait(100);
  const entry: ConsentRecord = {
    id: `con_${Math.random().toString(36).slice(2, 8)}`,
    entityType: input.entityType,
    entityId: input.entityId,
    purpose: input.purpose,
    lawfulBasis: input.lawfulBasis,
    status: input.status,
    recordedAt: new Date().toISOString(),
    policyVersion: input.policyVersion,
    recordedBy: input.recordedBy,
  };
  db.consentRecords = [entry, ...db.consentRecords];
  appendAudit('Recorded consent', `${input.status}: ${input.purpose}`, 'Consent');
  return entry;
}

// Global search through src/api/
export interface SearchResults {
  clients: Client[];
  cases: Case[];
  tasks: Task[];
  documents: Document[];
  leads: Lead[];
}

export async function globalSearch(query: string): Promise<SearchResults> {
  await wait(50);
  const q = query.trim().toLowerCase();
  if (q.length < 2) {
    return { clients: [], cases: [], tasks: [], documents: [], leads: [] };
  }
  return {
    clients: db.clients.filter(
      c => c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || c.lskRef.toLowerCase().includes(q),
    ),
    cases: db.cases.filter(
      c => c.title.toLowerCase().includes(q) || c.caseNo.toLowerCase().includes(q) || c.court.toLowerCase().includes(q),
    ),
    tasks: db.tasks.filter(t => t.title.toLowerCase().includes(q) || t.assignedTo.toLowerCase().includes(q)),
    documents: db.documents.filter(d => d.name.toLowerCase().includes(q) || d.type.toLowerCase().includes(q)),
    leads: db.leads.filter(l => l.fullName.toLowerCase().includes(q) || l.practiceArea.toLowerCase().includes(q)),
  };
}

export interface PartnerRequestInput {
  firmName: string;
  contactName: string;
  role: PartnerRole;
  email: string;
  phone: string;
  firmSize: PartnerFirmSize;
  note?: string;
}

export interface PartnerRequestReceipt {
  id: string;
  submittedAt: string;
  firmName: string;
}

export async function submitPartnerRequest(input: PartnerRequestInput): Promise<PartnerRequestReceipt> {
  await wait(240);
  const errors = validatePartnerRequest({
    firmName: input.firmName,
    contactName: input.contactName,
    role: input.role,
    email: input.email,
    phone: input.phone,
    firmSize: input.firmSize,
    note: input.note ?? '',
  });
  const firstError = Object.values(errors)[0];
  if (firstError) {
    throw new Error(firstError);
  }
  if (input.email.toLowerCase().includes('fail@')) {
    throw new Error('We could not send your request right now. Please try again.');
  }
  return {
    id: `req_${Math.random().toString(36).slice(2, 8)}`,
    submittedAt: new Date().toISOString(),
    firmName: input.firmName.trim(),
  };
}
