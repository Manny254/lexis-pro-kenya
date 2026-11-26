import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, CheckSquare, FileText, User, UserPlus } from 'lucide-react';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { useGlobalSearch } from '@/api/hooks';

interface GlobalSearchProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const GlobalSearch: React.FC<GlobalSearchProps> = ({ open, onOpenChange }) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const { data, isLoading } = useGlobalSearch(query);

  const hasQuery = query.trim().length >= 2;
  const total =
    (data?.clients.length ?? 0) +
    (data?.cases.length ?? 0) +
    (data?.tasks.length ?? 0) +
    (data?.documents.length ?? 0) +
    (data?.leads.length ?? 0);

  const goTo = (path: string) => {
    onOpenChange(false);
    setQuery('');
    navigate(path);
  };

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput
        value={query}
        onValueChange={setQuery}
        placeholder="Search clients, cases, tasks, documents…"
      />
      <CommandList>
        {!hasQuery && (
          <div className="py-8 text-center text-sm text-ink-muted">
            Type at least 2 characters to search across the firm.
          </div>
        )}

        {hasQuery && isLoading && (
          <div className="py-8 text-center text-sm text-ink-muted">Searching firm records…</div>
        )}

        {hasQuery && !isLoading && total === 0 && (
          <CommandEmpty>Nothing matches "{query}".</CommandEmpty>
        )}

        {hasQuery && data && data.clients.length > 0 && (
          <CommandGroup heading="Clients">
            {data.clients.map(c => (
              <CommandItem key={c.id} value={`client-${c.id}`} onSelect={() => goTo(`/app/clients/${c.id}`)}>
                <User className="mr-2.5 h-4 w-4 text-ink-muted" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium text-ink-900">{c.name}</div>
                  <div className="truncate text-xs text-ink-muted">
                    {c.caseType} · <span className="font-mono">{c.lskRef}</span>
                  </div>
                </div>
                <span className="ml-2 text-xs text-ink-muted">{c.status}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {hasQuery && data && data.cases.length > 0 && (
          <CommandGroup heading="Cases">
            {data.cases.map(cs => (
              <CommandItem key={cs.id} value={`case-${cs.id}`} onSelect={() => goTo(`/app/cases/${cs.id}`)}>
                <Briefcase className="mr-2.5 h-4 w-4 text-ink-muted" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium text-ink-900">{cs.title}</div>
                  <div className="truncate text-xs text-ink-muted">
                    <span className="font-mono">{cs.caseNo}</span> · {cs.court}
                  </div>
                </div>
                <span className="ml-2 text-xs text-ink-muted">{cs.stage}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {hasQuery && data && data.tasks.length > 0 && (
          <CommandGroup heading="Tasks">
            {data.tasks.map(t => (
              <CommandItem key={t.id} value={`task-${t.id}`} onSelect={() => goTo('/app/tasks')}>
                <CheckSquare className="mr-2.5 h-4 w-4 text-ink-muted" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium text-ink-900">{t.title}</div>
                  <div className="truncate text-xs text-ink-muted">
                    Due {t.deadline} · {t.assignedTo}
                  </div>
                </div>
                <span className="ml-2 text-xs text-ink-muted">{t.status}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {hasQuery && data && data.documents.length > 0 && (
          <CommandGroup heading="Documents">
            {data.documents.map(d => (
              <CommandItem key={d.id} value={`doc-${d.id}`} onSelect={() => goTo('/app/documents')}>
                <FileText className="mr-2.5 h-4 w-4 text-ink-muted" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium text-ink-900">{d.name}</div>
                  <div className="truncate text-xs text-ink-muted">{d.type}</div>
                </div>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {hasQuery && data && data.leads.length > 0 && (
          <CommandGroup heading="Leads">
            {data.leads.map(l => (
              <CommandItem key={l.id} value={`lead-${l.id}`} onSelect={() => goTo('/app/leads')}>
                <UserPlus className="mr-2.5 h-4 w-4 text-ink-muted" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium text-ink-900">{l.fullName}</div>
                  <div className="truncate text-xs text-ink-muted">{l.practiceArea}</div>
                </div>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
      </CommandList>
    </CommandDialog>
  );
};

export default GlobalSearch;
