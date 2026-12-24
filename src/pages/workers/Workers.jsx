import React, { useEffect, useState, useCallback } from 'react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { Modal, PageHeader, Spinner, WorkerBadge, EmptyState, SearchInput, formatAmount, ConfirmModal, JalaliDateSelect } from '../../components/ui';
import useSmartDelete from '../../utils/useSmartDelete';
import { toShamsi, todayISO } from '../../utils/jalali';
import WorkerLedger from '../../components/worker/WorkerLedger';
import WorkerDayEntry from '../../components/worker/WorkerDayEntry';

const WORK_TYPES = {
  daily: 'روزمزد',
  part_time: 'نیمه‌وقت',
  full_time: 'تمام‌وقت',
  contract: 'کانتورات',
  both: 'روزمزد + کانتورات',
};

const CONTRACT_TYPES = [
  { value: 'koura', label: 'کوره' },
  { value: 'qichi', label: 'قیچی' },
  { value: 'joshkari', label: 'جوش‌کاری' },
];

const STATUS_FILTERS = [
  { value: '', label: 'همه' },
  { value: 'active', label: 'فعال' },
  { value: 'inactive', label: 'غیرفعال' },
  { value: 'resigned', label: 'ترک کار' },
];

const makeEmptyForm = () => ({
  worker_code: '', full_name: '', phone: '', address: '',
  start_date: todayISO(), status: 'active', work_type: 'daily',
  hourly_rate: '', daily_rate: '', day_hours: 8, has_lunch: false,
  contract_type: '', contract_rate: '',
});

