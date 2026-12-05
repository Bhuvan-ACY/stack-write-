import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FileEdit,
  History,
  Layers,
  BookOpen,
  ShieldAlert,
  Settings,
  LogOut,
  Menu,
  X,
  Cpu,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { BrutalButton } from '@/components/ui/BrutalPrimitives';
import { cn } from '@/utils/cn';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/editor', label: 'Editor', icon: FileEdit },
  { to: '/history', label: 'History', icon: History },
  { to: '/stack-lab', label: 'Stack Lab', icon: Layers },
  { to: '/learning', label: 'Learn DSA', icon: BookOpen },
  { to: '/recovery', label: 'Recovery', icon: ShieldAlert },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const initials = (user?.display_name || 'SW')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink dark:bg-[#141414] dark:text-canvas">
      <header className="sticky top-0 z-[1100] border-b-3 border-primary-black bg-white dark:bg-[#1c1c1c] dark:border-canvas no-print">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <Link
              to={user ? '/dashboard' : '/'}
              className="flex items-center gap-2.5 focus-visible:outline focus-visible:outline-3 focus-visible:outline-action-blue"
            >
              <span className="flex h-10 w-10 items-center justify-center border-3 border-primary-black bg-accent-yellow shadow-brutal-sm">
                <Cpu className="h-5 w-5 text-primary-black" strokeWidth={2.75} />
              </span>
              <div>
                <span className="font-display text-xl font-bold uppercase tracking-tight text-primary-black dark:text-canvas">
                  SmartWrite
                </span>
                <span className="ml-2 hidden border-2 border-primary-black bg-action-blue px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-white sm:inline-block">
                  C+WASM
                </span>
              </div>
            </Link>
          </div>

          {user ? (
            <>
              <nav className="hidden xl:flex items-center gap-1" aria-label="Primary Navigation">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      className={({ isActive }) =>
                        cn(
                          'inline-flex items-center gap-1.5 border-3 border-primary-black px-3 py-2 font-display text-xs font-bold uppercase transition-colors',
                          isActive
                            ? 'bg-accent-yellow text-primary-black shadow-brutal-sm'
                            : 'bg-surface text-ink hover:bg-accent-yellow/60 dark:bg-[#242424] dark:text-canvas dark:border-canvas'
                        )
                      }
                    >
                      <Icon className="h-4 w-4" strokeWidth={2.5} />
                      {item.label}
                    </NavLink>
                  );
                })}
              </nav>

              <div className="flex items-center gap-3">
                <div className="hidden sm:flex items-center gap-2 border-2 border-primary-black bg-surface-low px-2.5 py-1 dark:bg-[#262626] dark:border-canvas">
                  <span className="brutal-status-dot h-2.5 w-2.5 bg-action-green border border-primary-black inline-block" />
                  <span className="brutal-avatar flex h-7 w-7 items-center justify-center border-2 border-primary-black bg-accent-yellow font-display text-xs font-bold text-primary-black">
                    {initials}
                  </span>
                  <span className="font-display text-xs font-bold uppercase max-w-[120px] truncate">
                    {user.display_name}
                  </span>
                </div>

                <BrutalButton
                  variant="outline"
                  size="sm"
                  onClick={handleLogout}
                  className="hidden sm:inline-flex"
                >
                  <LogOut className="h-3.5 w-3.5" strokeWidth={2.75} />
                  Sign Out
                </BrutalButton>

                <button
                  type="button"
                  aria-label="Toggle Menu"
                  onClick={() => setMobileOpen((v) => !v)}
                  className="xl:hidden flex h-11 w-11 items-center justify-center border-3 border-primary-black bg-accent-yellow shadow-brutal-sm"
                >
                  {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2 sm:gap-3">
              <Link
                to="/features"
                className="hidden md:inline-block font-display text-xs font-bold uppercase px-3 py-2 hover:bg-accent-yellow"
              >
                Features
              </Link>
              <Link
                to="/how-it-works"
                className="hidden md:inline-block font-display text-xs font-bold uppercase px-3 py-2 hover:bg-accent-yellow"
              >
                How It Works
              </Link>
              <Link
                to="/stack-guide"
                className="hidden md:inline-block font-display text-xs font-bold uppercase px-3 py-2 hover:bg-accent-yellow"
              >
                Stack Guide
              </Link>
              <Link to="/login">
                <BrutalButton variant="outline" size="sm">
                  Login
                </BrutalButton>
              </Link>
              <Link to="/register">
                <BrutalButton variant="blue" size="sm">
                  Get Started
                </BrutalButton>
              </Link>
            </div>
          )}
        </div>

        {user && mobileOpen && (
          <div className="xl:hidden border-t-3 border-primary-black bg-surface p-4 dark:bg-[#1e1e1e]">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2 border-3 border-primary-black px-3 py-2.5 font-display text-xs font-bold uppercase',
                        isActive ? 'bg-accent-yellow text-primary-black' : 'bg-white text-ink'
                      )
                    }
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </NavLink>
                );
              })}
            </div>
            <div className="mt-3 flex justify-end">
              <BrutalButton variant="red" size="sm" onClick={handleLogout}>
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </BrutalButton>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t-3 border-primary-black bg-white px-4 py-6 dark:bg-[#1c1c1c] dark:border-canvas no-print">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="border-2 border-primary-black bg-accent-yellow px-2 py-0.5 font-display text-xs font-bold uppercase text-primary-black">
              SmartWrite
            </span>
            <p className="text-xs text-ink-muted">
              Authoritative Undo &amp; Redo Stack Engine in C + WebAssembly (Emscripten).
            </p>
          </div>
          <div className="flex flex-wrap gap-4 font-display text-xs font-bold uppercase">
            <Link to="/about" className="hover:underline">
              About
            </Link>
            <Link to="/features" className="hover:underline">
              Features
            </Link>
            <Link to="/how-it-works" className="hover:underline">
              How It Works
            </Link>
            <Link to="/stack-guide" className="hover:underline">
              Stack Guide
            </Link>
            <Link to="/contact" className="hover:underline">
              Help
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
