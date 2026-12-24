import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import NotificationBell from './NotificationBell';
import NotesBadge from '../NotesBadge';
import { ThemeToggle, BrandEmblem } from '../ui';
import { toShamsi, todayISO } from '../../utils/jalali';

const API = process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:5000';

const Icon = ({ d }) => (
  <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
    <path strokeLinecap="round" strokeLinejoin="round" d={d} />
  </svg>
);

const NAV = [
  { to: '/worker',        label: 'پنل من',        group: 'core', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0h6', roles: ['staff'] },
  { to: '/dashboard',     label: 'داشبورد',       group: 'core', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0h6', roles: ['admin'] },
  { to: '/my-account',    label: 'حساب من',       group: 'core', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0h6', roles: ['customer'] },
  { to: '/orders',        label: 'سفارشات',       group: 'core', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2', roles: ['admin'] },
  { to: '/invoices',      label: 'فاکتور فروش',   group: 'core', icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z', roles: ['admin'] },
  { to: '/finance',       label: 'مالی',          group: 'core', icon: 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z', roles: ['admin'] },
  { to: '/workers',       label: 'کارگران',       group: 'ops',  icon: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0', roles: ['admin'] },
  { to: '/customers',     label: 'مشتریان',       group: 'ops',  icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z', roles: ['admin'] },
  { to: '/products',      label: 'محصولات',       group: 'ops',  icon: 'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10', roles: ['admin'] },
  { to: '/inventory',     label: 'انبار',         group: 'ops',  icon: 'M8 14v3m4-3v3m4-3v3M3 21h18M3 10h18M3 7l9-4 9 4M4 10h16v11H4V10z', roles: ['admin'] },
  { to: '/notes',         label: 'یادداشت‌ها',    group: 'sys',  icon: 'M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z', roles: ['admin'] },
  { to: '/users',         label: 'کاربران',       group: 'sys',  icon: 'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z', roles: ['admin'] },
  { to: '/site-settings', label: 'تنظیمات سایت',  group: 'sys',  icon: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z', roles: ['admin'] },
];

const ROLE_LABEL = { owner: 'مالک', admin: 'ادمین', staff: 'کارگر', customer: 'مشتری' };

export default function Layout({ children }) {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [site, setSite] = useState(null);
  const [logoFailed, setLogoFailed] = useState(false);

  useEffect(() => {
    api.get('/site/settings').then(r => setSite(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!sidebarOpen) return undefined;
    const onKey = e => { if (e.key === 'Escape') setSidebarOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [sidebarOpen]);

  const handleLogout = () => {
    logout();
    toast.success('خروج موفق');
    navigate('/login');
  };

  const visibleNav = NAV.filter(n =>
    user?.role === 'owner'
      ? !n.roles.includes('staff') && !n.roles.includes('customer')
      : n.roles.includes(user?.role)
  );

  const currentNav = visibleNav.find(n => pathname === n.to || pathname.startsWith(n.to + '/'));

  const coreItems = visibleNav.filter(n => n.group === 'core');
  const opsItems  = visibleNav.filter(n => n.group === 'ops');
  const sysItems  = visibleNav.filter(n => n.group === 'sys');

  const renderBrand = () => (
    <Link to="/" className="flex items-center gap-3 group">
      {site?.logo_path && !logoFailed ? (
        <img
          src={`${API}${site.logo_path}?t=${site.logo_updated_at}`}
          alt="لوگو"
          onError={() => setLogoFailed(true)}
          className="w-10 h-10 rounded-xl object-cover border border-line-strong shrink-0"
        />
      ) : (
        <div className="shrink-0 transition-transform duration-200 group-hover:scale-105">
          <BrandEmblem size={40} />
        </div>
      )}
      <div className="min-w-0">
        <p className="text-ink font-extrabold text-sm leading-none truncate">میلاد فرفورژه</p>
        <p className="text-ink-faint text-[11px] mt-1">سیستم مدیریت کارخانه</p>
      </div>
    </Link>
  );

  const renderNavGroup = (items, title) => {
    if (!items.length) return null;
    return (
      <div className="space-y-1">
        {title && (
          <p className="px-3.5 pt-2 pb-1 text-[11px] font-semibold text-ink-faint tracking-wide">
            {title}
          </p>
        )}
        {items.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={() => setSidebarOpen(false)}
          >
            <Icon d={item.icon} />
            <span className="text-sm">{item.label}</span>
            {item.to === '/notes' && <NotesBadge />}
          </NavLink>
        ))}
      </div>
    );
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-line flex items-center justify-between gap-2">
        {renderBrand()}
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden text-ink-muted hover:text-ink p-1.5 rounded-lg hover:bg-surface-2"
          aria-label="بستن منو"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <nav className="flex-1 p-3 space-y-3 overflow-y-auto" aria-label="منوی اصلی">
        {renderNavGroup(coreItems)}
        {opsItems.length > 0 && (
          <div className="pt-2 border-t border-line/60">
            {renderNavGroup(opsItems, 'کارگاه و انبار')}
          </div>
        )}
        {sysItems.length > 0 && (
          <div className="pt-2 border-t border-line/60">
            {renderNavGroup(sysItems, 'ارتباط و سیستم')}
          </div>
        )}

        <div className="pt-3 border-t border-line/60">
          <Link to="/catalog" className="sidebar-link text-xs" onClick={() => setSidebarOpen(false)}>
            <Icon d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            <span>مشاهده کاتالوگ عمومی</span>
          </Link>
        </div>
      </nav>

      <div className="p-3 border-t border-line space-y-2">
        <ThemeToggle variant="pill" />

        <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-surface-2/80 border border-line/70">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-500/25 to-primary-700/20 border border-primary-500/25 flex items-center justify-center text-accent font-extrabold text-sm shrink-0">
            {user?.name?.[0] || 'U'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-ink text-sm font-semibold truncate">{user?.name}</p>
            <p className="text-ink-faint text-xs truncate">
              {ROLE_LABEL[user?.role] || 'کاربر'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-ink-muted hover:text-red-600 dark:hover:text-red-400 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 transition-all text-sm font-medium"
        >
          <Icon d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          خروج از حساب
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-canvas text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:right-3 focus:z-[60] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-primary-600 focus:text-white focus:font-bold"
      >
        پرش به محتوای اصلی
      </a>

      {/* سایدبار دسکتاپ */}
      <aside className="hidden lg:flex w-64 bg-surface border-l border-line flex-col shrink-0 shadow-soft z-20">
        <SidebarContent />
      </aside>

      {/* سایدبار موبایل */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          <aside className="absolute right-0 top-0 bottom-0 w-64 bg-surface border-l border-line flex flex-col slide-in shadow-elevated">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* محتوای اصلی */}
      <main className="flex-1 flex flex-col overflow-hidden min-w-0">
        {/* هدر موبایل */}
        <header className="lg:hidden flex items-center justify-between gap-2 px-4 py-3 bg-surface/90 backdrop-blur-md border-b border-line z-10">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="باز کردن منو"
            className="text-ink-2 hover:text-ink hover:bg-surface-2 p-2 rounded-xl transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <p className="text-ink font-extrabold text-sm truncate">
            {currentNav ? currentNav.label : 'میلاد فرفورژه'}
          </p>
          <div className="flex items-center gap-1.5">
            <ThemeToggle />
            {isAdmin && <NotificationBell />}
          </div>
        </header>

        {/* نوار بالای دسکتاپ */}
        <header className="hidden lg:flex items-center justify-between px-6 py-3 border-b border-line bg-surface/75 backdrop-blur-md z-10">
          <div className="flex items-center gap-3 text-xs text-ink-muted">
            {currentNav && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-primary-500/10 border border-primary-500/20 text-accent font-bold">
                {currentNav.label}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-2 border border-line/70 font-medium text-ink-2">
              📅 {toShamsi(todayISO(), true)}
            </span>
            <Link to="/" className="hover:text-accent transition-colors font-medium">
              صفحه اصلی سایت
            </Link>
          </div>
          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            {isAdmin && <NotificationBell />}
          </div>
        </header>

        <div id="main-content" className="flex-1 overflow-y-auto p-4 lg:p-6">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