export default function Workers() {
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(makeEmptyForm);
  const [sel, setSel] = useState(null);
  const [adv, setAdv] = useState({ amount: '', date: todayISO(), note: '', kind: 'advance' });
  const [dayDate, setDayDate] = useState(null);
  const [ledgerKey, setLedgerKey] = useState(0);
  const [att, setAtt] = useState({ date: todayISO(), status: 'present', hours_worked: '' });
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const load = async () => {
    try {
      const r = await api.get('/workers');
      setWorkers(r.data);
    } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const set = useCallback((key, val) => setForm(p => ({ ...p, [key]: val })), []);

  const { requestDelete, confirmTarget, cancelDelete, confirmDelete } = useSmartDelete({
    getUsageUrl: w => `/workers/${w.id}/usage`,
    getDeleteUrl: w => `/workers/${w.id}`,
    onDeleted: load,
  });

  const save = async e => {
    e.preventDefault();
    try {
      if (form.id) {
        await api.put(`/workers/${form.id}`, form);
        toast.success('اطلاعات کارگر بروزرسانی شد');
      } else {
        await api.post('/workers', form);
        toast.success('کارگر اضافه شد');
      }
      setModal(null); setForm(makeEmptyForm()); load();
    } catch (err) { toast.error(err.response?.data?.message || 'خطا'); }
  };

  const saveAdvance = async e => {
    e.preventDefault();
    try {
      await api.post('/workers/advances', { ...adv, worker_id: sel.id });
      toast.success('پرداخت ثبت شد');
      setModal(null); setAdv({ amount: '', date: todayISO(), note: '', kind: 'advance' });
      setLedgerKey(k => k + 1);
    } catch (err) { toast.error(err.response?.data?.message || 'خطا'); }
  };

  const saveAttendance = async e => {
    e.preventDefault();
    try {
      await api.post('/workers/attendance', { ...att, worker_id: sel.id });
      toast.success('حضور ثبت شد');
      setModal(null); setAtt({ date: todayISO(), status: 'present', hours_worked: '' });
    } catch (err) { toast.error(err.response?.data?.message || 'خطا'); }
  };

  const filtered = workers.filter(w => {
    const matchStatus = !statusFilter || w.status === statusFilter;
    const t = q.trim();
    const matchQ = !t || [w.full_name, w.worker_code, w.phone].some(v => String(v || '').includes(t));
    return matchStatus && matchQ;
  });

  if (loading) return <Spinner />;

  return (
    <div className="fade-in">
      <PageHeader
        title="مدیریت کارگران"
        subtitle={`${filtered.length.toLocaleString('fa')} از ${workers.length.toLocaleString('fa')} کارگر`}
        action={
          <button className="btn-primary" onClick={() => { setForm(makeEmptyForm()); setModal('add'); }}>
            + افزودن کارگر
          </button>
        }
      />

      {/* جستجو و فیلتر وضعیت */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-6">
        <SearchInput value={q} onChange={setQ} placeholder="جستجوی نام، کد یا شماره تماس..." className="sm:w-72" />
        <div className="flex gap-2 flex-wrap">
          {STATUS_FILTERS.map(s => (
            <button
              type="button"
              key={s.value}
              onClick={() => setStatusFilter(s.value)}
              className={`filter-chip ${statusFilter === s.value ? 'filter-chip-active' : ''}`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState message={workers.length === 0 ? 'کارگری ثبت نشده' : 'کارگری با این فیلتر یافت نشد'} icon="👷" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map(w => (
            <div key={w.id} className="glass rounded-2xl p-5 hover:border-primary-500/40 hover:-translate-y-0.5 transition-all">
              <div className="flex items-start justify-between gap-2 mb-3.5">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-primary-500/15 border border-primary-500/20 flex items-center justify-center text-accent font-extrabold text-base shrink-0">
                    {w.full_name[0]}
                  </div>
                  <div className="min-w-0">
                    <p className="text-ink font-bold text-sm truncate">{w.full_name}</p>
                    <p className="text-ink-faint text-xs mt-0.5">{w.worker_code}</p>
                  </div>
                </div>
                <WorkerBadge status={w.status} />
              </div>
              <div className="space-y-1.5 text-xs text-ink-muted bg-surface-2/60 border border-line/60 rounded-xl p-3">
                <p>📱 {w.phone || '—'}</p>
                <p>💼 {WORK_TYPES[w.work_type] || w.work_type}</p>
                <p>📅 شروع: {toShamsi(w.start_date)}</p>
                {Number(w.daily_rate) > 0 && <p>💵 {formatAmount(w.daily_rate)} / روز</p>}
                {!!w.has_lunch && <p>🍞 نان چاشت: ۵۰ افغانی</p>}
              </div>
              <div className="flex flex-wrap items-center gap-2 mt-4">
                <button className="btn-primary text-xs px-3 py-1.5" onClick={() => { setSel(w); setDayDate(null); setModal('day'); }}>ثبت کار روز</button>
                <button className="btn-secondary text-xs px-3 py-1.5" onClick={() => { setSel(w); setModal('ledger'); }}>💰 حساب</button>
                <button className="btn-secondary text-xs px-3 py-1.5" onClick={() => { setSel(w); setAdv({ amount: '', date: todayISO(), note: '', kind: 'advance' }); setModal('advance'); }}>پرداخت</button>
                <button className="text-amber-600 dark:text-amber-400 hover:underline text-xs font-semibold px-1.5"
                  onClick={() => {
                    setForm({
                      ...makeEmptyForm(),
                      ...w,
                      phone: w.phone || '',
                      address: w.address || '',
                      hourly_rate: w.hourly_rate ?? '',
                      daily_rate: w.daily_rate ?? '',
                      day_hours: w.day_hours || 8,
                      contract_type: w.contract_type || '',
                      contract_rate: w.contract_rate ?? '',
                      has_lunch: Boolean(w.has_lunch),
                    });
                    setModal('add');
                  }}>
                  تغییر
                </button>
                <button className="text-red-600 dark:text-red-400 hover:underline text-xs font-semibold px-1.5" onClick={() => requestDelete(w)}>حذف</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* مودال افزودن / ویرایش */}
      <Modal open={modal === 'add'} onClose={() => setModal(null)} title={form.id ? `تغییر اطلاعات — ${form.full_name}` : 'افزودن کارگر جدید'} size="lg">
        <form onSubmit={save} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">کد کارگر</label>
              <input className="input-field" value={form.worker_code}
                onChange={e => set('worker_code', e.target.value)} required />
            </div>
            <div>
              <label className="label">نام کامل</label>
              <input className="input-field" value={form.full_name}
                onChange={e => set('full_name', e.target.value)} required />
            </div>
            <div>
              <label className="label">شماره تماس</label>
              <input className="input-field" value={form.phone}
                onChange={e => set('phone', e.target.value)} />
            </div>
            <div>
              <label className="label">تاریخ شروع</label>
              <JalaliDateSelect value={form.start_date} required onChange={val => set('start_date', val)} />
            </div>
            <div>
              <label className="label">نوع کار</label>
              <select className="input-field" value={form.work_type} onChange={e => set('work_type', e.target.value)}>
                {Object.entries(WORK_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div>
              <label className="label">وضعیت</label>
              <select className="input-field" value={form.status} onChange={e => set('status', e.target.value)}>
                <option value="active">فعال</option>
                <option value="inactive">غیرفعال</option>
                <option value="resigned">ترک کار</option>
              </select>
            </div>

            {form.work_type !== 'contract' && (
              <>
                <div>
                  <label className="label">نرخ روزانه (افغانی)</label>
                  <input type="number" className="input-field" value={form.daily_rate}
                    onChange={e => set('daily_rate', e.target.value)} />
                </div>
                <div>
                  <label className="label">نرخ ساعتی (افغانی)</label>
                  <input type="number" className="input-field" value={form.hourly_rate}
                    onChange={e => set('hourly_rate', e.target.value)} />
                </div>
                <div>
                  <label className="label">ساعت‌های یک روز کامل</label>
                  <input type="number" step="0.5" className="input-field" value={form.day_hours}
                    onChange={e => set('day_hours', e.target.value)} />
                </div>
              </>
            )}

            {form.work_type === 'contract' && (
              <>
                <div>
                  <label className="label">نوع کانتورات</label>
                  <select className="input-field" value={form.contract_type} onChange={e => set('contract_type', e.target.value)}>
                    <option value="">انتخاب کنید...</option>
                    {CONTRACT_TYPES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">نرخ فی کیلو (افغانی)</label>
                  <input type="number" className="input-field" value={form.contract_rate}
                    onChange={e => set('contract_rate', e.target.value)} />
                </div>
              </>
            )}
          </div>

          <div>
            <label className="label">آدرس</label>
            <textarea className="input-field" rows={2} value={form.address}
              onChange={e => set('address', e.target.value)} />
          </div>

          <div className="flex items-center gap-3 bg-surface-2/80 border border-line rounded-xl px-4 py-3">
            <input type="checkbox" id="lunch" checked={Boolean(form.has_lunch)}
              onChange={e => set('has_lunch', e.target.checked)} className="w-4 h-4 accent-primary-500" />
            <label htmlFor="lunch" className="text-ink-2 text-sm cursor-pointer">
              🍞 هزینه نان چاشت دارد — <span className="text-accent font-semibold">۵۰ افغانی / روز</span>
            </label>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="submit" className="btn-primary flex-1 justify-center py-2.5">
              {form.id ? 'ذخیره تغییرات' : 'ذخیره'}
            </button>
            <button type="button" className="btn-secondary flex-1 justify-center py-2.5"
              onClick={() => { setModal(null); setForm(makeEmptyForm()); }}>
              انصراف
            </button>
          </div>
        </form>
      </Modal>

      {/* مودال پرداخت */}
      <Modal open={modal === 'advance'} onClose={() => setModal(null)} title={`پرداخت به ${sel?.full_name}`} size="sm">
        <p className="text-ink-muted text-xs mb-4 leading-6">
          هر بار که پول نقد به این کارگر دادید (مساعده یا پرداخت حقوق)، از همین‌جا ثبت کنید.
          مبلغ از مانده‌ی حساب کارگر کم می‌شود و در دفتر حساب همان هفته نمایش داده می‌شود.
        </p>
        <form onSubmit={saveAdvance} className="space-y-4">
          <div>
            <label className="label">نوع</label>
            <select className="input-field" value={adv.kind} onChange={e => setAdv(p => ({ ...p, kind: e.target.value }))}>
              <option value="advance">مساعده (پیش از حقوق)</option>
              <option value="payment">پرداخت حقوق</option>
            </select>
          </div>
          <div>
            <label className="label">مبلغ (افغانی)</label>
            <input type="number" className="input-field" value={adv.amount}
              onChange={e => setAdv(p => ({ ...p, amount: e.target.value }))} required />
          </div>
          <div>
            <label className="label">تاریخ</label>
            <JalaliDateSelect value={adv.date} required onChange={val => setAdv(p => ({ ...p, date: val }))} />
          </div>
          <div>
            <label className="label">توضیحات</label>
            <textarea className="input-field" rows={2} value={adv.note}
              onChange={e => setAdv(p => ({ ...p, note: e.target.value }))} />
          </div>
          <div className="flex gap-3">
            <button type="submit" className="btn-primary flex-1 justify-center py-2.5">ثبت</button>
            <button type="button" className="btn-secondary flex-1 justify-center py-2.5" onClick={() => setModal(null)}>انصراف</button>
          </div>
        </form>
      </Modal>

      {/* ثبت کار روز */}
      <WorkerDayEntry open={modal === 'day'} onClose={() => setModal(null)} worker={sel}
        initialDate={dayDate} onSaved={() => setLedgerKey(k => k + 1)} />

      {/* حساب کارگر */}
      <Modal open={modal === 'ledger'} onClose={() => setModal(null)} title={`حساب ${sel?.full_name}`} size="xl">
        {sel && (
          <WorkerLedger url={`/workers/${sel.id}/ledger`} reloadKey={ledgerKey}
            onEditDay={date => { setDayDate(date); setModal('day'); }} />
        )}
        <div className="flex flex-wrap gap-2 mt-5 pt-4 border-t border-line">
          <button className="btn-primary text-sm" onClick={() => { setDayDate(null); setModal('day'); }}>+ ثبت کار روز</button>
          <button className="btn-secondary text-sm" onClick={() => { setAdv({ amount: '', date: todayISO(), note: '', kind: 'advance' }); setModal('advance'); }}>+ پرداخت</button>
        </div>
      </Modal>

      {/* مودال حضور */}
      <Modal open={modal === 'attendance'} onClose={() => setModal(null)} title={`ثبت حضور — ${sel?.full_name}`} size="sm">
        <p className="text-ink-muted text-xs mb-4 leading-6">
          هر روز که کارگر سر کار حاضر یا غایب بود، از همین‌جا ثبت کنید. این سوابق جمع می‌شوند و در دفتر حساب کارگر نمایش داده می‌شوند.
        </p>
        <form onSubmit={saveAttendance} className="space-y-4">
          <div>
            <label className="label">تاریخ</label>
            <JalaliDateSelect value={att.date} required onChange={val => setAtt(p => ({ ...p, date: val }))} />
          </div>
          <div>
            <label className="label">وضعیت</label>
            <select className="input-field" value={att.status} onChange={e => setAtt(p => ({ ...p, status: e.target.value }))}>
              <option value="present">حاضر</option>
              <option value="absent">غایب</option>
            </select>
          </div>
          <div>
            <label className="label">ساعات کار</label>
            <input type="number" step="0.5" className="input-field" value={att.hours_worked}
              onChange={e => setAtt(p => ({ ...p, hours_worked: e.target.value }))} />
          </div>
          <div className="flex gap-3">
            <button type="submit" className="btn-primary flex-1 justify-center py-2.5">ثبت</button>
            <button type="button" className="btn-secondary flex-1 justify-center py-2.5" onClick={() => setModal(null)}>انصراف</button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={!!confirmTarget}
        onClose={cancelDelete}
        onConfirm={confirmDelete}
        message={confirmTarget?.message || ''}
      />
    </div>
  );
}
