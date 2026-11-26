export type UserRole = 'admin' | 'attorney' | 'staff';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  lskNumber?: string;
}

export type ClientStatus = 'Active' | 'Consultation' | 'Closed';
export type Priority = 'High' | 'Medium' | 'Low';

export const CASE_TYPES = [
  'Land Dispute', 'Conveyancing', 'Criminal Defense', 'Family Law',
  'Commercial Dispute', 'Constitutional Petition', 'Employment / Labour',
  'Succession / Probate', 'Judicial Review', 'Debt Recovery',
  'Intellectual Property', 'Immigration', 'Personal Injury', 'Tax Dispute',
] as const;
export type CaseType = typeof CASE_TYPES[number];

export const KENYAN_COURTS = [
  'Supreme Court of Kenya',
  'Court of Appeal – Nairobi',
  'High Court – Milimani',
  'High Court – Mombasa',
  'High Court – Kisumu',
  'High Court – Nakuru',
  'Employment & Labour Court – Nairobi',
  'Environment & Land Court – Nairobi',
  'Milimani Commercial Courts',
  'Nairobi Magistrate Court',
  'Mombasa Magistrate Court',
  'Kisumu Chief Magistrate Court',
  'Eldoret Magistrate Court',
  'Anti-Corruption Court',
  "Children's Court – Nairobi",
] as const;

export const KENYAN_COUNTIES = [
  'Nairobi', 'Mombasa', 'Kwale', 'Kilifi', 'Tana River', 'Lamu', 'Taita-Taveta',
  'Garissa', 'Wajir', 'Mandera', 'Marsabit', 'Isiolo', 'Meru', 'Tharaka-Nithi',
  'Embu', 'Kitui', 'Machakos', 'Makueni', 'Nyandarua', 'Nyeri', 'Kirinyaga',
  "Murang'a", 'Kiambu', 'Turkana', 'West Pokot', 'Samburu', 'Trans Nzoia',
  'Uasin Gishu', 'Elgeyo-Marakwet', 'Nandi', 'Baringo', 'Laikipia', 'Nakuru',
  'Narok', 'Kajiado', 'Kericho', 'Bomet', 'Kakamega', 'Vihiga', 'Bungoma',
  'Busia', 'Siaya', 'Kisumu', 'Homa Bay', 'Migori', 'Kisii', 'Nyamira',
] as const;

export const CASE_STAGES = ['Filing', 'Pre-Trial', 'Mediation', 'Hearing', 'Judgment', 'Appeal', 'Closed'] as const;
export type CaseStage = typeof CASE_STAGES[number];

export const HEARING_TYPES = ['Mention', 'Pre-Trial', 'Mediation', 'Hearing', 'Judgment', 'Ruling', 'Appeal'] as const;
export type HearingType = typeof HEARING_TYPES[number];

export const DOC_TYPES = [
  'Court Pleading', 'Title Document', 'Contract', 'Affidavit',
  'Correspondence', 'Evidence', 'Other',
] as const;
export type DocType = typeof DOC_TYPES[number];

export const COMM_TYPES = ['Call', 'Email', 'WhatsApp', 'Meeting', 'Note'] as const;
export type CommType = typeof COMM_TYPES[number];

export type TaskStatus = 'Pending' | 'In Progress' | 'Done';

export type LeadStatus = 'NEW' | 'CONTACTED' | 'QUALIFIED' | 'CONVERTED' | 'DEAD';
export type LeadSource = 'BOOKING_FORM' | 'REFERRAL' | 'WALK_IN' | 'OTHER';

export interface Lead {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  matterSummary: string;
  status: LeadStatus;
  source: LeadSource;
  county: string;
  practiceArea: string;
  date: string;
}

export interface Client {
  id: string;
  name: string;
  email: string;
  phone: string;
  caseType: CaseType;
  status: ClientStatus;
  priority: Priority;
  location: string;
  notes: string;
  date: string;
  lskRef: string;
  tags: string[];
}

export interface Case {
  id: string;
  clientId: string;
  title: string;
  court: string;
  caseNo: string;
  stage: CaseStage;
  nextHearing: string;
  filingDate: string;
  advocate: string;
  description: string;
  lastOpened?: string;
}

export interface Hearing {
  id: string;
  caseId: string;
  clientId: string;
  title: string;
  court: string;
  date: string;
  time: string;
  type: HearingType;
  judge: string;
  notes: string;
}

export interface Document {
  id: string;
  clientId: string;
  caseId?: string;
  name: string;
  size: string;
  type: DocType;
  fileExt: string;
  uploaded: string;
  uploadedBy: string;
  version: number;
}

export interface Task {
  id: string;
  title: string;
  assignedTo: string;
  deadline: string;
  clientId?: string;
  caseId?: string;
  status: TaskStatus;
  priority: Priority;
}

export interface Message {
  id: string;
  clientId: string;
  type: CommType;
  content: string;
  date: string;
  author: string;
  followUp?: string;
}

export type ConsentStatus = 'Granted' | 'Withdrawn';

export interface ConsentRecord {
  id: string;
  entityType: 'client' | 'case';
  entityId: string;
  purpose: string;
  lawfulBasis: string;
  status: ConsentStatus;
  recordedAt: string;
  policyVersion: string;
  recordedBy: string;
}

export type MemberStatus = 'Active' | 'Inactive';

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: MemberStatus;
  joinedAt: string;
  lskNumber?: string;
}

export interface PendingInvitation {
  id: string;
  email: string;
  role: UserRole;
  sentAt: string;
  expiresAt: string;
  token: string;
  status: 'Pending' | 'Revoked' | 'Accepted';
}

export type AuditAction =
  | 'Signed in'
  | 'Signed out'
  | 'Viewed record'
  | 'Created record'
  | 'Updated record'
  | 'Deleted record'
  | 'Recorded consent'
  | 'Changed role'
  | 'Invited member'
  | 'Deactivated member'
  | 'Exported firm data'
  | 'Scheduled irreversible action'
  | 'Cancelled irreversible action'
  | 'Updated security';

export interface AuditLogEntry {
  id: string;
  actorName: string;
  actorEmail: string;
  actorRole?: UserRole;
  action: AuditAction;
  recordLabel: string;
  recordType: string;
  timestamp: string;
  hashPreview?: string;
}

export interface AuditChainStatus {
  verified: boolean;
  lastCheckedAt: string;
  detail?: string;
}

export interface ExportRecord {
  id: string;
  createdAt: string;
  runBy: string;
  sha256: string;
  recordCount: number;
}

export interface UserSession {
  id: string;
  device: string;
  location: string;
  lastActiveAt: string;
  current: boolean;
}

export interface ScheduledDestructiveAction {
  id: string;
  type: 'delete_firm' | 'remove_last_admin';
  targetLabel: string;
  scheduledFor: string;
  requestedBy: string;
}
