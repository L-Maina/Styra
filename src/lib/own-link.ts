// A business's own Styra link is its page with ?via=own. Customers who arrive that way were brought by the
// business. The browser only reports the arrival; the server applies the first-booking rule: a customer's
// first paid booking with a business decides, for good, whether they are the business's own client (lower
// fee) or one Styra found (blueprint decision log, 2026-12-04). The arrival is remembered in this browser
// for 30 days so a first booking made after signing in, or a few days later, still counts.

export const OWN_LINK_PARAM = 'via';
export const OWN_LINK_VALUE = 'own';
export const OWN_LINK_DAYS = 30;

const key = (slug: string) => `styra_via_${slug}`;

/** The link a business shares: its page plus ?via=own. */
export function ownLinkUrl(origin: string, slug: string): string {
  return `${origin.replace(/\/$/, '')}/b/${slug}?${OWN_LINK_PARAM}=${OWN_LINK_VALUE}`;
}

/** Call on the business page: remembers an own-link arrival. */
export function rememberOwnLink(slug: string, search: string, store: Pick<Storage, 'setItem'> | null, now = Date.now()) {
  if (new URLSearchParams(search).get(OWN_LINK_PARAM) !== OWN_LINK_VALUE) return;
  try {
    store?.setItem(key(slug), String(now));
  } catch {
    /* storage blocked: the booking just counts as a Styra one */
  }
}

/** Whether a booking made now came through the business's own link. */
export function cameViaOwnLink(slug: string, search: string, store: Pick<Storage, 'getItem'> | null, now = Date.now()): boolean {
  if (new URLSearchParams(search).get(OWN_LINK_PARAM) === OWN_LINK_VALUE) return true;
  try {
    const at = Number(store?.getItem(key(slug)));
    return at > 0 && now - at <= OWN_LINK_DAYS * 86_400_000;
  } catch {
    return false;
  }
}
