import 'server-only';
import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/v2/session';

/** Admin pages only: everyone else goes home (customers) or to their dashboard (businesses). */
export async function requireAdminPage(path: string) {
  const user = await currentUser();
  if (!user) redirect(`/signin?next=${path}`);
  if (user.role !== 'ADMIN') redirect(user.role === 'PROVIDER' ? '/pro' : '/');
  return user;
}
