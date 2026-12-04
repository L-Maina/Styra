'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { usePathname } from 'next/navigation';
import {
  BadgeCheck,
  BarChart3,
  Building2,
  CalendarDays,
  Compass,
  Home,
  Images,
  LayoutDashboard,
  LayoutGrid,
  MapPin,
  MessageCircle,
  Scissors,
  Settings,
  Star,
  Store,
  UserRound,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { BrandLogo } from '@/components/ui/brand-logo';
import { t } from '@/core/copy';
import { cn } from '@/lib/utils';
import { Glass } from './glass';
import { UnreadBadge, useAttention } from './unread-badge';

type Role = 'CUSTOMER' | 'PROVIDER' | 'ADMIN';
interface ShellUser {
  name: string;
  role: Role;
  unread?: number;
  notifications?: number;
}
interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Matches only this exact path (for section roots like /pro and /admin). */
  exact?: boolean;
}

/**
 * Each account type gets its own navigation. Customers browse and book; businesses run their business;
 * admins run the platform. A business or admin never sees Explore, Near me or customer Bookings.
 */
function navFor(role: Role | null): { home: string; top: NavItem[]; tabs: NavItem[]; more?: NavItem[]; messages: boolean } {
  if (role === 'PROVIDER') {
    const dashboard = { href: '/pro', label: t('nav.dashboard'), icon: LayoutDashboard, exact: true };
    const customers = { href: '/pro/customers', label: t('nav.customers'), icon: Users };
    const team = { href: '/pro/team', label: t('nav.team'), icon: UserRound };
    return {
      home: '/pro',
      top: [
        dashboard,
        customers,
        team,
        { href: '/messages', label: t('nav.messages'), icon: MessageCircle },
        { href: '/pro/services', label: t('pro.servicesTitle'), icon: Scissors },
        { href: '/pro/hours', label: t('nav.hours'), icon: CalendarDays },
        { href: '/pro/photos', label: t('nav.photos'), icon: Images },
        { href: '/pro/reviews', label: t('nav.reviews'), icon: Star },
        { href: '/pro/earnings', label: t('nav.earnings'), icon: Wallet },
        { href: '/pro/profile', label: t('nav.businessProfile'), icon: Store },
        { href: '/pro/verification', label: t('verify.title'), icon: BadgeCheck },
      ],
      // Phones and tablets: four sections in the bar, the rest in More.
      tabs: [dashboard, customers, team, { href: '/messages', label: t('nav.messages'), icon: MessageCircle }],
      more: [
        { href: '/pro/services', label: t('pro.servicesTitle'), icon: Scissors },
        { href: '/pro/hours', label: t('nav.hours'), icon: CalendarDays },
        { href: '/pro/photos', label: t('nav.photos'), icon: Images },
        { href: '/pro/reviews', label: t('nav.reviews'), icon: Star },
        { href: '/pro/earnings', label: t('nav.earnings'), icon: Wallet },
        { href: '/pro/profile', label: t('pro.profileTitle'), icon: Store },
        { href: '/pro/verification', label: t('verify.title'), icon: BadgeCheck },
        { href: '/profile', label: t('nav.profile'), icon: UserRound },
      ],
      messages: true,
    };
  }
  if (role === 'ADMIN') {
    const overview = { href: '/admin', label: t('admin.navOverview'), icon: BarChart3, exact: true };
    const businesses = { href: '/admin/businesses', label: t('admin.navBusinesses'), icon: Building2 };
    const users = { href: '/admin/users', label: t('admin.navUsers'), icon: Users };
    const money = { href: '/admin/money', label: t('admin.navMoney'), icon: Wallet };
    return {
      home: '/admin',
      top: [overview, { href: '/admin/verification', label: t('admin.navVerify'), icon: BadgeCheck }, businesses, users, { href: '/admin/bookings', label: t('admin.navBookings'), icon: CalendarDays }, money, { href: '/admin/settings', label: t('admin.navSettings'), icon: Settings }],
      tabs: [overview, businesses, users, money],
      more: [
        { href: '/admin/verification', label: t('admin.navVerify'), icon: BadgeCheck },
        { href: '/admin/bookings', label: t('admin.navBookings'), icon: CalendarDays },
        { href: '/admin/settings', label: t('admin.navSettings'), icon: Settings },
        { href: '/profile', label: t('nav.profile'), icon: UserRound },
      ],
      messages: false,
    };
  }
  return {
    home: '/',
    // The same five places as the app: Home (search and filters live there, so Explore is the results
    // page rather than a tab), Near me, Bookings, Messages, Profile.
    top: [
      { href: '/near', label: t('nav.near'), icon: MapPin },
      { href: '/bookings', label: t('nav.bookings'), icon: CalendarDays },
      { href: '/messages', label: t('nav.messages'), icon: MessageCircle },
    ],
    tabs: [
      { href: '/', label: t('nav.home'), icon: Home, exact: true },
      { href: '/near', label: t('nav.near'), icon: MapPin },
      { href: '/bookings', label: t('nav.bookings'), icon: CalendarDays },
      { href: '/messages', label: t('nav.messages'), icon: MessageCircle },
    ],
    messages: role === 'CUSTOMER',
  };
}

