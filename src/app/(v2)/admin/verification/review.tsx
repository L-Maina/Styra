'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ExternalLink, FileText, MapPin } from 'lucide-react';
import { toast } from 'sonner';
import { t } from '@/core/copy';
import { api, ApiFailure } from '@/lib/v2/api';
import { FeedbackButton } from '@/components/v2/feedback-button';

interface Item {
  id: string; slug: string; name: string; category: string; city: string; address: string | null;
  location: { lat: number; lng: number } | null;
  owner: { name: string; email: string | null; phone: string | null };
  documents: { id: string; kind: 'ID_FRONT' | 'ID_BACK' | 'PERMIT'; contentType: string }[];
}
const KINDS = [
  ['ID_FRONT', 'verify.idFront'],
  ['ID_BACK', 'verify.idBack'],
  ['PERMIT', 'verify.permit'],
] as const;

/** Each business waiting: owner, documents side by side, the pin on a map, then approve or send back. */
export function VerificationReview({ items }: { items: Item[] }) {
  const router = useRouter();
  const [notes, setNotes] = useState<Record<string, string>>({});
  async function decide(id: string, decision: 'APPROVE' | 'REJECT') {
    try {
      await api(`/admin/businesses/${id}/verify`, { body: { decision, note: notes[id] || undefined } });
      setTimeout(() => router.refresh(), 700);
      return true;
    } catch (e) {
      toast.error((e as ApiFailure).message);
      return false;
    }
  }
  return (
    <ul className="space-y-4">
      {items.map((b) => (
        <li key={b.id} className="glass glass-bar space-y-4 rounded-3xl p-5">
          <div>
            <p className="text-[19px] font-semibold">{b.name}</p>
            <p className="text-[13px] text-muted-foreground">
              {t(`browse.category.${b.category}` as never)} · {b.address ?? b.city}
            </p>
            <p className="mt-1 text-[15px]">
              <span className="font-semibold">{t('verify.ownerLabel')}:</span> {b.owner.name} · {[b.owner.email, b.owner.phone].filter(Boolean).join(' · ')}
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {KINDS.map(([kind, label]) => {
              const doc = b.documents.find((d) => d.kind === kind);
              return (
                <div key={kind} className="space-y-1.5">
                  <p className="text-[13px] font-semibold">{t(label)}</p>
                  {doc ? (
                    doc.contentType.startsWith('image/') ? (
                      <a href={`/api/v2/documents/${doc.id}`} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-2xl shadow-[0_0_0_1px_var(--hairline)]">
                        {/* eslint-disable-next-line @next/next/no-img-element -- private, authenticated document; not for the image optimiser */}
                        <img src={`/api/v2/documents/${doc.id}`} alt={t(label)} className="aspect-[4/3] w-full bg-[var(--surface-2)] object-cover" />
                      </a>
                    ) : (
                      <a href={`/api/v2/documents/${doc.id}`} target="_blank" rel="noreferrer" className="glass flex aspect-[4/3] items-center justify-center gap-2 rounded-2xl text-[15px] font-semibold">
                        <FileText aria-hidden className="size-5" /> {t('verify.pdf')} <ExternalLink aria-hidden className="size-4" />
                      </a>
                    )
                  ) : (
                    <p className="grid aspect-[4/3] place-items-center rounded-2xl bg-foreground/[0.04] text-[13px] text-muted-foreground">{t('verify.docMissing')}</p>
                  )}
                </div>
              );
            })}
          </div>
          {b.location && (
            <a href={`https://www.openstreetmap.org/?mlat=${b.location.lat}&mlon=${b.location.lng}#map=17/${b.location.lat}/${b.location.lng}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-[15px] font-semibold text-link underline-offset-4 hover:underline">
              <MapPin aria-hidden className="size-4" />
              {b.location.lat.toFixed(5)}, {b.location.lng.toFixed(5)}
            </a>
          )}
          <label className="block text-[15px] font-semibold">
            {t('verify.rejectReason')}
            <input value={notes[b.id] ?? ''} onChange={(e) => setNotes((n) => ({ ...n, [b.id]: e.target.value }))} placeholder={t('verify.rejectPlaceholder')} maxLength={500} className="field font-normal" />
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <FeedbackButton className="min-h-12 flex-1" onAction={() => decide(b.id, 'APPROVE')}>{t('verify.approve')}</FeedbackButton>
            <FeedbackButton tone="danger" disabled={!notes[b.id]?.trim()} className="min-h-12 flex-1" onAction={() => decide(b.id, 'REJECT')}>{t('verify.reject')}</FeedbackButton>
          </div>
        </li>
      ))}
    </ul>
  );
}
