import React from 'react';
import { NavLink } from 'react-router-dom';
import { BarChart3, CheckCircle2, Flame, FolderKanban, Moon, Sun } from 'lucide-react';
import { PALETTES, useTheme } from '../context/ThemeContext';

const navItems = [
  { to: '/', label: 'Today', icon: CheckCircle2 },
  { to: '/track', label: 'Track', icon: BarChart3 },
  { to: '/sankalps', label: 'Sankalps', icon: Flame },
  { to: '/categories', label: 'Categories', icon: FolderKanban },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  const { palette, setPalette } = useTheme();

  return (
    <div className="min-h-screen flex flex-col pb-20 md:pb-8">
      {/* Full-Width Soothing Laptop Header */}
      <header
        className="sticky top-0 z-30 backdrop-blur-md border-b transition-colors duration-300"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--bg-surface) 88%, transparent)',
          borderColor: 'var(--border-soft)',
        }}
      >
        <div className="w-full px-4 sm:px-8 lg:px-10 h-16 flex items-center justify-between gap-4">
          {/* Brand + Nav Tabs */}
          <div className="flex items-center gap-6 lg:gap-8">
            <div className="flex items-center gap-2.5 shrink-0">
              <div
                className="w-8 h-8 rounded-xl flex items-center justify-center"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: 'var(--accent-fg)' }}
                />
              </div>
              <span className="font-display font-bold tracking-tight text-lg">
                Sankalp
              </span>
            </div>

            <nav
              className="hidden md:flex items-center gap-1 p-1 rounded-2xl border"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-soft)',
              }}
            >
              {navItems.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}
                  className={({ isActive }) =>
                    `flex items-center gap-2 px-4 py-1.5 rounded-xl text-sm font-medium transition-all ${
                      isActive ? 'shadow-sm font-semibold' : 'opacity-70 hover:opacity-100'
                    }`
                  }
                  style={({ isActive }) =>
                    isActive
                      ? {
                          backgroundColor: 'var(--bg-surface)',
                          color: 'var(--text-main)',
                        }
                      : { color: 'var(--text-main)' }
                  }
                >
                  <Icon
                    className="w-4 h-4"
                    style={{ color: 'var(--accent)' }}
                  />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>
          </div>

          {/* Light (Warm Paper) / Dark (Dusk Calm) Mode Toggle */}
          <div
            className="flex items-center gap-1 p-1 rounded-2xl border"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-soft)',
            }}
          >
            {PALETTES.map((p) => {
              const active = palette === p.id;
              const ModeIcon = p.isDark ? Moon : Sun;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPalette(p.id)}
                  title={`${p.modeLabel} mode (${p.label})`}
                  aria-label={`${p.modeLabel} mode`}
                  className={`flex items-center justify-center p-2 rounded-xl transition-all ${
                    active ? 'shadow-sm' : 'opacity-70 hover:opacity-100'
                  }`}
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--bg-surface)',
                          color: 'var(--text-main)',
                          boxShadow: '0 0 0 1px var(--accent)',
                        }
                      : { color: 'var(--text-main)' }
                  }
                >
                  <ModeIcon className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Full-Width Laptop Workspace */}
      <main className="flex-1 w-full px-4 sm:px-8 lg:px-10 py-6">
        {children}
      </main>

      {/* Mobile Bottom Nav */}
      <nav
        className="md:hidden fixed bottom-3 inset-x-4 z-30 backdrop-blur-xl border rounded-2xl shadow-xl px-2 py-1.5"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-soft)',
        }}
      >
        <div className="grid grid-cols-4 gap-1">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className="flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-xs font-semibold"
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
