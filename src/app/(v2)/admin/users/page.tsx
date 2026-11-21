import { Search } from 'lucide-react';
import { t } from '@/core/copy';
import { formatDate } from '@/core/format';
import { StatusPill } from '@/components/v2/ui';
import { getDb } from '@/server/db-pool';
import { listUsers } from '@/server/services/admin';
import { requireAdminPage } from '../admin-guard';
import { StatusButton } from '../status-button';

export const dynamic = 'force-dynamic';

export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const me = await requireAdminPage('/admin/users');
  const { q } = await searchParams;
  const users = await listUsers(getDb(), q);
  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-sans text-[32px] font-bold normal-case tracking-[-0.02em]">{t('admin.usersTitle')}</h1>
        <p className="mt-1 text-[15px] text-muted-foreground">{t('admin.usersLead')}</p>
      </header>
      <form role="search" className="glass glass-bar flex h-14 items-center gap-3 rounded-full pl-5 pr-2">
        <Search aria-hidden className="size-5 shrink-0" />
        <input name="q" defaultValue={q} type="search" aria-label={t('admin.search')} placeholder={t('admin.search')} className="h-full min-w-0 flex-1 bg-transparent text-[17px] outline-none placeholder:text-foreground/60" />
      </form>
      <ul className="glass glass-bar divide-y divide-[var(--hairline)] overflow-hidden rounded-3xl">
        {users.map((u) => (
          <li key={u.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 text-[17px] font-semibold">
                {u.name}
                <StatusPill tone={u.role === 'PROVIDER' ? 'attention' : u.role === 'ADMIN' ? 'warning' : 'neutral'}>{t(`admin.role.${u.role}` as never)}</StatusPill>
                {u.status === 'SUSPENDED' && <StatusPill tone="warning">{t('admin.userStatus.SUSPENDED')}</StatusPill>}
              </p>
              <p className="truncate text-[13px] text-muted-foreground">
                {[u.email, u.phone].filter(Boolean).join(' · ')} · {t('admin.bookingsCount', { count: u.bookings })} · {formatDate(new Date(u.createdAt))}
              </p>
            </div>
            {u.role !== 'ADMIN' && u.id !== me.id && <StatusButton kind="users" id={u.id} status={u.status} />}
          </li>
        ))}
      </ul>
    </div>
  );
}
