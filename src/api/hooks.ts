import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as practiceApi from '@/api/practice';
import * as adminApi from '@/api/admin';
import * as authApi from '@/api/auth';
import type { Case, Client, ConsentStatus, Document, Hearing, Lead, LeadStatus, Message, Task, UserRole } from '@/types';

export const queryKeys = {
  firmName: ['firmName'] as const,
  firmPublic: ['firmPublic'] as const,
  clients: ['clients'] as const,
  client: (id: string) => ['clients', id] as const,
  cases: ['cases'] as const,
  case: (id: string) => ['cases', id] as const,
  hearings: ['hearings'] as const,
  documents: ['documents'] as const,
  tasks: ['tasks'] as const,
  messages: ['messages'] as const,
  leads: ['leads'] as const,
  consent: (type: 'client' | 'case', id: string) => ['consent', type, id] as const,
  team: ['team'] as const,
  invitations: ['invitations'] as const,
  audit: (filters?: Record<string, string>) => ['audit', filters || {}] as const,
  chainStatus: ['chainStatus'] as const,
  exports: ['exports'] as const,
  sessions: ['sessions'] as const,
  scheduledAction: ['scheduledAction'] as const,
  search: (q: string) => ['search', q] as const,
};

export function useFirmName() {
  return useQuery({ queryKey: queryKeys.firmName, queryFn: authApi.getFirmName });
}

export function useFirmPublicInfo() {
  return useQuery({ queryKey: queryKeys.firmPublic, queryFn: authApi.getFirmPublicInfo });
}

export function useClients() {
  return useQuery({ queryKey: queryKeys.clients, queryFn: practiceApi.listClients });
}

export function useClient(id: string) {
  return useQuery({
    queryKey: queryKeys.client(id),
    queryFn: () => practiceApi.getClient(id),
    enabled: !!id,
  });
}

export function useCases() {
  return useQuery({ queryKey: queryKeys.cases, queryFn: practiceApi.listCases });
}

export function useCase(id: string) {
  return useQuery({
    queryKey: queryKeys.case(id),
    queryFn: () => practiceApi.getCase(id),
    enabled: !!id,
  });
}

export function useHearings() {
  return useQuery({ queryKey: queryKeys.hearings, queryFn: practiceApi.listHearings });
}

export function useDocuments() {
  return useQuery({ queryKey: queryKeys.documents, queryFn: practiceApi.listDocuments });
}

export function useTasks() {
  return useQuery({ queryKey: queryKeys.tasks, queryFn: practiceApi.listTasks });
}

export function useMessages() {
  return useQuery({ queryKey: queryKeys.messages, queryFn: practiceApi.listMessages });
}

export function useLeads() {
  return useQuery({ queryKey: queryKeys.leads, queryFn: practiceApi.listLeads });
}

export function useConsentRecords(entityType: 'client' | 'case', entityId: string) {
  return useQuery({
    queryKey: queryKeys.consent(entityType, entityId),
    queryFn: () => practiceApi.listConsentRecords(entityType, entityId),
    enabled: !!entityId,
  });
}

export function useGlobalSearch(query: string) {
  return useQuery({
    queryKey: queryKeys.search(query),
    queryFn: () => practiceApi.globalSearch(query),
    enabled: query.trim().length >= 2,
  });
}

// Admin & Security hooks
export function useTeamMembers() {
  return useQuery({ queryKey: queryKeys.team, queryFn: adminApi.listTeamMembers });
}

export function useInvitations() {
  return useQuery({ queryKey: queryKeys.invitations, queryFn: adminApi.listInvitations });
}

export function useAuditLogs(filters?: { actor?: string; action?: string; range?: 'all' | 'today' | '7d' | '30d' }) {
  return useQuery({
    queryKey: queryKeys.audit(filters as Record<string, string>),
    queryFn: () => adminApi.listAuditLogs(filters),
  });
}

export function useChainStatus() {
  return useQuery({ queryKey: queryKeys.chainStatus, queryFn: adminApi.getAuditChainStatus });
}

export function usePastExports() {
  return useQuery({ queryKey: queryKeys.exports, queryFn: adminApi.listPastExports });
}

export function useSessions() {
  return useQuery({ queryKey: queryKeys.sessions, queryFn: adminApi.listUserSessions });
}

export function useScheduledAction() {
  return useQuery({ queryKey: queryKeys.scheduledAction, queryFn: adminApi.getScheduledDestructiveAction });
}

