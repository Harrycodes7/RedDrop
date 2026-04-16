import { ReactNode, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { Bell, HelpCircle, LogOut, Settings, UserCircle } from 'lucide-react';
import { useTheme } from '../../../contexts/ThemeContext';

interface DashboardShellLink {
  label: string;
  active?: boolean;
  onClick?: () => void;
}

interface DashboardShellProps {
  brandLabel: string;
  brandSubLabel?: string;
  roleLabel?: string;
  userLabel?: string;
  userInitials?: string;
  links?: DashboardShellLink[];
  rightActions?: ReactNode;
  onProfileClick?: () => void;
  onLogout: () => void;
  children: ReactNode;
}

export default function DashboardShell({
  brandLabel,
  brandSubLabel,
  roleLabel,
  userLabel,
  userInitials,
  links = [],
  rightActions,
  onProfileClick,
  onLogout,
  children,
}: DashboardShellProps) {
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const settingsMenuRef = useRef<HTMLDivElement | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(() => {
    const stored = localStorage.getItem('reddrop-notifications-enabled');
    return stored ? stored === 'true' : true;
  });

  useEffect(() => {
    localStorage.setItem('reddrop-notifications-enabled', String(notificationsEnabled));
  }, [notificationsEnabled]);

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (!settingsMenuRef.current) return;
      if (!settingsMenuRef.current.contains(event.target as Node)) {
        setIsSettingsOpen(false);
      }
    };

    const onEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsSettingsOpen(false);
      }
    };

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onEscape);

    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onEscape);
    };
  }, []);

  return (
    <div className="app-shell relative overflow-hidden bg-slate-50 text-slate-800 dark:bg-[#0B1220] dark:text-gray-200">
      <div className="absolute inset-0 app-grid-overlay opacity-30" />
      <div className="ambient-orb h-72 w-72 bg-red-500/10 -left-24 -top-16 dark:bg-red-500/20" />
      <div className="ambient-orb h-64 w-64 bg-orange-500/8 -right-16 top-32 dark:bg-orange-500/15" />

      <nav className="sticky top-0 z-50 border-b border-slate-200 bg-white/80 backdrop-blur-xl dark:border-gray-800 dark:bg-black/30">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="flex items-center gap-3 cursor-pointer text-left transition-opacity hover:opacity-90 shrink-0"
              aria-label="Go to landing page"
            >
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-red-500 to-red-700 flex items-center justify-center shadow-lg shadow-red-500/30">
                <Settings className="w-5 h-5 fill-white text-white" />
              </div>
              <div className="text-left">
                <div className="font-bold text-xl text-slate-800 dark:text-white">{brandLabel}</div>
                {brandSubLabel && <div className="text-[11px] uppercase tracking-[0.22em] text-slate-400 dark:text-gray-400">{brandSubLabel}</div>}
              </div>
            </button>

            <div className="hidden md:flex items-center gap-2 lg:gap-3">
              {links.map((link) => (
                <button
                  key={link.label}
                  type="button"
                  onClick={link.onClick}
                  className={`inline-flex h-10 items-center justify-center rounded-lg px-4 text-sm font-medium transition-all duration-200 ${
                    link.active
                      ? 'bg-slate-100 text-slate-900 dark:bg-gray-800 dark:text-white'
                      : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white'
                  }`}
                >
                  {link.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {rightActions}

              {roleLabel && (
                <div className="inline-flex h-7 items-center justify-center rounded-full border border-red-200 bg-red-50 px-3 text-xs font-medium text-red-600 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300">
                  {roleLabel}
                </div>
              )}

              {userLabel && (
                <div className="flex h-10 items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 shadow-sm dark:border-gray-800 dark:bg-white/5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-red-500 to-red-700 text-xs font-bold text-white">
                    {userInitials || userLabel.slice(0, 2).toUpperCase()}
                  </div>
                  <span className="text-sm font-medium text-slate-700 dark:text-gray-200">{userLabel}</span>
                </div>
              )}

              <div ref={settingsMenuRef} className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setIsSettingsOpen((prev) => !prev)}
                  aria-label="Open settings menu"
                  aria-haspopup="menu"
                  aria-expanded={isSettingsOpen}
                  className="h-10 w-10 flex items-center justify-center rounded-lg bg-gray-100 text-slate-600 transition-all duration-200 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                >
                  <Settings className="h-5 w-5" />
                </button>

                <div
                  role="menu"
                  aria-hidden={!isSettingsOpen}
                  className={`absolute right-0 top-full z-50 mt-2 w-56 max-w-xs rounded-xl border border-gray-200 bg-white p-2 shadow-lg origin-top-right transition-all duration-200 dark:border-gray-700 dark:bg-gray-900 ${
                    isSettingsOpen ? 'opacity-100 scale-100 visible pointer-events-auto' : 'opacity-0 scale-95 invisible pointer-events-none'
                  }`}
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                    className="w-full flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm text-slate-700 transition-colors hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800"
                  >
                    <span className="flex items-center gap-3">
                      <span className="h-4 w-4 rounded-full bg-slate-300 dark:bg-red-500" />
                      Dark Mode
                    </span>
                    <span
                      role="switch"
                      aria-checked={theme === 'dark'}
                      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                        theme === 'dark' ? 'bg-red-500' : 'bg-slate-300 dark:bg-slate-600'
                      }`}
                    >
                      <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${theme === 'dark' ? 'translate-x-4' : 'translate-x-1'}`} />
                    </span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onProfileClick?.();
                      setIsSettingsOpen(false);
                    }}
                    className="w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-700 transition-colors hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800"
                  >
                    <UserCircle className="h-4 w-4" />
                    Profile / Info
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => setNotificationsEnabled((prev) => !prev)}
                    className="w-full flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm text-slate-700 transition-colors hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800"
                  >
                    <span className="flex items-center gap-3">
                      <Bell className="h-4 w-4" />
                      Notifications
                    </span>
                    <span
                      role="switch"
                      aria-checked={notificationsEnabled}
                      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                        notificationsEnabled ? 'bg-red-500' : 'bg-slate-300 dark:bg-slate-600'
                      }`}
                    >
                      <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${notificationsEnabled ? 'translate-x-4' : 'translate-x-1'}`} />
                    </span>
                  </button>

                  <a
                    role="menuitem"
                    href="mailto:support@reddrop.app"
                    className="w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-700 transition-colors hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800"
                  >
                    <HelpCircle className="h-4 w-4" />
                    Help / Support
                  </a>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={onLogout}
                    className="w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </nav>

      <main className="relative z-10 mx-auto max-w-7xl px-6 py-6 space-y-6">{children}</main>
    </div>
  );
}
