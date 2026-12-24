import React, { useEffect, useState } from 'react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { PageHeader, Spinner, StatCard, formatAmount, Modal, ConfirmModal, JalaliDateSelect } from '../../components/ui';
import { toShamsi, todayISO, toJalaliParts, fromJalaliParts, jalaliMonthLength, JALALI_MONTHS } from '../../utils/jalali';

const INCOME_TYPES  = { invoice_payment: 'پرداخت بل', retail: 'فروش خرد', misc: 'متفرقه' };
const FACTORY_TYPES = { raw_material: 'مواد خام', repair: 'ترمیم', equipment: 'خرید وسیله', worker_salary: 'حقوق کارگران', utilities: 'آب، برق، کرایه', misc: 'جانبی' };
const HOME_TYPES    = { household: 'خرید وسایل', children: 'هزینه فرزندان', mother: 'هزینه مادر', personal: 'شخصی پدر', loan_given: 'قرض', deals_events: 'معامله/مراسم', rent: 'کرایه خانه', utilities: 'آب و برق' };

const makeEmptyForm = () => ({ type: '', amount: '', date: todayISO(), description: '' });

export default function Finance() {
  const [jNow] = useState(() => toJalaliParts(todayISO()));
  const [month,   setMonth]   = useState(jNow[1]);
  const [year,    setYear]    = useState(jNow[0]);
  const [dash,    setDash]    = useState(null);
  const [incomes, setIncomes] = useState([]);
  const [factExp, setFactExp] = useState([]);
  const [homeExp, setHomeExp] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab,     setTab]     = useState('income');
  const [modal,   setModal]   = useState(null);
  const [form,    setForm]    = useState(makeEmptyForm);
  const [delTarget, setDelTarget] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const jy = Number(year) || jNow[0];
      const jm = Number(month);
      const from = fromJalaliParts(jy, jm, 1);
      const to   = fromJalaliParts(jy, jm, jalaliMonthLength(jy, jm));
      const [d, inc, fac, hom] = await Promise.all([
        api.get(`/finance/dashboard?month=${jm}&year=${jy}&from=${from}&to=${to}`),
        api.get(`/finance/income?from=${from}&to=${to}`),
        api.get(`/finance/factory-expenses?from=${from}&to=${to}`),
        api.get(`/finance/home-expenses?from=${from}&to=${to}`),
      ]);
      setDash(d.data); setIncomes(inc.data); setFactExp(fac.data); setHomeExp(hom.data);
    } catch (e) {
      console.error(e);
      toast.error('خطا در دریافت گزارش مالی');
    } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [month, year]);

  const save = async e => {
    e.preventDefault();
    try {
      const ep = tab === 'income' ? '/finance/income' : tab === 'factory' ? '/finance/factory-expenses' : '/finance/home-expenses';
      await api.post(ep, { type: form.type, amount: form.amount, date: form.date, description: form.description });
      toast.success('ثبت شد');
      setModal(null); setForm(makeEmptyForm()); load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'خطا در ثبت');
    }
  };

  const confirmDelete = async () => {
    if (!delTarget) return;
    try {
      await api.delete(`${delTarget.ep}/${delTarget.id}`);
      toast.success('حذف شد');
      setDelTarget(null);
      load();
    } catch { toast.error('خطا در حذف'); }
  };

  const typeMap = tab === 'income' ? INCOME_TYPES : tab === 'factory' ? FACTORY_TYPES : HOME_TYPES;
  const rows    = tab === 'income' ? incomes : tab === 'factory' ? factExp : homeExp;
  const delEp   = tab === 'income' ? '/finance/income' : tab === 'factory' ? '/finance/factory-expenses' : '/finance/home-expenses';
  const tabLabel = { income: 'درآمدها', factory: 'مصارف کارخانه', home: 'مصارف خانه' };

  const totalInc = Number(dash?.total_income || 0);
  const totalExp = Number(dash?.total_factory_expenses || 0) + Number(dash?.total_home_expenses || 0);
  const ratioBase = totalInc + totalExp;
  const incPct = ratioBase > 0 ? Math.round((totalInc / ratioBase) * 100) : 0;

  if (loading) return <Spinner />;

  return (
    <div className="fade-in space-y-6">
      <PageHeader
        title="داشبورد مالی"
        subtitle={`گزارش ماه ${JALALI_MONTHS[month - 1]} ${year}`}
        action={
          <div className="flex gap-2">
            <select className="input-field !w-auto" value={month} onChange={e => setMonth(Number(e.target.value))}>
              {JALALI_MONTHS.map((name, i) => <option key={i} value={i + 1}>{name}</option>)}
            </select>
            <select className="input-field !w-auto" value={year} onChange={e => setYear(Number(e.target.value))}>
              {Array.from({ length: 11 }, (_, i) => jNow[0] - 5 + i).map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
        }
      />

      {dash && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="درآمد کل"        value={formatAmount(dash.total_income)}           color="green"  icon="💰" />
            <StatCard title="مصارف کارخانه"   value={formatAmount(dash.total_factory_expenses)} color="orange" icon="🏭" />
            <StatCard title="مصارف خانه"      value={formatAmount(dash.total_home_expenses)}    color="purple" icon="🏠" />
            <StatCard title="سود / ضرر خالص"  value={formatAmount(dash.net_profit)}
              color={dash.net_profit >= 0 ? 'green' : 'red'} icon={dash.net_profit >= 0 ? '📈' : '📉'} />
          </div>

          {ratioBase > 0 && (
            <div className="glass rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs font-semibold mb-2">
                <span className="text-emerald-700 dark:text-emerald-400">درآمد ({incPct}٪)</span>
                <span className="text-orange-700 dark:text-orange-400">مجموع مصارف ({100 - incPct}٪)</span>
              </div>
              <div className="h-3 rounded-full bg-surface-2 overflow-hidden flex border border-line">
                <div className="h-full bg-gradient-to-l from-emerald-500 to-emerald-600 transition-all duration-500" style={{ width: `${incPct}%` }} />
                <div className="h-full bg-gradient-to-l from-orange-500 to-rose-500 transition-all duration-500" style={{ width: `${100 - incPct}%` }} />
              </div>
            </div>
          )}
        </>
      )}

      {/* تب‌ها */}
      <div className="glass rounded-2xl overflow-hidden">
        <div className="flex border-b border-line bg-surface-2/50">
          {Object.entries(tabLabel).map(([k, v]) => (
            <button
              type="button"
              key={k}
              onClick={() => setTab(k)}
              className={`flex-1 py-3.5 text-sm font-semibold transition-all border-b-2 ${
                tab === k
                  ? 'bg-primary-500/10 text-accent border-primary-500'
                  : 'text-ink-muted hover:text-ink border-transparent'
              }`}
            >
              {v}
            </button>
          ))}
        </div>

        <div className="p-4 sm:p-5">
          <div className="flex justify-between items-center mb-4">
            <p className="text-ink-muted text-sm">{rows.length.toLocaleString('fa')} رکورد</p>
            <button className="btn-primary text-sm" onClick={() => { setForm(makeEmptyForm()); setModal('add'); }}>
              + افزودن
            </button>
          </div>

          {rows.length === 0 ? (
            <p className="text-center text-ink-faint py-10 text-sm">رکوردی برای این ماه ثبت نشده</p>
          ) : (
            <div className="space-y-2">
              {rows.map(r => (
                <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 bg-surface-2/70 border border-line/70 rounded-xl px-4 py-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="badge badge-blue shrink-0">{typeMap[r.type] || r.type}</span>
                    <span className="text-ink-2 text-sm truncate">{r.description || '—'}</span>
                  </div>
                  <div className="flex items-center gap-4 shrink-0 mr-auto">
                    <span className="text-ink-faint text-xs">{toShamsi(r.date)}</span>
                    <span className={`font-extrabold text-sm ${tab === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                      {tab === 'income' ? '+' : '−'} {formatAmount(r.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setDelTarget({ ep: delEp, id: r.id, desc: r.description || typeMap[r.type] || 'این رکورد' })}
                      className="text-ink-faint hover:text-red-600 dark:hover:text-red-400 transition-colors text-xs font-semibold"
                    >
                      حذف
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* مودال افزودن */}
      <Modal open={modal === 'add'} onClose={() => setModal(null)} title={`افزودن ${tabLabel[tab]}`} size="sm">
        <form onSubmit={save} className="space-y-4">
          <div>
            <label className="label">نوع</label>
            <select className="input-field" value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value }))} required>
              <option value="">انتخاب کنید...</option>
              {Object.entries(typeMap).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <div>
            <label className="label">مبلغ (افغانی)</label>
            <input type="number" className="input-field" value={form.amount} onChange={e => setForm(p => ({ ...p, amount: e.target.value }))} required />
          </div>
          <div>
            <label className="label">تاریخ</label>
            <JalaliDateSelect value={form.date} required onChange={val => setForm(p => ({ ...p, date: val }))} />
          </div>
          <div>
            <label className="label">توضیحات</label>
            <textarea className="input-field" rows={2} value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} />
          </div>
          <div className="flex gap-3">
            <button type="submit" className="btn-primary flex-1 justify-center py-2.5">ثبت</button>
            <button type="button" className="btn-secondary flex-1 justify-center py-2.5" onClick={() => setModal(null)}>انصراف</button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={!!delTarget}
        onClose={() => setDelTarget(null)}
        onConfirm={confirmDelete}
        message={delTarget ? `آیا از حذف «${delTarget.desc}» مطمئن هستید؟` : ''}
      />
    </div>
  );
}
