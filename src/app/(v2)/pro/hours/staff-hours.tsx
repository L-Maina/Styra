'use client';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { t } from '@/core/copy';
import { cn } from '@/lib/utils';
import { HoursEditor } from './hours-editor';

interface Member { id: string; name: string; rules: { weekday: number; start: string; end: string }[] }

/** Each team member keeps their own week. One person: just the editor. */
export function StaffHours({ staff }: { staff: Member[] }) {
  const [who, setWho] = useState(staff[0]?.id);
  const current = staff.find((m) => m.id === who) ?? staff[0];
  if (!current) return null;
  return (
    <div className="space-y-4">
      {staff.length > 1 && (
        <div role="radiogroup" aria-label={t('pro.whoseHours')} className="flex flex-wrap gap-2">
          {staff.map((m) => (
            <button key={m.id} type="button" role="radio" aria-checked={m.id === current.id} onClick={() => setWho(m.id)} className={cn('press relative min-h-11 rounded-full px-4 text-[15px] font-semibold', m.id === current.id ? 'text-primary-foreground' : 'glass glass-bar')}>
              {m.id === current.id && <motion.span layoutId="hours-who" className="absolute inset-0 -z-10 rounded-full bg-primary" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
              {m.name}
            </button>
          ))}
        </div>
      )}
      <HoursEditor key={current.id} initial={current.rules} staffId={current.id} />
    </div>
  );
}
