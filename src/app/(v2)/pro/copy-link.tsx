'use client';
import { useSyncExternalStore } from 'react';
import { toast } from 'sonner';
import { t } from '@/core/copy';
import { Button } from '@/components/v2/ui';

const noop = () => () => {};

/** Copies this site's address plus `path`. With `showUrl`, the full link is shown above the button. */
export function CopyLink({ path, showUrl = false }: { path: string; showUrl?: boolean }) {
  const origin = useSyncExternalStore(noop, () => location.origin, () => '');
  return (
    <>
      {showUrl && (
        <p className="mb-3 truncate rounded-2xl border border-input px-3 py-2 text-[15px] font-medium tabular-nums">{`${origin}${path}`}</p>
      )}
      <Button
        tone="secondary"
        onClick={async () => {
          await navigator.clipboard?.writeText(`${location.origin}${path}`);
          toast(t('toast.linkCopied'));
        }}
      >
        {t('actions.copyLink')}
      </Button>
    </>
  );
}
