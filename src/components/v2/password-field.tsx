'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion, useAnimationControls } from 'framer-motion';
import { Eye, EyeOff, KeyRound } from 'lucide-react';
import { t } from '@/core/copy';
import { passwordIssues, passwordStrength, suggestPassword } from '@/core/password';
import { duration, ease } from '@/lib/motion';
import { cn } from '@/lib/utils';

const METER = ['transparent', 'var(--destructive)', 'var(--warning)', 'var(--info)', 'var(--success)'];

/**
 * The password field from the user's brief:
 * - the outline is the strength meter (new passwords only), no red rule list and no confirm field;
 * - characters are monospaced, so on reveal each dot morphs into its letter in place;
 * - a small face looks away while the password shows;
 * - privacy glass frosts the field if you leave the window while it is revealed;
 * - "Suggest a strong password" fills in three words and a number.
 */
export function PasswordField({
  mode,
  who,
  shake = 0,
  invalid,
  onChange,
}: {
  mode: 'new' | 'current';
  who?: { email?: string; name?: string };
  /** Change this number to shake the field (wrong password). */
  shake?: number;
  invalid?: boolean;
  onChange?: (value: string, ok: boolean) => void;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState('');
  const [shown, setShown] = useState(false);
  const [away, setAway] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const shaker = useAnimationControls();
  const [caret, setCaret] = useState(0);
  // Where the peeker looks: -1 (start of the field) to 1 (the far end), following the caret.
  const look = Math.max(-1, Math.min(1, (caret / 22) * 2 - 1));
  useEffect(() => {
    if (shake) void shaker.start({ x: [0, -10, 9, -6, 4, -2, 0], transition: { duration: 0.42, ease: ease.standard } });
  }, [shake, shaker]);
  const strength = mode === 'new' ? passwordStrength(value, who) : 0;
  const issues = mode === 'new' && value ? passwordIssues(value, who) : [];

  // Privacy glass: frost the revealed password when the window loses focus.
  useEffect(() => {
    if (!shown) return;
    const blur = () => setAway(true);
    const focus = () => setAway(false);
    const vis = () => setAway(document.visibilityState === 'hidden');
    window.addEventListener('blur', blur);
    window.addEventListener('focus', focus);
    document.addEventListener('visibilitychange', vis);
    return () => {
      window.removeEventListener('blur', blur);
      window.removeEventListener('focus', focus);
      document.removeEventListener('visibilitychange', vis);
    };
  }, [shown]);

  function update(next: string) {
    setValue(next);
    setNote(null);
    onChange?.(next, mode === 'current' ? next.length > 0 : passwordIssues(next, who).length === 0);
  }

  // Keep the drawn characters under the caret when the text is wider than the field.
  function syncScroll() {
    if (track.current && input.current) {
      track.current.style.transform = `translateX(${-input.current.scrollLeft}px)`;
      setCaret(input.current.selectionStart ?? input.current.value.length);
    }
  }

  function suggest() {
    const p = suggestPassword();
    update(p);
    setShown(true);
    setNote(t('auth.suggested'));
    requestAnimationFrame(() => {
      input.current?.focus();
      input.current?.setSelectionRange(p.length, p.length);
      syncScroll();
    });
  }

  const hintId = `${id}-hint`;
  const hint = note ?? (issues.length ? t(`auth.issue.${issues[0]}` as never) : value && mode === 'new' ? t(`auth.strength.${strength}` as never) : mode === 'new' ? t('auth.passwordHint') : '');

  return (
    <div>
      <div className="flex items-end justify-between">
        <label htmlFor={id} className="block text-[15px] font-semibold">
          {t('auth.password')}
        </label>
        <Peeker look={look} away={shown} />
      </div>
      <motion.div
        animate={shaker}
        className={cn('field-shell relative z-10 mt-1.5 h-14 overflow-hidden rounded-2xl bg-[var(--surface-2)]', invalid && 'ring-2 ring-destructive')}
      >
        {/* The outline is the meter: a stroke that grows around the field as the password gets stronger. */}
        {mode === 'new' && (
          <svg aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible">
            <rect
              x="1"
              y="1"
              rx="15"
              pathLength={100}
              className="pw-meter"
              style={{ width: 'calc(100% - 2px)', height: 'calc(100% - 2px)', stroke: METER[strength], strokeDasharray: `${strength * 25} 100` }}
            />
          </svg>
        )}
        <div aria-hidden className="pointer-events-none absolute inset-y-0 left-4 right-14 flex items-center overflow-hidden">
          <div ref={track} className="pw-track flex whitespace-pre">
            {Array.from(value).map((ch, i) => (
              <span key={i} className={cn('pw-char', shown && 'is-shown')} style={{ '--i': Math.min(i, 24) } as React.CSSProperties}>
                <span className="pw-dot" />
                <span className="pw-letter">{ch}</span>
              </span>
            ))}
          </div>
        </div>
        <input
          ref={input}
          id={id}
          name="password"
          type={shown ? 'text' : 'password'}
          value={value}
          onChange={(e) => {
            update(e.target.value);
            requestAnimationFrame(syncScroll);
          }}
          onScroll={syncScroll}
          onKeyUp={syncScroll}
          onSelect={syncScroll}
          autoComplete={mode === 'new' ? 'new-password' : 'current-password'}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          required
          maxLength={200}
          placeholder={mode === 'new' ? t('auth.passwordPlaceholder') : t('auth.passwordSignInPlaceholder')}
          aria-invalid={invalid || (mode === 'new' && issues.length > 0) || undefined}
          aria-describedby={hint ? hintId : undefined}
          className="pw-input absolute inset-0 size-full rounded-2xl bg-transparent pl-4 pr-14 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        {/* Privacy glass (functional layer over the field, never over money). */}
        <AnimatePresence>
          {shown && away && (
            <motion.div
              key="privacy"
              aria-hidden
              className="glass pointer-events-none absolute inset-0 rounded-2xl"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: duration.fast * 0.8 } }}
              transition={{ duration: duration.fast }}
            />
          )}
        </AnimatePresence>
        <button
          type="button"
          onClick={() => {
            setShown((s) => !s);
            input.current?.focus();
          }}
          aria-label={shown ? t('auth.hidePassword') : t('auth.showPassword')}
          aria-pressed={shown}
          aria-controls={id}
          className="press absolute right-1.5 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-xl hover:bg-foreground/[0.06]"
        >
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span key={shown ? 'off' : 'on'} className="grid place-items-center" initial={{ opacity: 0, scale: 0.6, filter: 'blur(3px)' }} animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }} exit={{ opacity: 0, scale: 0.6, filter: 'blur(3px)', transition: { duration: duration.fast * 0.8 } }} transition={{ duration: duration.fast, ease: ease.standard }}>
              {shown ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
            </motion.span>
          </AnimatePresence>
        </button>
      </motion.div>
      {/* The hint gets the full width (two lines at most); Suggest sits on its own line as a pill. */}
      <div className="mt-1.5 min-h-5 space-y-2.5">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.p
            key={hint}
            id={hintId}
            aria-live="polite"
            className="line-clamp-2 text-[13px] leading-snug text-muted-foreground"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4, transition: { duration: duration.fast * 0.8 } }}
            transition={{ duration: duration.fast, ease: ease.standard }}
          >
            {hint}
          </motion.p>
        </AnimatePresence>
        {mode === 'new' && (
          <button
            type="button"
            onClick={suggest}
            className="press inline-flex min-h-10 items-center gap-2 rounded-full border border-primary/35 bg-primary/12 px-4 text-[14px] font-semibold text-link"
          >
            <KeyRound aria-hidden className="size-4" strokeWidth={2.2} />
            {t('auth.suggest')}
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * A small character peeking over the top edge of the field. While the password is hidden its eyes follow
 * the caret as you type; when you reveal it, it turns away and covers its eyes. Decorative only.
 */
function Peeker({ look, away }: { look: number; away: boolean }) {
  const spring = { type: 'spring' as const, stiffness: 380, damping: 26 };
  return (
    <div aria-hidden className="relative z-0 -mb-[10px] mr-12 h-11 w-14 overflow-hidden">
      <motion.svg viewBox="0 0 48 48" className="absolute inset-x-0 top-0 h-14 w-14" animate={{ rotate: away ? -12 : look * 4, y: away ? 3 : 0 }} transition={spring} style={{ originX: '50%', originY: '100%' }}>
        {/* head */}
        <circle cx="24" cy="26" r="17" className="fill-[var(--surface-2)] stroke-[var(--input)]" strokeWidth="1.5" />
        {/* hair */}
        <path d="M8.5 22c1-8 7.5-13 15.5-13s14.5 5 15.5 13c-3-3.5-7-5-11-4.6-3.6.4-6 2.2-9 2.2-4 0-7.5-1.2-11 2.4z" className="fill-foreground/85" />
        {/* eyes: whites and pupils that follow the caret */}
        <g className="pw-blink" style={{ transformOrigin: '24px 28px' }}>
          <ellipse cx="17.5" cy="28" rx="4" ry="4.4" className="fill-white" />
          <ellipse cx="30.5" cy="28" rx="4" ry="4.4" className="fill-white" />
          <motion.g animate={{ x: away ? -3 : look * 2.2, y: away ? -2 : 1.6 }} transition={spring}>
            <circle cx="17.5" cy="28" r="2.1" className="fill-[#121318]" />
            <circle cx="30.5" cy="28" r="2.1" className="fill-[#121318]" />
          </motion.g>
        </g>
        {/* hands come up over the eyes when the password shows */}
        <motion.g initial={false} animate={{ y: away ? 0 : 24 }} transition={spring}>
          <rect x="9" y="22" width="13" height="12" rx="6" className="fill-[var(--glow)]" />
          <rect x="26" y="22" width="13" height="12" rx="6" className="fill-[var(--glow)]" />
        </motion.g>
      </motion.svg>
    </div>
  );
}
