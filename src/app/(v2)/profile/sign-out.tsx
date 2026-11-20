'use client';
import { LogOut } from 'lucide-react';
import { t } from '@/core/copy';
import { FeedbackButton } from '@/components/v2/feedback-button';
import { api } from '@/lib/v2/api';

export function SignOutButton() {
  return (
    <FeedbackButton
      tone="secondary"
      className="min-h-12 w-full"
      onAction={async () => {
        await api('/auth/logout', { body: {} }).catch(() => {});
        window.location.assign('/');
        return true;
      }}
    >
      <LogOut aria-hidden className="size-[18px]" />
      {t('actions.signOut')}
    </FeedbackButton>
  );
}
