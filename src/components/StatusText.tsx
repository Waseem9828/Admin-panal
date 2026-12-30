import React from 'react';
import { CheckCircle2, Clock, PlayCircle, XCircle } from 'lucide-react';
import type { Lang } from '../utils/i18n';

type Tone = 'positive' | 'warning' | 'danger' | 'info' | 'neutral';

const STATUS_MAP: Record<string, { en: string; hi: string; tone: Tone }> = {
  active: { en: 'Active', hi: 'चालू', tone: 'positive' },
  approved: { en: 'Approved', hi: 'मंज़ूर', tone: 'positive' },
  paid: { en: 'Paid', hi: 'भुगतान हुआ', tone: 'positive' },
  completed: { en: 'Finished', hi: 'पूरा', tone: 'positive' },
  resolved: { en: 'Solved', hi: 'हल हुआ', tone: 'positive' },
  credited: { en: 'Added', hi: 'जुड़ गया', tone: 'positive' },
  sent: { en: 'Sent', hi: 'भेज दिया', tone: 'positive' },
  success: { en: 'Success', hi: 'सफल', tone: 'positive' },

  pending: { en: 'Pending', hi: 'बाकी है', tone: 'warning' },
  waiting: { en: 'Waiting', hi: 'इंतज़ार', tone: 'warning' },
  disputed: { en: 'Dispute', hi: 'विवाद', tone: 'warning' },
  in_progress: { en: 'Working', hi: 'जाँच में', tone: 'info' },
  open: { en: 'New', hi: 'नई शिकायत', tone: 'warning' },
  suspended: { en: 'On Hold', hi: 'रोका गया', tone: 'warning' },

  live: { en: 'Live Now', hi: 'चालू मैच', tone: 'info' },

  blocked: { en: 'Blocked', hi: 'ब्लॉक', tone: 'danger' },
  rejected: { en: 'Rejected', hi: 'रद्द', tone: 'danger' },
  cancelled: { en: 'Cancelled', hi: 'रद्द', tone: 'neutral' },
  closed: { en: 'Closed', hi: 'बंद', tone: 'neutral' },
  disabled: { en: 'Off', hi: 'बंद', tone: 'neutral' },
  failed: { en: 'Failed', hi: 'फेल', tone: 'danger' },
  reversed: { en: 'Returned', hi: 'वापस', tone: 'danger' },
};

const TONE_CLASSES: Record<Tone, string> = {
  positive: 'text-emerald-700 dark:text-emerald-400',
  warning: 'text-amber-700 dark:text-amber-400',
  danger: 'text-red-700 dark:text-red-400',
  info: 'text-sky-700 dark:text-sky-400',
  neutral: 'text-slate-600 dark:text-slate-400',
};

function ToneIcon({ tone }: { tone: Tone }) {
  if (tone === 'positive') return <CheckCircle2 className="w-4 h-4 shrink-0" />;
  if (tone === 'warning') return <Clock className="w-4 h-4 shrink-0" />;
  if (tone === 'danger') return <XCircle className="w-4 h-4 shrink-0" />;
  if (tone === 'info') return <PlayCircle className="w-4 h-4 shrink-0" />;
  return null;
}

export function StatusText({
  status,
  label,
  lang = 'en',
  size = 'sm',
}: {
  status: string;
  label?: string;
  lang?: Lang;
  size?: 'sm' | 'md';
}) {
  const meta = STATUS_MAP[status] ?? {
    en: status.replace(/_/g, ' '),
    hi: status.replace(/_/g, ' '),
    tone: 'neutral' as Tone,
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-bold whitespace-nowrap ${
        size === 'md' ? 'text-[15px]' : 'text-sm'
      } ${TONE_CLASSES[meta.tone]}`}
    >
      <ToneIcon tone={meta.tone} />
      <span>{label ?? (lang === 'hi' ? meta.hi : meta.en)}</span>
    </span>
  );
}
