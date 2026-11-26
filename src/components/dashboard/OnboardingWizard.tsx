import React, { useState } from 'react';
import { Calendar, FolderKanban, ShieldCheck } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Seal } from '@/components/Seal';

interface OnboardingWizardProps {
  open: boolean;
  onDone: () => void;
  userName: string;
}

const STEPS = [
  {
    icon: ShieldCheck,
    title: 'Your clients’ files stay yours',
    desc: 'Every record in this workspace belongs strictly to your chambers. Client files, case notes, and consent entries stay private to your firm.',
  },
  {
    icon: Calendar,
    title: 'Start your morning on Today',
    desc: 'Today puts your hearings, court mentions, and overdue deadlines first so you know in seconds that nothing has been missed.',
  },
  {
    icon: FolderKanban,
    title: 'Keep every brief in order',
    desc: 'Link clients, cases, documents, tasks, and communications in one quiet ledger, and jump anywhere with Ctrl/Cmd+K.',
  },
];

const OnboardingWizard: React.FC<OnboardingWizardProps> = ({ open, onDone, userName }) => {
  const [step, setStep] = useState(0);
  const current = STEPS[step];
  const Icon = current.icon;
  const isLast = step === STEPS.length - 1;

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) onDone(); }}>
      <DialogContent className="max-w-[480px]">
        <DialogHeader className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-medium text-brass-text">
            <Seal size={20} />
            <span>Karibu, {userName.split(' ')[0]}</span>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-md border border-hairline bg-paper text-ink-900">
            <Icon className="h-5 w-5" />
          </div>
          <DialogTitle>{current.title}</DialogTitle>
          <DialogDescription className="text-[15px] leading-6 text-ink-700">
            {current.desc}
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-1.5 pt-2">
          {STEPS.map((s, i) => (
            <button
              key={s.title}
              type="button"
              onClick={() => setStep(i)}
              aria-label={`Step ${i + 1}`}
              className={`h-1.5 rounded-full transition-all duration-150 ${
                i === step ? 'w-6 bg-primary' : 'w-2 bg-hairline-strong'
              }`}
            />
          ))}
        </div>

        <DialogFooter className="pt-2">
          {step > 0 ? (
            <Button type="button" variant="secondary" onClick={() => setStep(s => s - 1)}>
              Back
            </Button>
          ) : (
            <Button type="button" variant="ghost" onClick={onDone}>
              Skip
            </Button>
          )}
          {!isLast ? (
            <Button type="button" onClick={() => setStep(s => s + 1)}>
              Continue
            </Button>
          ) : (
            <Button type="button" onClick={onDone}>
              Open Today
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default OnboardingWizard;
