'use client';
import { useEffect, useState } from 'react';
import { LegalLink } from './legal-sheet';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { Cookie } from 'lucide-react';
import { t } from '@/core/copy';
import { COOKIE_CONSENT_NAME, LEGAL_VERSION, parseCookieChoice, type CookieChoice } from '@/core/legal';
import { duration, ease } from '@/lib/motion';
import { Switch } from './switch';
import { toast } from 'sonner';

const OPEN_EVENT = 'styra:cookie-settings';
/** On-device storage that counts as "Preferences" (see the Cookie policy). */
const PREFERENCE_KEYS = ['theme', 'styra.v2.seen'];

function readChoice(): CookieChoice | null {
  const raw = document.cookie.split('; ').find((c) => c.startsWith(`${COOKIE_CONSENT_NAME}=`));
  return parseCookieChoice(raw?.slice(COOKIE_CONSENT_NAME.length + 1));
}

function saveChoice(c: { preferences: boolean; analytics: boolean }) {
  const value: CookieChoice = { v: LEGAL_VERSION, ...c };
  const secure = location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${COOKIE_CONSENT_NAME}=${encodeURIComponent(JSON.stringify(value))}; Path=/; Max-Age=${365 * 86400}; SameSite=Lax${secure}`;
  if (!c.preferences) clearPreferences();
  return value;
}

function clearPreferences() {
  try {
    for (const k of PREFERENCE_KEYS) localStorage.removeItem(k);
  } catch {}
}

/**
 * The cookie notice: shown until someone chooses, then never again until the policy changes. Essential
 * cookies are always on; Preferences and Analytics wait for a yes. "Essential only" is as easy to tap
 * as "Accept all". Without Preferences, appearance and the opening-animation flag are cleared when the
 * tab closes, so they last for the visit only.
 */
export function CookieConsent() {
  const [choice, setChoice] = useState<CookieChoice | null | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState(false);
  // Optional categories start off: a pre-ticked box isn't a choice.
  const [prefs, setPrefs] = useState(false);
  const [analytics, setAnalytics] = useState(false);

  // Read the cookie once on the client (it isn't there during server rendering).
  useEffect(() => {
    const c = readChoice();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setChoice(c);
    if (!c) setOpen(true);
    const show = () => {
      const now = readChoice();
      setPrefs(now?.preferences ?? false);
      setAnalytics(now?.analytics ?? false);
      setDetail(true);
      setOpen(true);
    };
    window.addEventListener(OPEN_EVENT, show);
    return () => window.removeEventListener(OPEN_EVENT, show);
  }, []);

  // Preferences off: keep them for this visit only.
  useEffect(() => {
    if (!choice || choice.preferences) return;
    window.addEventListener('pagehide', clearPreferences);
    return () => window.removeEventListener('pagehide', clearPreferences);
  }, [choice]);

  function decide(c: { preferences: boolean; analytics: boolean }, announce = false) {
    setChoice(saveChoice(c));
    setOpen(false);
    setDetail(false);
    if (announce) toast(t('cookies.saved'));
  }

  const btn = 'press min-h-11 rounded-full px-5 text-[15px] font-semibold';
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="false"
          aria-labelledby="cookie-title"
          className="fixed inset-x-3 bottom-[calc(6.25rem+env(safe-area-inset-bottom))] z-[60] mx-auto max-w-lg lg:bottom-6"
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, transition: { duration: duration.fast } }}
          transition={{ duration: duration.slow, ease: ease.spring }}
        >
          <div className="glass popover-glass rounded-[28px] p-5">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-primary/14 text-link">
                <Cookie aria-hidden className="size-5" />
              </span>
              <div className="min-w-0">
                <h2 id="cookie-title" className="font-sans text-[17px] font-semibold normal-case">{t('cookies.title')}</h2>
                <p className="mt-1 text-[15px] leading-snug text-muted-foreground">
                  {t('cookies.body')}{' '}
                  <LegalLink doc="cookies" className="font-semibold text-link underline-offset-4 hover:underline">{t('cookies.policy')}</LegalLink>
                </p>
              </div>
            </div>
            <AnimatePresence initial={false}>
              {detail && (
                <motion.ul
                  className="mt-4 divide-y divide-[var(--hairline)] overflow-hidden rounded-2xl border border-[var(--border)] bg-card"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: duration.base, ease: ease.standard }}
                >
                  {[
                    { k: 'essential', title: t('cookies.essential'), lead: t('cookies.essentialLead'), on: true, set: undefined },
                    { k: 'preferences', title: t('cookies.preferences'), lead: t('cookies.preferencesLead'), on: prefs, set: setPrefs },
                    { k: 'analytics', title: t('cookies.analytics'), lead: t('cookies.analyticsLead'), on: analytics, set: setAnalytics },
                  ].map((row) => (
                    <li key={row.k} className="flex items-center gap-3 p-4">
                      <div className="min-w-0 flex-1">
                        <p className="text-[15px] font-semibold">{row.title}</p>
                        <p className="text-[13px] text-muted-foreground">{row.lead}</p>
                      </div>
                      {row.set ? <Switch checked={row.on} onChange={row.set} label={row.title} /> : <span className="text-[13px] font-semibold text-muted-foreground">{t('cookies.alwaysOn')}</span>}
                    </li>
                  ))}
                </motion.ul>
              )}
            </AnimatePresence>
            <div className="mt-4 flex flex-wrap justify-end gap-2">
              {detail ? (
                <button type="button" onClick={() => decide({ preferences: prefs, analytics }, true)} className={`${btn} w-full bg-primary text-primary-foreground sm:w-auto`}>
                  {t('cookies.save')}
                </button>
              ) : (
                <>
                  <button type="button" onClick={() => setDetail(true)} className={`${btn} text-link`}>{t('cookies.manage')}</button>
                  <button type="button" onClick={() => decide({ preferences: false, analytics: false })} className={`${btn} shadow-[inset_0_0_0_1px_var(--input)]`}>{t('cookies.essentialOnly')}</button>
                  <button type="button" onClick={() => decide({ preferences: true, analytics: true })} className={`${btn} bg-primary text-primary-foreground`}>{t('cookies.acceptAll')}</button>
                </>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Opens the cookie choices again (Cookie policy page, Settings, footer). */
export function CookieSettingsButton({ className }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}
      className={className ?? 'glass press inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-[15px] font-semibold shadow-[inset_0_0_0_1px_var(--input)]'}
    >
      <Cookie aria-hidden className="size-4" />
      {t('cookies.settings')}
    </button>
  );
}
