import React from 'react';
import { useTheme } from '../../context/ThemeContext';

const SunIcon = ({ className = 'w-5 h-5' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
    <circle cx="12" cy="12" r="4.2" />
    <path strokeLinecap="round" d="M12 2.5v2M12 19.5v2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M2.5 12h2M19.5 12h2M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42" />
  </svg>
);

const MoonIcon = ({ className = 'w-5 h-5' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
  </svg>
);

// دکمه تعویض تم روشن و تاریک با انیمیشن نرم
// variant: 'icon' | 'pill' | 'gold'
export default function ThemeToggle({ variant = 'icon', className = '' }) {
  const { isDark, toggleTheme } = useTheme();
  const label = isDark ? 'حالت روشن' : 'حالت تاریک';

  if (variant === 'gold') {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        title={label}
        aria-label={label}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all duration-200 border border-gold/40 text-gold-text hover:bg-gold/10 active:scale-95 ${className}`}
      >
        <span className="transition-transform duration-300" style={{ transform: isDark ? 'rotate(0deg)' : 'rotate(-20deg)' }}>
          {isDark ? <SunIcon className="w-4 h-4" /> : <MoonIcon className="w-4 h-4" />}
        </span>
        <span className="hidden sm:inline">{label}</span>
      </button>
    );
  }

  if (variant === 'pill') {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        title={label}
        aria-label={label}
        className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm font-medium bg-surface-2 hover:bg-surface-3 text-ink-2 border border-line transition-all active:scale-[0.98] ${className}`}
      >
        <span className="flex items-center gap-2">
          <span className={isDark ? 'text-amber-400' : 'text-indigo-600'}>
            {isDark ? <SunIcon className="w-4 h-4" /> : <MoonIcon className="w-4 h-4" />}
          </span>
          <span>{isDark ? 'تم روشن' : 'تم تاریک'}</span>
        </span>
        <span
          dir="ltr"
          className={`relative w-10 h-5 rounded-full transition-colors duration-300 flex items-center px-0.5 ${isDark ? 'bg-primary-600' : 'bg-line-strong'}`}
        >
          <span
            className={`w-4 h-4 rounded-full bg-white shadow-sm transition-transform duration-300 ${isDark ? 'translate-x-5' : 'translate-x-0'}`}
          />
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={label}
      aria-label={label}
      className={`relative inline-flex items-center justify-center w-9 h-9 rounded-xl bg-surface-2 hover:bg-surface-3 border border-line text-ink-2 hover:text-ink transition-all duration-200 active:scale-95 ${className}`}
    >
      <span
        className={`transition-all duration-300 ${isDark ? 'text-amber-400 rotate-0 scale-100' : 'text-indigo-600 -rotate-12 scale-100'}`}
      >
        {isDark ? <SunIcon className="w-[18px] h-[18px]" /> : <MoonIcon className="w-[18px] h-[18px]" />}
      </span>
    </button>
  );
}
