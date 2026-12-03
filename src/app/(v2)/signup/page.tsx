import { safeNext } from '@/core/redirect';
import { AuthCard } from '@/components/v2/auth-form';

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return <AuthCard mode="signup" next={safeNext(next)} />;
}
