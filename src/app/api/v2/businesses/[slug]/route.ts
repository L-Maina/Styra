import { getDb } from '@/server/db-pool';
import { ok, route } from '@/server/http';
import { availableMethods } from '@/server/payments/provider';
import { getBusinessPage } from '@/server/services/discovery';

type Ctx = { params: Promise<{ slug: string }> };

/** The business page, plus the payment methods switched on right now (so apps can offer only those). */
export const GET = route<Ctx>(async (_req, { params }) => {
  const { slug } = await params;
  return ok({ business: await getBusinessPage(getDb(), slug), paymentMethods: availableMethods() });
});
