import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      type="button"
      aria-label="Toggle theme"
      title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      className={`fixed right-3 top-2 z-[95] flex h-9 items-center gap-1.5 rounded-full px-2.5 backdrop-blur-xl shadow-sm transition-all duration-200 hover:scale-[1.02] md:right-4 md:top-3 md:h-10 md:px-3 ${
        theme === 'dark'
          ? 'border border-white/20 bg-black/35 text-white hover:bg-black/50'
          : 'border border-black/15 bg-white/80 text-slate-800 hover:bg-white'
      }`}
    >
      <span className={`grid h-5 w-5 place-items-center rounded-full md:h-6 md:w-6 ${theme === 'dark' ? 'bg-white/10' : 'bg-slate-900/5'}`}>
        {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
      </span>
      <span className="hidden text-[10px] font-semibold uppercase tracking-[0.14em] sm:inline md:text-[11px]">
        {theme === 'dark' ? 'Day' : 'Night'}
      </span>
    </button>
  );
}
