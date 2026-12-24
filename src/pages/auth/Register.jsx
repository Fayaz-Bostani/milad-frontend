import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { ThemeToggle, BrandEmblem } from '../../components/ui';

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'customer' });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async e => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/auth/register', form);
      toast.success('ثبت‌نام موفق! منتظر تأیید ادمین باشید.');
      navigate('/login');
    } catch (err) {
      toast.error(err.response?.data?.message || 'خطا در ثبت‌نام');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden bg-canvas text-ink transition-colors duration-300">
      <div className="absolute inset-0 forge-pattern opacity-80 pointer-events-none" />
      <div className="absolute top-1/3 right-1/3 w-96 h-96 bg-primary-500/10 dark:bg-primary-600/15 rounded-full blur-3xl pointer-events-none" />

      <div className="absolute top-0 inset-x-0 z-20 flex items-center justify-between px-5 py-4 max-w-6xl mx-auto">
        <Link to="/" className="text-ink-2 hover:text-accent text-sm font-semibold flex items-center gap-1.5 transition-colors">
          <span>→</span> صفحه اصلی
        </Link>
        <ThemeToggle />
      </div>

      <div className="relative z-10 w-full max-w-md px-4 py-16 fade-in">
        <div className="glass-dark rounded-3xl p-8">
          <div className="text-center mb-7">
            <div className="inline-flex items-center justify-center mb-4">
              <BrandEmblem size={68} className="rounded-full shadow-card" />
            </div>
            <h1 className="text-2xl font-black text-ink">ثبت‌نام</h1>
            <p className="text-ink-muted text-sm mt-1">کارخانه میلاد فرفورژه</p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">نام کامل</label>
              <input className="input-field" placeholder="نام و نام خانوادگی" autoComplete="name" value={form.name}
                onChange={e => setForm(p => ({ ...p, name: e.target.value }))} required />
            </div>
            <div>
              <label className="label">ایمیل</label>
              <input type="email" className="input-field" placeholder="example@email.com" dir="ltr" autoComplete="email" value={form.email}
                onChange={e => setForm(p => ({ ...p, email: e.target.value }))} required />
            </div>
            <div>
              <label className="label">رمز عبور</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  className="input-field pl-10"
                  placeholder="حداقل ۸ کاراکتر"
                  dir="ltr"
                  autoComplete="new-password"
                  minLength={8}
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
            <div>
              <label className="label">نوع کاربر</label>
              <select className="input-field" value={form.role}
                onChange={e => setForm(p => ({ ...p, role: e.target.value }))}>
                <option value="customer">مشتری</option>
                <option value="staff">کارگر کارخانه</option>
              </select>
            </div>
            <button type="submit" disabled={loading} className="w-full btn-primary justify-center py-3 text-base font-bold mt-2">
              {loading ? 'در حال ثبت‌نام...' : 'ثبت‌نام'}
            </button>
          </form>
          <div className="mt-6 text-center">
            <p className="text-ink-muted text-sm">
              حساب دارید؟{' '}
              <Link to="/login" className="text-accent hover:underline font-semibold">وارد شوید</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