const isActive = (path: string, item: NavItem) => (item.exact ? path === item.href : path === item.href || path.startsWith(`${item.href}/`));

/** Floating glass top bar (all widths) and a floating glass tab bar on phones: the functional layer. */
export function Shell({ user, children }: { user: ShellUser | null; children: React.ReactNode }) {
  const path = usePathname();
  const counts = useAttention({ messages: user?.unread ?? 0, updates: user?.notifications ?? 0 });
  const nav = navFor(user?.role ?? null);
  // Booking updates are badged where they're handled: Bookings for customers, the dashboard for businesses.
  const attentionHref = user?.role === 'PROVIDER' ? '/pro' : '/bookings';
  const badgeFor = (href: string) => (user && href === attentionHref ? counts.updates : 0);
  const account = user ? { href: '/profile', label: user.name.split(' ')[0] } : { href: '/signin', label: t('actions.signIn') };
  const tabs: NavItem[] = nav.more ? nav.tabs : [...nav.tabs, { href: account.href, label: user ? t('nav.profile') : account.label, icon: UserRound }];
  // The More sheet belongs to the page it was opened on, so navigating closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const moreOpen = openOn === path;
  const setMoreOpen = (open: boolean | ((o: boolean) => boolean)) => setOpenOn((typeof open === 'function' ? open(moreOpen) : open) ? path : null);
  const moreActive = Boolean(nav.more?.some((i) => isActive(path, i)));
  useEffect(() => {
    if (!moreOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMoreOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [moreOpen]);

  return (
    <>
      <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-background focus:px-4 focus:py-2">
        {t('nav.skipToContent')}
      </a>
      <header className="fixed inset-x-0 top-3 z-40 flex justify-center px-3">
        <Glass as="nav" aria-label={t('nav.main')} className="glass-bar flex h-14 w-full max-w-6xl items-center justify-between gap-2 rounded-full pl-5 pr-2">
          <Link href={nav.home} aria-label={t('brand.name')} data-brand-anchor className="flex min-h-11 shrink-0 items-center">
            <BrandLogo variant="full" size={26} />
          </Link>
          <div className="hidden min-w-0 items-center gap-0.5 lg:flex">
            {tabs.filter((tab) => tab.href !== account.href).map((tab) => (
              <TabLink key={tab.href + tab.label} item={tab} active={isActive(path, tab)} badge={tab.href === '/messages' ? counts.messages : badgeFor(tab.href)} wide />
            ))}
            {nav.more && <MoreButton open={moreOpen} active={moreActive} onToggle={() => setMoreOpen((o) => !o)} wide />}
          </div>
          <div className="flex shrink-0 items-center">
            <TabLink item={{ href: account.href, label: account.label, icon: UserRound }} active={isActive(path, { href: account.href, label: '', icon: UserRound })} badge={0} wide />
          </div>
        </Glass>
      </header>
      <main id="content" className="mx-auto w-full max-w-5xl px-4 pb-32 pt-24 lg:pb-16">
        {children}
      </main>
      {/* More: a glass sheet of the remaining sections, rising from the More button. */}
      <AnimatePresence>
        {moreOpen && nav.more && (
          <>
            <motion.div key="dim" aria-hidden className="fixed inset-0 z-30 bg-black/30" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.16 } }} onClick={() => setMoreOpen(false)} />
            <motion.div
              key="more"
              id="more-sheet"
              role="dialog"
              aria-label={t('nav.more')}
              className="fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4 lg:bottom-auto lg:top-[4.75rem] lg:justify-end lg:px-[max(0.75rem,calc((100vw-72rem)/2))]"
              initial={{ opacity: 0, y: 16, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.97, transition: { duration: 0.16 } }}
              transition={{ duration: 0.24, ease: [0.32, 0.72, 0, 1] }}
              style={{ transformOrigin: 'bottom right' }}
            >
              <Glass className="glass-bar grid w-full max-w-md grid-cols-3 gap-2 rounded-[28px] p-3">
                {nav.more.map((item) => {
                  const active = isActive(path, item);
                  return (
                    <Link key={item.href} href={item.href} aria-current={active ? 'page' : undefined} className={cn('press flex flex-col items-center justify-center gap-1.5 rounded-2xl py-3 text-[13px] font-semibold', active ? 'bg-primary text-primary-foreground' : 'hover:bg-foreground/[0.06]')}>
                      <item.icon aria-hidden className="size-6" strokeWidth={active ? 2.4 : 1.8} />
                      {item.label}
                    </Link>
                  );
                })}
              </Glass>
            </motion.div>
          </>
        )}
      </AnimatePresence>
      <div className="fixed inset-x-0 bottom-3 z-40 flex justify-center px-4 lg:hidden" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <Glass as="nav" aria-label={t('nav.tabs')} className="glass-bar grid h-16 w-full max-w-md rounded-full px-2" style={{ gridTemplateColumns: `repeat(${tabs.length + (nav.more ? 1 : 0)}, minmax(0, 1fr))` }}>
          {tabs.map((tab) => (
            <TabLink key={tab.href + tab.label} item={tab} active={isActive(path, tab)} badge={tab.href === '/messages' ? counts.messages : badgeFor(tab.href)} />
          ))}
          {nav.more && <MoreButton open={moreOpen} active={moreActive} onToggle={() => setMoreOpen((o) => !o)} />}
        </Glass>
      </div>
    </>
  );
}

