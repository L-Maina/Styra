'use client';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { BadgeCheck, Check, Clock, FileText, IdCard, MapPin, TriangleAlert, Upload } from 'lucide-react';
import { t } from '@/core/copy';
import { ApiFailure } from '@/lib/v2/api';
import { cn } from '@/lib/utils';
import { FeedbackButton } from '@/components/v2/feedback-button';
import { SnipLoader } from '@/components/v2/snip-loader';
import { LocationPicker } from '@/components/v2/map/location-picker';
import { Section } from '@/components/v2/ui';

type Kind = 'ID_FRONT' | 'ID_BACK' | 'PERMIT';
interface Verification {
  status: 'NONE' | 'SUBMITTED' | 'VERIFIED' | 'REJECTED';
  note: string | null;
  documents: { id: string; kind: Kind; contentType: string }[];
  checklist: { idFront: boolean; idBack: boolean; permit: boolean; location: boolean };
  canSubmit: boolean;
}

const STATUS = {
  NONE: { icon: IdCard, tone: 'bg-foreground/10' },
  SUBMITTED: { icon: Clock, tone: 'bg-[var(--info)]/20' },
  VERIFIED: { icon: BadgeCheck, tone: 'bg-[var(--success)]/20' },
  REJECTED: { icon: TriangleAlert, tone: 'bg-destructive/15' },
} as const;

async function send(kind: Kind, file: File): Promise<Verification> {
  const form = new FormData();
  form.set('kind', kind);
  form.set('file', file);
  const res = await fetch('/api/v2/pro/verification', { method: 'POST', body: form });
  const json = await res.json();
  if (!json.ok) throw new ApiFailure(json.error.code, json.error.ref);
  return json.data.verification;
}

/** One document slot: shows what's uploaded and replaces it on a new pick. */
function DocSlot({ kind, label, hint, v, onDone, locked }: { kind: Kind; label: string; hint: string; v: Verification; onDone: (v: Verification) => void; locked: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const doc = v.documents.find((d) => d.kind === kind);
  return (
    <li className="glass glass-bar flex flex-wrap items-center gap-3 rounded-3xl p-4">
      <span className={cn('grid size-11 shrink-0 place-items-center rounded-2xl', doc ? 'bg-[var(--success)]/20 text-[var(--success)]' : 'bg-primary/14 text-link')}>
        {doc ? <Check aria-hidden className="size-5" strokeWidth={2.6} /> : kind === 'PERMIT' ? <FileText aria-hidden className="size-5" /> : <IdCard aria-hidden className="size-5" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[17px] font-semibold">{label}</p>
        <p className="text-[13px] text-muted-foreground">{error ?? (doc ? t('verify.uploaded') : hint)}</p>
      </div>
      {doc && (
        <a href={`/api/v2/documents/${doc.id}`} target="_blank" rel="noreferrer" className="text-[15px] font-semibold text-link underline-offset-4 hover:underline">
          {t('verify.view')}
        </a>
      )}
      {!locked && (
        <>
          <input
            ref={input}
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            capture="environment"
            className="sr-only"
            aria-label={label}
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (!file) return;
              setBusy(true);
              setError(null);
              try {
                onDone(await send(kind, file));
              } catch (err) {
                setError((err as ApiFailure).message);
              } finally {
                setBusy(false);
              }
            }}
          />
          <button type="button" onClick={() => input.current?.click()} disabled={busy} className="glass press inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-[15px] font-semibold shadow-[inset_0_0_0_1px_var(--input)]">
            {busy ? <SnipLoader size={18} /> : <Upload aria-hidden className="size-[18px]" />}
            {doc ? t('verify.replace') : t('verify.upload')}
          </button>
        </>
      )}
    </li>
  );
}

export function VerificationFlow({ initial, location }: { initial: Verification; location: { lat: number; lng: number } | null }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const locked = v.status === 'SUBMITTED' || v.status === 'VERIFIED';
  const S = STATUS[v.status];
  const steps = [v.checklist.idFront, v.checklist.idBack, v.checklist.location];
  const done = steps.filter(Boolean).length;

  return (
    <div className="space-y-8">
      <section className="glass glass-bar flex items-start gap-4 rounded-3xl p-5">
        <span className={cn('grid size-12 shrink-0 place-items-center rounded-2xl', S.tone)}>
          <S.icon aria-hidden className="size-6" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[19px] font-semibold">{t(`verify.status${v.status}` as never)}</p>
          {v.status === 'SUBMITTED' && <p className="text-[15px] text-muted-foreground">{t('verify.submittedBody')}</p>}
          {v.status === 'VERIFIED' && <p className="text-[15px] text-muted-foreground">{t('verify.verifiedBody')}</p>}
          {v.status === 'REJECTED' && v.note && <p className="text-[15px]">{v.note}</p>}
          {!locked && (
            <div className="mt-3">
              <div className="h-1.5 overflow-hidden rounded-full bg-foreground/10" aria-hidden>
                <motion.div className="h-full rounded-full bg-primary" initial={false} animate={{ width: `${(done / steps.length) * 100}%` }} transition={{ type: 'spring', stiffness: 260, damping: 30 }} />
              </div>
              <p className="mt-1.5 text-[13px] text-muted-foreground tabular-nums">{done} / {steps.length}</p>
            </div>
          )}
        </div>
      </section>

      <Section title={t('verify.idSection')}>
        <ul className="space-y-3">
          <DocSlot kind="ID_FRONT" label={t('verify.idFront')} hint={t('verify.idHint')} v={v} onDone={setV} locked={locked} />
          <DocSlot kind="ID_BACK" label={t('verify.idBack')} hint={t('verify.idHint')} v={v} onDone={setV} locked={locked} />
          <DocSlot kind="PERMIT" label={t('verify.permit')} hint={t('verify.permitHint')} v={v} onDone={setV} locked={locked} />
        </ul>
      </Section>

      <Section title={t('verify.location')}>
        <p className="-mt-2 flex items-center gap-2 text-[15px] text-muted-foreground">
          <MapPin aria-hidden className="size-4 shrink-0" />
          {t('verify.locationHint')}
        </p>
        <LocationPicker
          initial={location}
          onSaved={() => {
            setV((x) => ({ ...x, checklist: { ...x.checklist, location: true }, canSubmit: x.checklist.idFront && x.checklist.idBack && x.status !== 'VERIFIED' }));
            router.refresh();
          }}
        />
      </Section>

      {!locked && (
        <div className="space-y-2">
          {submitError && <p role="alert" className="text-[15px] font-semibold text-destructive">{submitError}</p>}
          <FeedbackButton
            disabled={!v.canSubmit}
            doneLabel={t('verify.submitted')}
            className="min-h-14 w-full text-[17px]"
            onAction={async () => {
              setSubmitError(null);
              const res = await fetch('/api/v2/pro/verification/submit', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
              const json = await res.json();
              if (!json.ok) {
                setSubmitError(new ApiFailure(json.error.code).message);
                return false;
              }
              setTimeout(() => setV(json.data.verification), 900);
              return true;
            }}
          >
            {t('verify.submit')}
          </FeedbackButton>
          {!v.canSubmit && <p className="text-center text-[13px] text-muted-foreground">{t('verify.needAll')}</p>}
        </div>
      )}
    </div>
  );
}
