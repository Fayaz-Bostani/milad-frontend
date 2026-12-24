import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { toJalaliParts, fromJalaliParts, jalaliMonthLength, JALALI_MONTHS } from '../../utils/jalali';
export { default as ThemeToggle } from './ThemeToggle';

// نشان گرافیکی برند میلاد فرفورژه (fallback وقتی لوگوی سفارشی آپلود نشده)
export function BrandEmblem({ size = 40, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" className={className}>
      <defs>
        <radialGradient id="milad-emblem-bg" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#26201a" />
          <stop offset="100%" stopColor="#12101a" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="48" fill="url(#milad-emblem-bg)" stroke="#c9a84c" strokeWidth="2.5" />
      {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg, i) => (
        <rect key={i} x="47" y="4" width="6" height="14" rx="2" fill="#c9a84c" transform={`rotate(${deg} 50 50)`} />
      ))}
      <circle cx="50" cy="50" r="32" fill="#181622" stroke="#c9a84c" strokeWidth="1.5" />
      <text x="50" y="58" textAnchor="middle" fontSize="29" fontWeight="900" fill="#e6c777" fontFamily="serif">M</text>
      <line x1="28" y1="68" x2="72" y2="68" stroke="#c9a84c" strokeWidth="1" opacity="0.65" />
      <text x="50" y="76" textAnchor="middle" fontSize="6" fill="#c9a84c" fontFamily="sans-serif" letterSpacing="1">FARFORJA</text>
    </svg>
  );
}

// فیلد جستجوی استاندارد با دکمه پاک‌کردن سریع
export function SearchInput({ value, onChange, placeholder = 'جستجو...', className = '', variant = 'default' }) {
  const inputCls = variant === 'portal'
    ? 'portal-input pr-10 pl-8'
    : 'input-field pr-10 pl-8';

  return (
    <div className={`relative ${className}`}>
      <svg className="w-4 h-4 text-ink-faint absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z" />
      </svg>
      <input
        type="text"
        className={inputCls}
        placeholder={placeholder}
        value={value}
        onChange={e => onChange(e.target.value)}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          title="پاک کردن"
          aria-label="پاک کردن جستجو"
          className="absolute left-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full flex items-center justify-center text-ink-faint hover:text-ink hover:bg-surface-3 transition-colors text-xs"
        >
          ×
        </button>
      )}
    </div>
  );
}

// انتخاب‌گر تاریخ شمسی (سه دراپ‌دون: روز / ماه / سال)
export function JalaliDateSelect({ value, onChange, required }) {
  const [jy, jm, jd] = toJalaliParts(value);
  const years = Array.from({ length: 15 }, (_, i) => jy - 5 + i);
  const days = Array.from({ length: jalaliMonthLength(jy, jm) }, (_, i) => i + 1);

  const update = (newJy, newJm, newJd) => {
    const maxDay = jalaliMonthLength(newJy, newJm);
    const safeDay = Math.min(newJd, maxDay);
    onChange(fromJalaliParts(newJy, newJm, safeDay));
  };

  return (
    <div className="grid grid-cols-3 gap-2" dir="ltr">
      <select className="input-field text-center px-2" value={jd} required={required}
        onChange={e => update(jy, jm, Number(e.target.value))}>
        {days.map(d => <option key={d} value={d}>{d}</option>)}
      </select>
      <select className="input-field text-center px-1.5" value={jm} required={required}
        onChange={e => update(jy, Number(e.target.value), jd)}>
        {JALALI_MONTHS.map((name, i) => <option key={i} value={i + 1}>{name}</option>)}
      </select>
      <select className="input-field text-center px-2" value={jy} required={required}
        onChange={e => update(Number(e.target.value), jm, jd)}>
        {years.map(y => <option key={y} value={y}>{y}</option>)}
      </select>
    </div>
  );
}

