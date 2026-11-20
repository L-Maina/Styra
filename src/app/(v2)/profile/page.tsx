import Link from 'next/link';
import { redirect } from 'next/navigation';
import { CalendarDays, ChevronRight, MessageCircle, Settings, Store } from 'lucide-react';
import { t } from '@/core/copy';
import { CoverAvatar } from '@/components/v2/cover';
import { currentUser } from '@/lib/v2/session';
import { SignOutButton } from './sign-out';

export const dynamic = 'force-dynamic';

const rows = [
  { href: '/bookings', icon: CalendarDays, label: () => t('nav.bookings') },
  { href: '/messages', icon: MessageCircle, label: () => t('nav.messages') },
  { href: '/settings', icon: Settings, label: () => t('actions.settings') },
  { href: '/pro', icon: Store, label: () => t('welcome.forBusinesses') },
];

/** Account hub: who you are, then the places you go most, then sign out. */
export default async function Profile() {
  const user = await currentUser();
  if (!user) redirect('/signin?next=/profile');
  return (
    <div className="mx-auto max-w-xl space-y-6 pt-2">
      <header className="flex items-center gap-4">
        <CoverAvatar name={user.name} category="HAIR" className="size-16" />
        <div className="min-w-0">
          <h1 className="truncate font-sans text-[28px] font-bold normal-case tracking-[-0.02em]">{user.name}</h1>
          <p className="truncate text-[15px] text-muted-foreground">{user.email}</p>
        </div>
      </header>
      <nav aria-label={t('settings.profileLink')} className="overflow-hidden rounded-[28px] bg-[var(--surface-1)] shadow-[0_0_0_1px_var(--hairline)]">
        <ul className="divide-y divide-[var(--hairline)]">
          {rows.map((r) => (
            <li key={r.href}>
              <Link href={r.href} className="press flex min-h-14 items-center gap-3 px-5 text-[17px] font-semibold hover:bg-foreground/[0.04]">
                <r.icon aria-hidden className="size-5 text-link" />
                <span className="flex-1">{r.label()}</span>
                <ChevronRight aria-hidden className="size-5 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <SignOutButton />
    </div>
  );
}
