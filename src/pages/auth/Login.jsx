import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { ThemeToggle, BrandEmblem } from '../../components/ui';

const API = process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:5000';

export default function Login() {
  const { login } = useAuth();
  const navigate  = useNavigate();
  const [form, setForm]         = useState({ email: '', password: '' });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading]   = useState(false);
  const [site, setSite]         = useState(null);
  const [logoFailed, setLogoFailed] = useState(false);

  useEffect(() => {
    api.get('/site/settings').then(r => setSite(r.data)).catch(() => {});
  }, []);

  const handleSubmit = async e => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      toast.success(`خوش آمدید، ${user.name}`);
      navigate(user.role === 'customer' ? '/my-account' : user.role === 'staff' ? '/worker' : '/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'خطا در ورود');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden bg-canvas text-ink transition-colors duration-300">
      {/* پس‌زمینه */}
      <div className="absolute inset-0 forge-pattern opacity-80 pointer-events-none" />
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary-500/10 dark:bg-primary-600/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-amber-500/10 dark:bg-primary-800/15 rounded-full blur-3xl pointer-events-none" />

      {/* نوار بالای صفحه ورود */}
      <div className="absolute top-0 inset-x-0 z-20 flex items-center justify-between px-5 py-4 max-w-6xl mx-auto">
        <Link to="/" className="text-ink-2 hover:text-accent text-sm font-semibold flex items-center gap-1.5 transition-colors">
          <span>→</span> صفحه اصلی
        </Link>
        <ThemeToggle />
      </div>

      {/* کارت لاگین */}
      <div className="relative z-10 w-full max-w-md px-4 py-16 fade-in">
        <div className="glass-dark rounded-3xl p-8">
          {/* لوگو */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center mb-4">
              {site?.logo_path && !logoFailed ? (
                <img
                  src={`${API}${site.logo_path}?t=${site.logo_updated_at}`}
                  alt="لوگو"
                  onError={() => setLogoFailed(true)}
                  className="w-20 h-20 rounded-2xl object-cover border-2 border-primary-500/40 shadow-card pulse-glow"
                />
              ) : (
                <div className="rounded-full pulse-glow">
                  <BrandEmblem size={82} />
                </div>
              )}
            </div>
            <h1 className="text-2xl font-black text-ink">کارخانه میلاد فرفورژه</h1>
            <p className="text-ink-muted text-sm mt-1">ورود به سیستم مدیریت</p>
          </div>

          {/* فرم */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">ایمیل</label>
              <input
                type="email"
                className="input-field"
                placeholder="example@email.com"
                dir="ltr"
                autoComplete="email"
                value={form.email}
                onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="label">رمز عبور</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  className="input-field pl-10"
                  placeholder="••••••••"
                  dir="ltr"
                  autoComplete="current-password"
                  value={form.password}
                  onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass(s => !s)}
                  aria-label={showPass ? 'مخفی کردن رمز' : 'نمایش رمز'}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint hover:text-ink transition-colors"
                >
                  {showPass ? (
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M3 3l18 18" />
                    </svg>
                  ) : (
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full btn-primary justify-center py-3 text-base font-bold mt-2"
            >
              {loading ? 'در حال ورود...' : 'ورود به سیستم'}
            </button>
          </form>

          <div className="mt-6 text-center space-y-2">
            <p className="text-ink-muted text-sm">
              حساب ندارید؟{' '}
              <Link to="/register" className="text-accent hover:underline font-semibold">
                ثبت‌نام کنید
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