// Mutations
export function usePracticeMutations() {
  const qc = useQueryClient();

  const invalidateAll = () => {
    qc.invalidateQueries({ queryKey: queryKeys.clients });
    qc.invalidateQueries({ queryKey: queryKeys.cases });
    qc.invalidateQueries({ queryKey: queryKeys.hearings });
    qc.invalidateQueries({ queryKey: queryKeys.documents });
    qc.invalidateQueries({ queryKey: queryKeys.tasks });
    qc.invalidateQueries({ queryKey: queryKeys.messages });
    qc.invalidateQueries({ queryKey: queryKeys.leads });
    qc.invalidateQueries({ queryKey: ['audit'] });
  };

  return {
    createClient: useMutation({
      mutationFn: (input: Omit<Client, 'id' | 'date' | 'lskRef' | 'tags'> & { lskRef?: string; tags?: string[] }) =>
        practiceApi.createClient(input),
      onSuccess: () => invalidateAll(),
    }),
    updateClient: useMutation({
      mutationFn: ({ id, patch }: { id: string; patch: Partial<Client> }) => practiceApi.updateClient(id, patch),
      onSuccess: (_data, vars) => {
        qc.invalidateQueries({ queryKey: queryKeys.client(vars.id) });
        invalidateAll();
      },
    }),
    deleteClient: useMutation({
      mutationFn: (id: string) => practiceApi.deleteClient(id),
      onSuccess: () => invalidateAll(),
    }),
    restoreClients: useMutation({
      mutationFn: (snapshot: Client[]) => practiceApi.restoreClients(snapshot),
      onSuccess: () => invalidateAll(),
    }),
    createCase: useMutation({
      mutationFn: (input: Omit<Case, 'id' | 'filingDate'> & { filingDate?: string }) => practiceApi.createCase(input),
      onSuccess: () => invalidateAll(),
    }),
    updateCase: useMutation({
      mutationFn: ({ id, patch }: { id: string; patch: Partial<Case> }) => practiceApi.updateCase(id, patch),
      onSuccess: (_data, vars) => {
        qc.invalidateQueries({ queryKey: queryKeys.case(vars.id) });
        invalidateAll();
      },
    }),
    deleteCase: useMutation({
      mutationFn: (id: string) => practiceApi.deleteCase(id),
      onSuccess: () => invalidateAll(),
    }),
    restoreCases: useMutation({
      mutationFn: (snapshot: Case[]) => practiceApi.restoreCases(snapshot),
      onSuccess: () => invalidateAll(),
    }),
    createHearing: useMutation({
      mutationFn: (input: Omit<Hearing, 'id'>) => practiceApi.createHearing(input),
      onSuccess: () => invalidateAll(),
    }),
    deleteHearing: useMutation({
      mutationFn: (id: string) => practiceApi.deleteHearing(id),
      onSuccess: () => invalidateAll(),
    }),
    restoreHearings: useMutation({
      mutationFn: (snapshot: Hearing[]) => practiceApi.restoreHearings(snapshot),
      onSuccess: () => invalidateAll(),
    }),
    createDocument: useMutation({
      mutationFn: (input: Omit<Document, 'id' | 'uploaded' | 'version'>) => practiceApi.createDocument(input),
      onSuccess: () => invalidateAll(),
    }),
    deleteDocument: useMutation({
      mutationFn: (id: string) => practiceApi.deleteDocument(id),
      onSuccess: () => invalidateAll(),
    }),
    restoreDocuments: useMutation({
      mutationFn: (snapshot: Document[]) => practiceApi.restoreDocuments(snapshot),
      onSuccess: () => invalidateAll(),
    }),
    createTask: useMutation({
      mutationFn: (input: Omit<Task, 'id'>) => practiceApi.createTask(input),
      onSuccess: () => invalidateAll(),
    }),
    cycleTaskStatus: useMutation({
      mutationFn: (id: string) => practiceApi.cycleTaskStatus(id),
      onSuccess: () => invalidateAll(),
    }),
    bulkCompleteTasks: useMutation({
      mutationFn: (ids: string[]) => practiceApi.bulkCompleteTasks(ids),
      onSuccess: () => invalidateAll(),
    }),
    deleteTask: useMutation({
      mutationFn: (id: string) => practiceApi.deleteTask(id),
      onSuccess: () => invalidateAll(),
    }),
    restoreTasks: useMutation({
      mutationFn: (snapshot: Task[]) => practiceApi.restoreTasks(snapshot),
      onSuccess: () => invalidateAll(),
    }),
    createMessage: useMutation({
      mutationFn: (input: Omit<Message, 'id' | 'date'>) => practiceApi.createMessage(input),
      onSuccess: () => invalidateAll(),
    }),
    deleteMessage: useMutation({
      mutationFn: (id: string) => practiceApi.deleteMessage(id),
      onSuccess: () => invalidateAll(),
    }),
    restoreMessages: useMutation({
      mutationFn: (snapshot: Message[]) => practiceApi.restoreMessages(snapshot),
      onSuccess: () => invalidateAll(),
    }),
    createLead: useMutation({
      mutationFn: (input: Omit<Lead, 'id' | 'date' | 'status'> & { status?: LeadStatus }) => practiceApi.createLead(input),
      onSuccess: () => invalidateAll(),
    }),
    updateLeadStatus: useMutation({
      mutationFn: ({ id, status }: { id: string; status: LeadStatus }) => practiceApi.updateLeadStatus(id, status),
      onSuccess: () => invalidateAll(),
    }),
    convertLead: useMutation({
      mutationFn: (id: string) => practiceApi.convertLeadToClient(id),
      onSuccess: () => invalidateAll(),
    }),
    recordConsent: useMutation({
      mutationFn: (input: {
        entityType: 'client' | 'case';
        entityId: string;
        purpose: string;
        lawfulBasis: string;
        status: ConsentStatus;
        policyVersion: string;
        recordedBy: string;
      }) => practiceApi.recordConsentEntry(input),
      onSuccess: (_d, vars) => {
        qc.invalidateQueries({ queryKey: queryKeys.consent(vars.entityType, vars.entityId) });
        qc.invalidateQueries({ queryKey: ['audit'] });
      },
    }),
    inviteMember: useMutation({
      mutationFn: ({ email, role }: { email: string; role: UserRole }) => adminApi.inviteTeamMember(email, role),
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: queryKeys.invitations });
        qc.invalidateQueries({ queryKey: ['audit'] });
      },
    }),
    resendInvitation: useMutation({
      mutationFn: (id: string) => adminApi.resendInvitation(id),
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: queryKeys.invitations });
        qc.invalidateQueries({ queryKey: ['audit'] });
      },
    }),
    revokeInvitation: useMutation({
      mutationFn: (id: string) => adminApi.revokeInvitation(id),
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: queryKeys.invitations });
        qc.invalidateQueries({ queryKey: ['audit'] });
      },
    }),
    changeRole: useMutation({
      mutationFn: ({ memberId, role }: { memberId: string; role: UserRole }) => adminApi.changeMemberRole(memberId, role),
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: queryKeys.team });
        qc.invalidateQueries({ queryKey: ['audit'] });
      },
    }),
    deactivateMember: useMutation({
      mutationFn: (memberId: string) => adminApi.deactivateMember(memberId),
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: queryKeys.team });
        qc.invalidateQueries({ queryKey: ['audit'] });
      },
    }),
    reactivateMember: useMutation({
      mutationFn: (memberId: string) => adminApi.reactivateMember(memberId),
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: queryKeys.team });
        qc.invalidateQueries({ queryKey: ['audit'] });
      },
    }),
    verifyChain: useMutation({
      mutationFn: (simulateFailure?: boolean) => adminApi.verifyAuditChain(simulateFailure),
      onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.chainStatus }),
    }),
    runExport: useMutation({
      mutationFn: (simulateFailure?: boolean) => adminApi.runFirmDataExport(simulateFailure),
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: queryKeys.exports });
        qc.invalidateQueries({ queryKey: ['audit'] });
      },
    }),
    signOutSession: useMutation({
      mutationFn: (sessionId: string) => adminApi.signOutUserSession(sessionId),
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: queryKeys.sessions });
        qc.invalidateQueries({ queryKey: ['audit'] });
      },
    }),
    scheduleAction: useMutation({
      mutationFn: ({ type, targetLabel }: { type: 'delete_firm' | 'remove_last_admin'; targetLabel: string }) =>
        adminApi.scheduleDestructiveAction(type, targetLabel),
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: queryKeys.scheduledAction });
        qc.invalidateQueries({ queryKey: ['audit'] });
      },
    }),
    cancelAction: useMutation({
      mutationFn: () => adminApi.cancelScheduledDestructiveAction(),
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: queryKeys.scheduledAction });
        qc.invalidateQueries({ queryKey: ['audit'] });
      },
    }),
  };
}

export function useSubmitPartnerRequest() {
  return useMutation({
    mutationFn: (input: practiceApi.PartnerRequestInput) => practiceApi.submitPartnerRequest(input),
  });
}
