import React, { useEffect, useState } from 'react';
import api from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { Spinner, SearchInput } from '../../components/ui';
import WorkerLedger from '../../components/worker/WorkerLedger';

const SectionTitle = ({ children, hint }) => (
  <div className="mb-4">
    <h3 className="flex items-center gap-2 text-ink font-bold text-sm">
      <span className="w-1.5 h-4 rounded-full bg-gold" />
      {children}
    </h3>
    {hint && <p className="text-ink-faint text-xs mt-1 mr-3.5">{hint}</p>}
  </div>
);

export default function WorkerHome() {
  const { user } = useAuth();
  const [stock, setStock] = useState(null);
  const [q, setQ] = useState('');

  useEffect(() => {
    api.get('/inventory/products').then(r => setStock(r.data)).catch(() => setStock([]));
  }, []);

  const rows = (stock || []).filter(r => {
    const t = q.trim();
    if (!t) return true;
    return [r.name, r.product_code, r.category_name].some(v => String(v || '').includes(t));
  });

  return (
    <div className="fade-in space-y-6">
      {/* کارت خوش‌آمد */}
      <div className="portal-hero relative overflow-hidden rounded-3xl p-6 sm:p-8">
        <div className="absolute -top-16 -left-16 w-52 h-52 rounded-full bg-gold opacity-[0.12]" />
        <div className="absolute -bottom-20 right-10 w-40 h-40 rounded-full bg-gold opacity-[0.08]" />
        <p className="relative text-gold-text text-sm font-semibold mb-1">خوش آمدید</p>
        <h1 className="relative text-ink text-2xl sm:text-3xl font-black">{user?.name}</h1>
        <p className="relative text-ink-muted text-xs mt-3">حساب کار و پرداخت‌های شما در همین صفحه است</p>
      </div>

      {/* حساب من */}
      <div className="portal-card p-5">
        <SectionTitle>حساب من</SectionTitle>
        <WorkerLedger url="/me/worker/ledger" variant="portal" />
      </div>

      {/* موجودی محصولات آماده */}
      <div className="portal-card p-5">
        <SectionTitle hint="فقط برای دیدن است">موجودی محصولات آماده</SectionTitle>

        {stock === null ? <Spinner /> : stock.length === 0 ? (
          <p className="text-ink-faint text-sm py-6 text-center">محصولی ثبت نشده است.</p>
        ) : (
          <>
            <SearchInput
              value={q}
              onChange={setQ}
              placeholder="جستجوی محصول، کد یا دسته..."
              variant="portal"
              className="mb-4"
            />

            {rows.length === 0 ? (
              <p className="text-ink-faint text-sm py-6 text-center">چیزی پیدا نشد.</p>
            ) : (
              <>
                <div className="sm:hidden space-y-2.5 tabular-nums">
                  {rows.map(r => (
                    <div key={r.product_id} className="rounded-xl border border-gold/25 bg-portal-input/70 p-3.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-ink font-bold text-sm truncate">{r.name}</p>
                        <p className="text-ink-faint text-xs mt-0.5">{r.product_code}{r.category_name ? ` · ${r.category_name}` : ''}</p>
                      </div>
                      <span className={`font-extrabold text-sm px-2.5 py-1 rounded-lg border shrink-0 ${
                        Number(r.quantity) > 0
                          ? 'bg-gold/15 text-gold-text border-gold/30'
                          : 'bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/25'
                      }`}>
                        {r.quantity} عدد
                      </span>
                    </div>
                  ))}
                </div>

                <div className="hidden sm:block overflow-x-auto rounded-xl border border-gold/25 tabular-nums">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="bg-gold/10 text-gold-text text-xs border-b border-gold/20">
                        <th className="text-right font-semibold px-4 py-3">کد</th>
                        <th className="text-right font-semibold px-4 py-3">محصول</th>
                        <th className="text-right font-semibold px-4 py-3">دسته</th>
                        <th className="text-right font-semibold px-4 py-3">تعداد</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map(r => (
                        <tr key={r.product_id} className="border-t border-gold/15 hover:bg-gold/10 transition-colors">
                          <td className="px-4 py-3 text-ink-muted">{r.product_code}</td>
                          <td className="px-4 py-3 text-ink font-semibold">{r.name}</td>
                          <td className="px-4 py-3 text-ink-muted">{r.category_name || '—'}</td>
                          <td className={`px-4 py-3 font-extrabold ${Number(r.quantity) > 0 ? 'text-gold-text' : 'text-red-600 dark:text-red-400'}`}>
                            {r.quantity}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
