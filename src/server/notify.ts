import { t } from '../core/copy';
import { formatDateTime } from '../core/format';
import type { BookingStatus } from '../core/statuses';
import type { Tx } from './db';

/**
 * In-app notifications for a booking's status change, written in the same transaction as the change,
 * so they appear the moment it happens. The outbox row (written by the engine) stays the source for
 * SMS and push once those senders are configured.
 */
export async function notifyBookingChange(tx: Tx, bookingId: string, to: BookingStatus, event: string): Promise<void> {
  const [b] = await tx.query<{ code: string; start_at: Date; timezone: string; service: string; business: string; owner_id: string; customer_id: string; customer: string }>(
    `select b.code, b.start_at, z.timezone, s.name as service, z.name as business, z.owner_id, b.customer_id, split_part(u.name, ' ', 1) as customer
       from styra.bookings b join styra.services s on s.id = b.service_id join styra.businesses z on z.id = b.business_id
       join styra.users u on u.id = b.customer_id where b.id = $1`,
    [bookingId],
  );
  if (!b) return;
  const vars = { customer: b.customer, service: b.service, business: b.business, time: formatDateTime(new Date(b.start_at), new Date(), b.timezone) };
  const toCustomer = `/bookings/${b.code}`;
  const out: { user: string; kind: string; title: string; body: string; link: string }[] = [];
  if (to === 'CONFIRMED') {
    out.push({ user: b.owner_id, kind: 'BOOKING_NEW', title: t('notify.newBookingTitle'), body: t('notify.newBookingBody', vars), link: '/pro' });
    out.push({ user: b.customer_id, kind: 'BOOKING_CONFIRMED', title: t('notify.confirmedTitle'), body: t('notify.confirmedBody', vars), link: toCustomer });
  } else if (to === 'CANCELLED' && event === 'CUSTOMER_CANCELLED') {
    out.push({ user: b.owner_id, kind: 'BOOKING_CANCELLED', title: t('notify.customerCancelledTitle'), body: t('notify.customerCancelledBody', vars), link: '/pro' });
  } else if (to === 'CANCELLED') {
    out.push({ user: b.customer_id, kind: 'BOOKING_CANCELLED', title: t('notify.providerCancelledTitle', vars), body: t('notify.providerCancelledBody', vars), link: toCustomer });
  } else if (to === 'COMPLETED') {
    out.push({ user: b.customer_id, kind: 'CONFIRM_SERVICE', title: t('notify.completedTitle', vars), body: t('notify.completedBody', vars), link: toCustomer });
  } else if (to === 'VERIFIED') {
    out.push({ user: b.owner_id, kind: 'PAYMENT_RELEASED', title: t('notify.verifiedTitle'), body: t('notify.verifiedBody', vars), link: '/pro/earnings' });
  } else if (to === 'DISPUTED') {
    out.push({ user: b.owner_id, kind: 'PROBLEM_REPORTED', title: t('notify.disputedTitle'), body: t('notify.disputedBody', vars), link: '/pro' });
  }
  for (const n of out) {
    await tx.query('insert into styra.notifications (user_id, kind, title, body, link) values ($1, $2, $3, $4, $5)', [n.user, n.kind, n.title, n.body, n.link]);
  }
}
