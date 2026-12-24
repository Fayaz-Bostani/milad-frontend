import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';
import NotesBadge from '../NotesBadge';
import { ThemeToggle, BrandEmblem } from '../ui';

const API = process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:5000';

// قاب لوکس و هماهنگ با تم روشن و تاریک برای «پنل مشتری» و «پنل کارگر»
export default function PortalLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [site, setSite] = useState(null);
  const [logoFailed, setLogoFailed] = useState(false);

  useEffect(() => {
    api.get('/site/settings').then(r => setSite(r.data)).catch(() => {});
  }, []);

  const panelName = user?.role === 'staff' ? 'پنل کارگر' : 'پنل مشتری';

  const handleLogout = () => {
    logout();
    toast.success('خروج موفق');
    navigate('/login');
  };

  return (
    <div className="portal-bg text-ink transition-colors duration-300 flex flex-col">
      <a
        href="#portal-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:right-3 focus:z-[60] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-gold focus:text-[#1f1606] focus:font-bold"
      >
        پرش به محتوای اصلی
      </a>

      <header className="sticky top-0 z-40 portal-header">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-3 min-w-0 group">
            {site?.logo_path && !logoFailed ? (
              <img
                src={`${API}${site.logo_path}?t=${site.logo_updated_at}`}
                alt="لوگو"
                onError={() => setLogoFailed(true)}
                className="w-11 h-11 rounded-full object-cover border-2 border-gold/60 shrink-0 shadow-soft"
              />
            ) : (
              <div className="shrink-0 transition-transform duration-200 group-hover:scale-105">
                <BrandEmblem size={44} />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-ink font-black text-sm leading-tight truncate">میلاد فرفورژه</p>
              <p className="text-gold-text text-xs font-semibold mt-0.5">{panelName}</p>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link to="/catalog" className="hidden sm:inline-flex portal-ghost">
              کاتالوگ
            </Link>
            <p className="hidden md:block text-ink-2 text-sm font-medium truncate max-w-[11rem]">{user?.name}</p>
            <ThemeToggle variant="gold" />
            <button type="button" onClick={handleLogout} className="portal-ghost">
              خروج
            </button>
          </div>
        </div>

        {/* منوی کارگر */}
        {user?.role === 'staff' && (
          <nav className="max-w-5xl mx-auto px-4 pb-3 flex gap-2 overflow-x-auto" aria-label="منوی پنل کارگر">
            {[
              ['/worker', 'پنل من'],
              ['/worker/products', 'محصولات'],
              ['/notes', 'یادداشت‌ها'],
            ].map(([to, label]) => (
              <NavLink
                key={to}
                to={to}
                end
                className={({ isActive }) =>
                  `px-4 py-1.5 rounded-xl text-sm border whitespace-nowrap flex items-center gap-2 transition-all ${
                    isActive ? 'portal-tab-on' : 'portal-tab-off'
                  }`
                }
              >
                {label}
                {to === '/notes' && <NotesBadge />}
              </NavLink>
            ))}
          </nav>
        )}
      </header>

      <main id="portal-main" className="max-w-5xl w-full mx-auto px-4 py-6 flex-1">
        {children}
      </main>

      <footer className="max-w-5xl w-full mx-auto px-4 pb-8 pt-2 text-center">
        <div className="h-px bg-gradient-to-l from-transparent via-gold/45 to-transparent mb-4" />
        <p className="text-ink-muted text-xs leading-relaxed">
          برای سفارش و پیگیری با ما در تماس باشید:{' '}
          <a href="tel:0775355824" dir="ltr" className="text-gold-text font-semibold hover:underline">0775355824</a>
          {' · '}
          <a href="tel:0784938585" dir="ltr" className="text-gold-text font-semibold hover:underline">0784938585</a>
        </p>
      </footer>
    </div>
  );
}