/**
 * One place in the navigation. Tab bar (phones and tablets): icon above its name. Top bar (desktop):
 * a small icon beside the name, the current page in a soft pill; quieter than stacked icons at that size.
 */
function TabLink({ item, active, badge, wide = false }: { item: NavItem; active: boolean; badge: number; wide?: boolean }) {
  if (wide) {
    return (
      <Link
        href={item.href}
        aria-current={active ? 'page' : undefined}
        className={cn('press relative flex h-10 items-center gap-2 whitespace-nowrap rounded-full px-3.5 text-[15px] font-semibold transition-colors', active ? 'bg-foreground/10' : 'text-foreground/80 hover:bg-foreground/[0.06] hover:text-foreground')}
      >
        <item.icon aria-hidden className={cn('size-[18px]', active && 'text-primary')} strokeWidth={active ? 2.3 : 1.9} />
        {item.label}
        <UnreadBadge count={badge} className="-right-0.5 -top-0.5" />
      </Link>
    );
  }
  return (
    <Link href={item.href} aria-current={active ? 'page' : undefined} className="press relative flex flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-semibold">
      <UnreadBadge count={badge} className="right-2 top-1" />
      <item.icon aria-hidden className={cn('size-6', active ? 'text-primary' : 'text-foreground')} strokeWidth={active ? 2.4 : 1.8} />
      <span className="max-w-full truncate px-0.5">{item.label}</span>
    </Link>
  );
}

function MoreButton({ open, active, onToggle, wide = false }: { open: boolean; active: boolean; onToggle: () => void; wide?: boolean }) {
  const on = open || active;
  const icon = (
    <motion.span animate={{ rotate: open ? 90 : 0 }} transition={{ duration: 0.2 }} className="grid place-items-center">
      <LayoutGrid aria-hidden className={cn(wide ? 'size-[18px]' : 'size-6', on ? 'text-primary' : 'text-foreground')} strokeWidth={on ? 2.4 : 1.8} />
    </motion.span>
  );
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-controls="more-sheet"
      onClick={onToggle}
      className={cn(
        'press flex items-center rounded-full font-semibold',
        wide
          ? cn('h-10 gap-2 px-3.5 text-[15px] transition-colors', on ? 'bg-foreground/10' : 'text-foreground/80 hover:bg-foreground/[0.06] hover:text-foreground')
          : 'flex-col justify-center gap-0.5 text-[11px]',
      )}
    >
      {icon}
      <span>{t('nav.more')}</span>
    </button>
  );
}
