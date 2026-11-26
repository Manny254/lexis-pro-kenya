import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileText,
  Info,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { ClientStatus, CaseStage, LeadStatus, Priority, TaskStatus, UserRole } from '@/types';

export const ClientStatusBadge: React.FC<{ status: ClientStatus }> = ({ status }) => {
  if (status === 'Active') {
    return (
      <Badge variant="success">
        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
        Active
      </Badge>
    );
  }
  if (status === 'Consultation') {
    return (
      <Badge variant="warning">
        <Clock className="h-3 w-3" aria-hidden="true" />
        Consultation
      </Badge>
    );
  }
  return (
    <Badge variant="neutral">
      <XCircle className="h-3 w-3" aria-hidden="true" />
      Closed
    </Badge>
  );
};

export const PriorityBadge: React.FC<{ priority: Priority }> = ({ priority }) => {
  if (priority === 'High') {
    return (
      <Badge variant="error">
        <AlertCircle className="h-3 w-3" aria-hidden="true" />
        High
      </Badge>
    );
  }
  if (priority === 'Medium') {
    return (
      <Badge variant="warning">
        <Clock className="h-3 w-3" aria-hidden="true" />
        Medium
      </Badge>
    );
  }
  return (
    <Badge variant="neutral">
      <Info className="h-3 w-3" aria-hidden="true" />
      Low
    </Badge>
  );
};

export const CaseStageBadge: React.FC<{ stage: CaseStage }> = ({ stage }) => {
  const variant =
    stage === 'Hearing' || stage === 'Appeal'
      ? 'error'
      : stage === 'Judgment'
        ? 'brass'
        : stage === 'Closed'
          ? 'neutral'
          : stage === 'Mediation'
            ? 'info'
            : 'default';
  return (
    <Badge variant={variant}>
      <FileText className="h-3 w-3" aria-hidden="true" />
      {stage}
    </Badge>
  );
};

export const TaskStatusBadge: React.FC<{ status: TaskStatus }> = ({ status }) => {
  if (status === 'Done') {
    return (
      <Badge variant="success">
        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
        Done
      </Badge>
    );
  }
  if (status === 'In Progress') {
    return (
      <Badge variant="info">
        <Clock className="h-3 w-3" aria-hidden="true" />
        In Progress
      </Badge>
    );
  }
  return (
    <Badge variant="warning">
      <AlertCircle className="h-3 w-3" aria-hidden="true" />
      Pending
    </Badge>
  );
};

export const LeadStatusBadge: React.FC<{ status: LeadStatus }> = ({ status }) => {
  const map: Record<LeadStatus, { variant: 'info' | 'warning' | 'success' | 'default' | 'neutral'; label: string }> = {
    NEW: { variant: 'info', label: 'New' },
    CONTACTED: { variant: 'warning', label: 'Contacted' },
    QUALIFIED: { variant: 'success', label: 'Qualified' },
    CONVERTED: { variant: 'default', label: 'Converted' },
    DEAD: { variant: 'neutral', label: 'Archived' },
  };
  const cfg = map[status];
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
};

export const RoleBadge: React.FC<{ role: UserRole }> = ({ role }) => {
  if (role === 'admin') {
    return (
      <Badge variant="brass">
        <ShieldCheck className="h-3 w-3" aria-hidden="true" />
        Admin
      </Badge>
    );
  }
  if (role === 'attorney') {
    return (
      <Badge variant="info">
        <FileText className="h-3 w-3" aria-hidden="true" />
        Advocate
      </Badge>
    );
  }
  return (
    <Badge variant="neutral">
      <Info className="h-3 w-3" aria-hidden="true" />
      Staff
    </Badge>
  );
};

export const ConsentStatusBadge: React.FC<{ status: 'Granted' | 'Withdrawn' }> = ({ status }) => {
  if (status === 'Granted') {
    return (
      <Badge variant="success">
        <ShieldCheck className="h-3 w-3" aria-hidden="true" />
        Granted
      </Badge>
    );
  }
  return (
    <Badge variant="error">
      <ShieldAlert className="h-3 w-3" aria-hidden="true" />
      Withdrawn
    </Badge>
  );
};
