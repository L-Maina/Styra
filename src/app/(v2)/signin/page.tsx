import { AuthCard } from '@/components/v2/auth-form';

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return <AuthCard mode="signin" next={next && next.startsWith('/') ? next : '/'} />;
}