// مودال با portal، بستن با Escape، و قفل اسکرول بدنه
export function Modal({ open, onClose, title, children, size = 'md' }) {
  const titleId = React.useId();
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;
  const sizes = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' };

  return createPortal(
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby={title ? titleId : undefined}>
      <div className={`modal-box ${sizes[size]} w-full p-0 flex flex-col overflow-hidden`} onClick={e => e.stopPropagation()}>
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 bg-surface/95 backdrop-blur-md border-b border-line shrink-0">
          <h2 id={titleId} className="text-ink font-bold text-base sm:text-lg truncate">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            title="بستن"
            aria-label="بستن"
            className="text-ink-muted hover:text-ink hover:bg-surface-2 rounded-xl p-1.5 transition-colors shrink-0"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="overflow-y-auto min-h-0 px-4 sm:px-6 py-4 sm:py-5">
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
}

// کارت آمار خوانا و جذاب در هر دو تم روشن و تاریک
export function StatCard({ title, value, sub, icon, color = 'orange', trend }) {
  const palette = {
    orange: {
      card: 'border-orange-500/25 dark:border-orange-500/30 from-orange-500/10 via-surface to-surface dark:from-orange-600/20 dark:via-surface dark:to-surface',
      iconBg: 'bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500/20',
      valueCls: 'text-ink',
    },
    green: {
      card: 'border-emerald-500/25 dark:border-emerald-500/30 from-emerald-500/10 via-surface to-surface dark:from-emerald-600/20 dark:via-surface dark:to-surface',
      iconBg: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
      valueCls: 'text-emerald-700 dark:text-emerald-300',
    },
    blue: {
      card: 'border-sky-500/25 dark:border-sky-500/30 from-sky-500/10 via-surface to-surface dark:from-sky-600/20 dark:via-surface dark:to-surface',
      iconBg: 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/20',
      valueCls: 'text-ink',
    },
    red: {
      card: 'border-red-500/25 dark:border-red-500/30 from-red-500/10 via-surface to-surface dark:from-red-600/20 dark:via-surface dark:to-surface',
      iconBg: 'bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/20',
      valueCls: 'text-red-600 dark:text-red-400',
    },
    purple: {
      card: 'border-violet-500/25 dark:border-violet-500/30 from-violet-500/10 via-surface to-surface dark:from-violet-600/20 dark:via-surface dark:to-surface',
      iconBg: 'bg-violet-500/15 text-violet-600 dark:text-violet-400 border-violet-500/20',
      valueCls: 'text-ink',
    },
  };
  const p = palette[color] || palette.orange;

  return (
    <div className={`bg-gradient-to-br ${p.card} border rounded-2xl p-5 shadow-card fade-in hover:-translate-y-0.5 transition-transform duration-200`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-ink-muted text-xs sm:text-sm font-medium">{title}</p>
          <p className={`${p.valueCls} text-xl sm:text-2xl font-extrabold mt-1.5 tracking-tight break-words tabular-nums`}>{value}</p>
          {sub && <p className="text-ink-faint text-xs mt-1">{sub}</p>}
        </div>
        {icon && (
          <div className={`w-11 h-11 rounded-xl border ${p.iconBg} flex items-center justify-center text-2xl shrink-0`}>
            {icon}
          </div>
        )}
      </div>
      {trend !== undefined && (
        <div className={`mt-3 text-xs font-semibold ${trend >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
          {trend >= 0 ? '▲' : '▼'} {Math.abs(trend)}% نسبت به ماه قبل
        </div>
      )}
    </div>
  );
}

// اسپینر لودینگ
export function Spinner({ size = 'md' }) {
  const s = { sm: 'w-4 h-4 border-2', md: 'w-9 h-9 border-[3px]', lg: 'w-12 h-12 border-[3px]' };
  return (
    <div className="flex flex-col items-center justify-center py-14 gap-3">
      <div className={`${s[size]} border-primary-500/25 border-t-primary-500 rounded-full animate-spin`} />
    </div>
  );
}

// هدر صفحه
export function PageHeader({ title, subtitle, action, className = 'mb-6' }) {
  return (
    <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${className}`}>
      <div>
        <h1 className="text-ink text-xl sm:text-2xl font-extrabold tracking-tight">{title}</h1>
        {subtitle && <p className="text-ink-muted text-sm mt-1">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

// بج وضعیت سفارش
export function OrderBadge({ status }) {
  const map = {
    registered:   { label: 'ثبت شده',      cls: 'badge-blue' },
    in_progress:  { label: 'در حال ساخت',  cls: 'badge-orange' },
    ready:        { label: 'آماده تحویل',  cls: 'badge-green' },
    delivered:    { label: 'تحویل شده',    cls: 'badge-gray' },
    cancelled:    { label: 'لغو شده',      cls: 'badge-red' },
  };
  const s = map[status] || { label: status, cls: 'badge-gray' };
  return <span className={`badge ${s.cls}`}>{s.label}</span>;
}

// بج وضعیت کارگر
export function WorkerBadge({ status }) {
  const map = {
    active:   { label: 'فعال',      cls: 'badge-green' },
    inactive: { label: 'غیرفعال',   cls: 'badge-gray' },
    resigned: { label: 'ترک کار',   cls: 'badge-red' },
  };
  const s = map[status] || { label: status, cls: 'badge-gray' };
  return <span className={`badge ${s.cls}`}>{s.label}</span>;
}

// فرمت عدد به افغانی
export function formatAmount(n) {
  if (!n && n !== 0) return '—';
  return Number(n).toLocaleString('fa-AF') + ' ؋';
}

// حالت خالی
export function EmptyState({ message = 'داده‌ای یافت نشد', icon = '📭', action }) {
  return (
    <div className="glass rounded-2xl flex flex-col items-center justify-center py-14 px-6 text-center">
      <div className="w-16 h-16 rounded-2xl bg-surface-2 border border-line flex items-center justify-center text-4xl mb-4">
        {icon}
      </div>
      <p className="text-ink-muted text-sm font-medium">{message}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

// تأیید عملیات (حذف و ...)
export function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title = 'تأیید عملیات',
  message = 'آیا مطمئن هستید؟',
  confirmLabel = 'بله، حذف شود',
  cancelLabel = 'انصراف',
  tone = 'danger',
}) {
  const confirmCls = tone === 'danger'
    ? 'bg-red-600 hover:bg-red-500 text-white font-semibold px-4 py-2.5 rounded-xl transition-all flex-1 justify-center inline-flex items-center active:scale-[0.98]'
    : 'btn-primary flex-1 justify-center py-2.5';

  return (
    <Modal open={open} onClose={onClose} title={title} size="sm">
      <p className="text-ink-2 text-sm leading-7 mb-6">{message}</p>
      <div className="flex gap-3">
        <button type="button" onClick={onConfirm} className={confirmCls}>{confirmLabel}</button>
        <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center py-2.5">{cancelLabel}</button>
      </div>
    </Modal>
  );
}
