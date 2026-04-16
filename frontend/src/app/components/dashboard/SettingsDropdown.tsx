import { ReactNode, useEffect, useRef, useState } from 'react';
import { Bell, HelpCircle, LogOut, Settings, UserCircle } from 'lucide-react';
import { useTheme } from '../../../contexts/ThemeContext';

interface SettingsDropdownProps {
  onProfileClick?: () => void;
  onLogout: () => void;
  profileLabel?: string;
  className?: string;
  rightOffsetClassName?: string;
}

export default function SettingsDropdown({
  onProfileClick,
  onLogout,
  profileLabel = 'Profile / Info',
  className = '',
  rightOffsetClassName = 'right-0',
}: SettingsDropdownProps) {
  const { theme, setTheme } = useTheme();
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(() => {
    const stored = localStorage.getItem('reddrop-notifications-enabled');
    return stored ? stored === 'true' : true;
  });

  useEffect(() => {
    localStorage.setItem('reddrop-notifications-enabled', String(notificationsEnabled));
  }, [notificationsEnabled]);

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const onEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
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
    <div ref={menuRef} className={`relative shrink-0 ${className}`}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label="Open settings menu"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        className="h-10 w-10 flex items-center justify-center rounded-lg bg-gray-100 text-slate-600 transition-all duration-200 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
      >
        <Settings className="h-5 w-5" />
      </button>

      <div
        role="menu"
        aria-hidden={!isOpen}
        className={`absolute ${rightOffsetClassName} top-full z-50 mt-2 w-56 max-w-xs rounded-xl border border-gray-200 bg-white p-2 shadow-lg origin-top-right transition-all duration-200 dark:border-gray-700 dark:bg-gray-900 ${
          isOpen ? 'opacity-100 scale-100 visible pointer-events-auto' : 'opacity-0 scale-95 invisible pointer-events-none'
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
            setIsOpen(false);
          }}
          className="w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-700 transition-colors hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800"
        >
          <UserCircle className="h-4 w-4" />
          {profileLabel}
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
  );
}
