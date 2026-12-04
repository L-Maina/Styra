/**
 * Route transition: each screen fades and rises in (`.page-enter` in globals.css). Pure CSS, so the
 * server-rendered page shows on first paint instead of waiting for JavaScript. A template remounts on
 * every navigation, so the animation replays per screen. Reduced motion turns it into a plain cut.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
