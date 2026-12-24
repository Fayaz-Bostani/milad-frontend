import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { StatCard, Spinner, formatAmount } from '../components/ui';
import { toShamsi, todayISO, toJalaliParts, fromJalaliParts, jalaliMonthLength, JALALI_MONTHS } from '../utils/jalali';
import api from '../utils/api';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, CartesianGrid } from 'recharts';

const QUICK_LINKS = [
  { to: '/orders',    label: 'سفارشات',     icon: '📋' },
  { to: '/invoices',  label: 'فاکتور فروش', icon: '🧾' },
  { to: '/workers',   label: 'کارگران',     icon: '👷' },
  { to: '/customers', label: 'مشتریان',     icon: '👥' },
  { to: '/inventory', label: 'انبار',       icon: '🏗️' },
  { to: '/finance',   label: 'داشبورد مالی', icon: '💰' },
];

export default function Dashboard() {
  const { user, isAdmin, isStaff } = useAuth();
  const { isDark } = useTheme();
  const [fin,       setFin]       = useState(null);
  const [orders,    setOrders]    = useState([]);
  const [newOrders, setNewOrders] = useState(0);
  const [workers,   setWorkers]   = useState([]);
  const [lowStock,  setLowStock]  = useState([]);
  const [loading,   setLoading]   = useState(true);

  const [jy, jm] = toJalaliParts(todayISO());

  useEffect(() => {
    const load = async () => {
      try {
        const from = fromJalaliParts(jy, jm, 1);
        const to   = fromJalaliParts(jy, jm, jalaliMonthLength(jy, jm));

        const promises = [];
        if (isAdmin) {
          promises.push(
            api.get('/orders?status=registered').then(r => setNewOrders(r.data.length)),
            api.get(`/finance/dashboard?month=${jm}&year=${jy}&from=${from}&to=${to}`).then(r => setFin(r.data)),
            api.get('/inventory/low-stock').then(r => setLowStock(r.data))
          );
        }
        if (isStaff || isAdmin) {
          promises.push(
            api.get('/orders?status=in_progress').then(r => setOrders(r.data)),
            api.get('/workers').then(r => setWorkers(r.data))
          );
        }
        await Promise.allSettled(promises);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [isAdmin, isStaff, jy, jm]);

  if (loading) return <Spinner />;

  const activeWorkers = workers.filter(w => w.status === 'active').length;

  const pieData = fin ? [
    { name: 'مصارف کارخانه', value: Number(fin.total_factory_expenses) || 0, color: '#f97316' },
    { name: 'مصارف خانه',    value: Number(fin.total_home_expenses) || 0,    color: '#8b5cf6' },
    { name: 'سود خالص',      value: Math.max(Number(fin.net_profit) || 0, 0), color: '#10b981' },
  ] : [];
  const hasPie = pieData.some(d => d.value > 0);

  const barData = fin ? (fin.income_by_type || []).map(i => ({
    name: i.type === 'invoice_payment' ? 'بل' : i.type === 'retail' ? 'خرد' : 'متفرقه',
    مبلغ: Number(i.total) || 0,
  })) : [];

  const tooltipStyle = {
    background: isDark ? '#1b2334' : '#ffffff',
    border: `1px solid ${isDark ? '#384662' : '#d6cfc4'}`,
    borderRadius: 12,
    color: isDark ? '#f5f7fb' : '#181613',
    fontFamily: 'Vazirmatn, sans-serif',
    fontSize: 12,
    boxShadow: isDark ? '0 12px 30px rgba(0,0,0,0.45)' : '0 8px 24px rgba(28,25,23,0.12)',
  };
  const axisColor = isDark ? '#94a3b8' : '#70675d';
  const gridColor = isDark ? 'rgba(148,163,184,0.1)' : 'rgba(28,25,23,0.08)';

  return (
    <div className="fade-in space-y-6">
      {/* خوش‌آمد */}
      <div className="relative overflow-hidden glass rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="absolute -top-16 -left-16 w-48 h-48 rounded-full bg-primary-500/10 blur-2xl pointer-events-none" />
        <div className="relative flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center text-3xl shrink-0 shadow-glow-primary">
            {user?.role === 'owner' ? '👑' : user?.role === 'admin' ? '🛡️' : user?.role === 'staff' ? '🔧' : '👤'}
          </div>
          <div>
            <h2 className="text-ink font-black text-lg sm:text-xl">خوش آمدید، {user?.name} 👋</h2>
            <p className="text-ink-muted text-sm mt-0.5">
              {toShamsi(todayISO(), true)} · خلاصه ماه {JALALI_MONTHS[jm - 1]}
            </p>
          </div>
        </div>
        {(isAdmin || isStaff) && (
          <div className="relative flex flex-wrap gap-2">
            <span className="badge badge-green">👷 {activeWorkers.toLocaleString('fa')} کارگر فعال</span>
            <span className="badge badge-orange">⚙️ {orders.length.toLocaleString('fa')} در حال ساخت</span>
            {isAdmin && lowStock.length > 0 && (
              <span className="badge badge-red">⚠️ {lowStock.length.toLocaleString('fa')} کمبود انبار</span>
            )}
          </div>
        )}
      </div>

      {/* سفارش‌های جدید */}
      {isAdmin && newOrders > 0 && (
        <Link
          to="/orders"
          className="glass rounded-2xl p-4 flex items-center justify-between border border-primary-500/40 bg-primary-500/10 hover:border-primary-500 transition-all group"
        >
          <span className="text-ink font-bold text-sm sm:text-base">
            🛒 {newOrders.toLocaleString('fa')} سفارش جدید در انتظار بررسی
          </span>
          <span className="text-accent font-semibold text-sm group-hover:-translate-x-1 transition-transform">
            مشاهده ←
          </span>
        </Link>
      )}

      {/* کارت‌های آماری ادمین */}
      {isAdmin && fin && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="درآمد این ماه"   value={formatAmount(fin.total_income)}           icon="💰" color="green"  />
            <StatCard title="مصارف کارخانه"   value={formatAmount(fin.total_factory_expenses)} icon="🏭" color="orange" />
            <StatCard title="مصارف خانه"      value={formatAmount(fin.total_home_expenses)}    icon="🏠" color="purple" />
            <StatCard title="سود خالص ماه"    value={formatAmount(fin.net_profit)}             icon="📈" color={fin.net_profit >= 0 ? 'green' : 'red'} />
          </div>

          {/* چارت‌ها */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="glass rounded-2xl p-5">
              <h3 className="text-ink font-bold text-sm mb-4">درآمد به تفکیک نوع</h3>
              {barData.length === 0 ? (
                <div className="h-[210px] flex items-center justify-center text-ink-faint text-sm">
                  درآمدی برای این ماه ثبت نشده است
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={210}>
                  <BarChart data={barData}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis dataKey="name" stroke={axisColor} tick={{ fontSize: 12, fill: axisColor }} axisLine={false} tickLine={false} />
                    <YAxis stroke={axisColor} tick={{ fontSize: 10, fill: axisColor }} axisLine={false} tickLine={false} />
                    <Tooltip formatter={v => formatAmount(v)} contentStyle={tooltipStyle} itemStyle={{ color: tooltipStyle.color }} labelStyle={{ color: axisColor, marginBottom: 4 }} />
                    <Bar dataKey="مبلغ" fill="#ea580c" radius={[8, 8, 0, 0]} maxBarSize={56} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="glass rounded-2xl p-5">
              <h3 className="text-ink font-bold text-sm mb-4">توزیع هزینه‌ها و سود</h3>
              {!hasPie ? (
                <div className="h-[210px] flex items-center justify-center text-ink-faint text-sm">
                  داده‌ای برای نمایش نمودار موجود نیست
                </div>
              ) : (
                <>
                  <ResponsiveContainer width="100%" height={190}>
                    <PieChart>
                      <Pie data={pieData} cx="50%" cy="50%" innerRadius={52} outerRadius={80} paddingAngle={3} dataKey="value">
                        {pieData.map((entry, i) => <Cell key={i} fill={entry.color} stroke="none" />)}
                      </Pie>
                      <Tooltip formatter={v => formatAmount(v)} contentStyle={tooltipStyle} itemStyle={{ color: tooltipStyle.color }} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="flex flex-wrap gap-4 justify-center mt-2">
                    {pieData.map((d, i) => (
                      <div key={i} className="flex items-center gap-1.5 text-xs text-ink-muted font-medium">
                        <div className="w-2.5 h-2.5 rounded-full" style={{ background: d.color }} />
                        {d.name}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </>
      )}

      {/* دسترسی سریع */}
      {isAdmin && (
        <div>
          <h3 className="text-ink font-bold text-sm mb-3">دسترسی سریع</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {QUICK_LINKS.map(item => (
              <Link
                key={item.to}
                to={item.to}
                className="glass rounded-2xl p-4 flex flex-col items-center justify-center gap-2 text-center hover:border-primary-500/45 hover:-translate-y-0.5 transition-all"
              >
                <span className="text-2xl">{item.icon}</span>
                <span className="text-ink-2 text-xs font-semibold">{item.label}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* سفارشات در حال ساخت */}
      {(isAdmin || isStaff) && (
        <div className="glass rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-ink font-bold text-sm">سفارشات در حال ساخت</h3>
            <Link to="/orders" className="text-accent text-xs font-semibold hover:underline">مشاهده همه ←</Link>
          </div>
          {orders.length === 0 ? (
            <p className="text-ink-faint text-sm text-center py-6">سفارشی در حال ساخت نیست</p>
          ) : (
            <div className="space-y-2.5">
              {orders.slice(0, 6).map(o => (
                <div key={o.id} className="flex items-center justify-between p-3.5 rounded-xl bg-surface-2/80 border border-line/70 hover:border-line-strong transition-colors">
                  <div>
                    <p className="text-ink text-sm font-bold">{o.order_number}</p>
                    <p className="text-ink-muted text-xs mt-0.5">{o.customer_name}</p>
                  </div>
                  <div className="text-left">
                    <span className="badge badge-orange">در حال ساخت</span>
                    {o.delivery_date && (
                      <p className="text-ink-faint text-xs mt-1">تحویل: {toShamsi(o.delivery_date)}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* هشدار کمبود موجودی */}
      {isAdmin && lowStock.length > 0 && (
        <div className="glass rounded-2xl p-5 border border-red-500/35">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-red-600 dark:text-red-400 font-bold text-sm flex items-center gap-2">
              <span>⚠️</span> مواد اولیه رو به اتمام
            </h3>
            <Link to="/inventory" className="text-red-600 dark:text-red-400 text-xs font-semibold hover:underline">
              مدیریت انبار ←
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {lowStock.map(m => (
              <div key={m.id} className="bg-red-500/10 border border-red-500/20 rounded-xl px-3.5 py-2.5">
                <p className="text-ink text-sm font-semibold">{m.name}</p>
                <p className="text-red-600 dark:text-red-400 text-xs mt-0.5">{m.stock} {m.unit} (حداقل: {m.min_stock})</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
