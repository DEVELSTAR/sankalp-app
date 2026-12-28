import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  BarChart3,
  CheckCircle2,
  FileText,
  Flame,
  Moon,
  Palette,
  Sun,
} from 'lucide-react';
import { PALETTES, useTheme } from '../context/ThemeContext';
import { formatReadableDate, getTodayStr } from '../lib/date';

const navItems = [
  { to: '/', label: 'Today', hint: 'Daily checklist', icon: CheckCircle2 },
  { to: '/track', label: 'Track', hint: 'Streaks & trends', icon: BarChart3 },
  { to: '/sankalps', label: 'Sankalps', hint: 'Habits & tasks', icon: Flame },
  { to: '/notes', label: 'Notes', hint: 'Rich notebook', icon: FileText },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  const { palette, paletteMeta, setPalette, toggleTheme, isDark } = useTheme();
  const todayLabel = formatReadableDate(getTodayStr());

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* Desktop / Tablet Left Navigation Rail */}
      <aside
        className="hidden md:flex md:flex-col md:w-20 lg:w-64 shrink-0 border-r md:sticky md:top-0 md:h-screen transition-colors duration-300 z-30"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--bg-surface) 92%, transparent)',
          borderColor: 'var(--border-soft)',
          backdropFilter: 'blur(14px)',
        }}
      >
        {/* Brand Lockup */}
        <div
          className="px-4 lg:px-5 h-20 flex items-center justify-center lg:justify-start gap-3 border-b"
          style={{ borderColor: 'var(--border-soft)' }}
        >
          <div
            className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 shadow-sm"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
          >
            <Flame className="w-5 h-5" />
          </div>
          <div className="hidden lg:block min-w-0">
            <span className="font-display font-bold tracking-tight text-xl block leading-none">
              Sankalp
            </span>
            <span className="text-[11px] muted-text font-medium mt-1 block">
              {todayLabel}
            </span>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 p-3 lg:p-4 space-y-1.5 overflow-y-auto">
          {navItems.map(({ to, label, hint, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              title={label}
              className="group relative flex items-center justify-center lg:justify-start gap-3 px-3 py-2.5 rounded-2xl transition-all"
              style={({ isActive }) =>
                isActive
                  ? {
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent)',
                    }
                  : { color: 'var(--text-muted)' }
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span
                      className="hidden lg:block absolute left-0 top-2.5 bottom-2.5 w-1 rounded-r-full"
                      style={{ backgroundColor: 'var(--accent)' }}
                    />
                  )}
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors"
                    style={
                      isActive
                        ? { backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }
                        : { backgroundColor: 'var(--bg-subtle)', color: 'var(--text-muted)' }
                    }
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="hidden lg:block min-w-0">
                    <span
                      className="block text-sm font-semibold leading-tight"
                      style={{ color: isActive ? 'var(--accent)' : 'var(--text-main)' }}
                    >
                      {label}
                    </span>
                    <span className="block text-[11px] muted-text truncate mt-0.5">
                      {hint}
                    </span>
                  </div>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Bottom Colour Template Switcher */}
        <div
          className="p-3 lg:p-4 border-t space-y-3"
          style={{ borderColor: 'var(--border-soft)' }}
        >
          <div className="hidden lg:flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider muted-text">
              <Palette className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
              <span>Theme</span>
            </span>
            <span className="text-[11px] font-medium muted-text">
              {paletteMeta.label}
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-1.5">
            {PALETTES.map((p) => {
              const active = palette === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPalette(p.id)}
                  title={`${p.label} (${p.modeLabel})`}
                  aria-label={`${p.label} theme`}
                  className="h-9 rounded-xl border flex items-center justify-center transition-all relative overflow-hidden"
                  style={{
                    backgroundColor: p.swatchBg,
                    borderColor: active ? p.swatchAccent : 'var(--border-soft)',
                    boxShadow: active ? `0 0 0 2px ${p.swatchAccent}` : 'none',
                  }}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full"
                    style={{ backgroundColor: p.swatchAccent }}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      {/* Mobile Compact Header */}
      <header
        className="md:hidden sticky top-0 z-30 border-b px-4 h-14 flex items-center justify-between backdrop-blur-md"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--bg-surface) 90%, transparent)',
          borderColor: 'var(--border-soft)',
        }}
      >
        <div className="flex items-center gap-2.5">
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
          >
            <Flame className="w-4 h-4" />
          </div>
          <span className="font-display font-bold text-lg tracking-tight">Sankalp</span>
        </div>

        <div className="flex items-center gap-1.5">
          {PALETTES.map((p) => {
            const active = palette === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setPalette(p.id)}
                title={p.label}
                aria-label={`${p.label} theme`}
                className="w-7 h-7 rounded-lg border flex items-center justify-center transition-all"
                style={{
                  backgroundColor: p.swatchBg,
                  borderColor: active ? p.swatchAccent : 'var(--border-soft)',
                  boxShadow: active ? `0 0 0 1.5px ${p.swatchAccent}` : 'none',
                }}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: p.swatchAccent }}
                />
              </button>
            );
          })}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle light or dark"
            className="w-8 h-8 rounded-lg border flex items-center justify-center ml-1"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-soft)',
              color: 'var(--accent)',
            }}
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="flex-1 min-w-0 pb-24 md:pb-10">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-6 lg:py-8">
          {children}
        </div>
      </main>

      {/* Mobile Floating Bottom Nav */}
      <nav
        className="md:hidden fixed bottom-3 inset-x-4 z-30 backdrop-blur-xl border rounded-2xl shadow-xl px-2 py-1.5"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--bg-surface) 94%, transparent)',
          borderColor: 'var(--border-soft)',
        }}
      >
        <div className="grid grid-cols-4 gap-1">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className="flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[11px] font-semibold transition-all"
              style={({ isActive }) =>
                isActive
                  ? { backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }
                  : { color: 'var(--text-muted)' }
              }
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
