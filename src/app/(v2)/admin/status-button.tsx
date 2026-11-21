'use client';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { t } from '@/core/copy';
import { api, ApiFailure } from '@/lib/v2/api';
import { FeedbackButton } from '@/components/v2/feedback-button';

/** Suspend or restore a business or user account (admin). */
export function StatusButton({ kind, id, status }: { kind: 'businesses' | 'users'; id: string; status: string }) {
  const router = useRouter();
  const next = status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';
  return (
    <FeedbackButton
      tone={next === 'SUSPENDED' ? 'danger' : 'secondary'}
      className="shrink-0 whitespace-nowrap"
      onAction={async () => {
        try {
          await api(`/admin/${kind}/${id}`, { method: 'PATCH', body: { status: next } });
          setTimeout(() => router.refresh(), 600);
          return true;
        } catch (e) {
          toast.error((e as ApiFailure).message);
          return false;
        }
      }}
    >
      {next === 'SUSPENDED' ? t('admin.suspend') : t('admin.restore')}
    </FeedbackButton>
  );
}
