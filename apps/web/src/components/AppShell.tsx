import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';

const TABS = [
  { to: '/app/discover', icon: '💜', label: 'Discover' },
  { to: '/app/matches', icon: '💬', label: 'Matches' },
  { to: '/app/likes', icon: '⭐', label: 'Likes' },
  { to: '/app', icon: '👤', label: 'Profile', end: true },
];

/** App shell with a persistent bottom tab bar for the main hub screens. */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="with-tabs">
      {children}
      <nav className="tabbar">
        {TABS.map((t) => (
          <NavLink
            key={t.to}
            to={t.to}
            end={t.end}
            className={({ isActive }) => `tab${isActive ? ' is-active' : ''}`}
          >
            <span className="tab__icon" aria-hidden>
              {t.icon}
            </span>
            {t.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
