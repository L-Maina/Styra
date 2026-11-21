import { getDb } from '@/server/db-pool';
import { checkResetToken } from '@/server/services/account';
import { ResetCard } from './reset-card';

export const dynamic = 'force-dynamic';

export default async function ResetPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const state = token.length >= 20 ? await checkResetToken(getDb(), token) : 'INVALID';
  return <ResetCard token={token} state={state} />;
}
