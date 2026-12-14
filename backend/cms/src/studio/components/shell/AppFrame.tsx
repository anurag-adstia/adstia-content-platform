'use client';

import { StudioLink as Link } from '@/studio/components/StudioLink';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type MouseEvent, type ReactNode } from 'react';

import { logout } from '@/studio/actions';

import { AiGradientDefs, Avatar, Icon, type IconName } from './icons';
import { LeaveGuardProvider, useLeaveGuardStore } from './leaveGuard';
import { ThemeSwitch } from './ThemeSwitch';

export interface NavItem {
  href: string;
  label: string;
  icon: IconName;
  /** Active for this path and everything under it (default: this path only). */
  prefix?: boolean;
}

const COLLAPSED_KEY = 'studio:sidebar-collapsed';

type FrameProps = {
  back?: { href: string; label: string };
  nav: NavItem[];
  user: { initials: string; label: string };
  /**
   * The editor (studio-editor-in-content.md §3.2): the sidebar stays as icons, and expanding it
   * opens it over the screen instead of pushing it. The screen may guard leaving (useLeaveGuard).
   */
  compact?: boolean;
  children: ReactNode;
};

/**
 * The frame of every admin screen (studio-admin.md §2): a dark sidebar with the screen's
 * navigation and the account at the bottom, and the screen beside it. The sidebar folds to icons;
 * the choice is kept in the browser.
 */
export function AppFrame(props: FrameProps) {
  return (
    <LeaveGuardProvider>
      <AiGradientDefs />
      <Frame {...props} />
    </LeaveGuardProvider>
  );
}

function Frame({ back, nav, user, compact = false, children }: FrameProps) {
  const pathname = usePathname();
  const guards = useLeaveGuardStore();
  const [collapsed, setCollapsed] = useState(compact);
  useEffect(() => {
    if (compact) return;
    // Read after mount: the server cannot know it, and the first render must match.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one read of a browser setting
    setCollapsed(window.localStorage.getItem(COLLAPSED_KEY) === '1');
  }, [compact]);
  const toggle = () =>
    setCollapsed((current) => {
      if (!compact) window.localStorage.setItem(COLLAPSED_KEY, current ? '0' : '1');
      return !current;
    });

  /** A plain click on a frame link, while the screen guards leaving: the screen goes. */
  const guarded = (event: MouseEvent, href: string) => {
    const leave = guards?.get();
    if (!leave || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    if (compact) setCollapsed(true);
    leave(href);
  };

  const item = (href: string, label: string, icon: IconName, active: boolean) => (
    <Link
      key={href}
      href={href}
      onClick={(event) => guarded(event, href)}
      aria-current={active ? 'page' : undefined}
      title={collapsed ? label : undefined}
      className={`flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white/70 ${
        active
          ? 'bg-white/10 text-white shadow-[inset_3px_0_0_var(--ds-teal-400)]'
          : 'text-chrome-text hover:bg-white/[0.06] hover:text-white'
      }`}
    >
      <Icon name={icon} className="shrink-0" />
      {!collapsed && <span className="truncate">{label}</span>}
    </Link>
  );

  return (
    <div className="flex min-h-screen bg-canvas text-fg">
      {compact && (
        <>
          {/* Keeps the icons' room; the sidebar itself lies over the screen when open. */}
          <div className="w-[76px] shrink-0" />
          {!collapsed && (
            <button
              type="button"
              aria-label="Close the sidebar"
              onClick={() => setCollapsed(true)}
              className="fixed inset-0 z-30 cursor-default bg-scrim/20"
            />
          )}
        </>
      )}
      <aside
        className={`top-0 flex h-screen shrink-0 flex-col bg-navy px-3 py-5 text-white transition-[width] ${
          compact ? 'fixed left-0 z-40 shadow-xl' : 'sticky'
        } ${collapsed ? 'w-[76px]' : 'w-64'}`}
      >
        <Link
          href="/admin/studio"
          onClick={(event) => guarded(event, '/admin/studio')}
          className="mb-6 flex items-center gap-2 px-3"
          aria-label="Adstia Studio"
        >
          <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand text-sm font-bold text-white shadow-xs">
            A
          </span>
          {!collapsed && <span className="text-lg font-semibold tracking-tight">studio</span>}
        </Link>
        <nav aria-label="Main" className="flex flex-1 flex-col gap-1">
          {back && item(back.href, back.label, 'back', false)}
          {nav.map((entry) =>
            item(
              entry.href,
              entry.label,
              entry.icon,
              entry.prefix ? pathname.startsWith(entry.href) : pathname === entry.href,
            ),
          )}
        </nav>
        {/* Back to the rest of Payload's admin (studio-in-admin.md §1). */}
        {item('/admin', 'Admin', 'settings', false)}
        <div className="mt-3">
          <ThemeSwitch collapsed={collapsed} />
        </div>
        <form action={logout} className="mt-4 border-t border-white/[0.07] pt-4">
          <div className={`flex items-center gap-3 px-2 ${collapsed ? 'flex-col' : ''}`}>
            <Avatar initials={user.initials} />
            {collapsed && (
              <button
                type="submit"
                title="Sign out"
                aria-label="Sign out"
                className="text-chrome-muted hover:text-white"
              >
                <Icon name="signOut" width={18} height={18} />
              </button>
            )}
            {!collapsed && (
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-white">{user.label}</span>
                <button type="submit" className="text-xs text-chrome-muted hover:text-white">
                  Sign out
                </button>
              </span>
            )}
          </div>
        </form>
        <button
          type="button"
          onClick={toggle}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="absolute top-1/2 -right-3.5 flex size-7 items-center justify-center rounded-full bg-brand text-white shadow hover:bg-brand-hover"
        >
          <Icon name={collapsed ? 'chevronRight' : 'chevronLeft'} width={16} height={16} />
        </button>
      </aside>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
