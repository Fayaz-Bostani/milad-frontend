import React, { useEffect, useState, useCallback } from 'react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { Modal, PageHeader, Spinner, EmptyState, SearchInput, formatAmount, ConfirmModal, JalaliDateSelect } from '../../components/ui';
import useSmartDelete from '../../utils/useSmartDelete';
import { toShamsi, todayISO } from '../../utils/jalali';

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDL] = useState(false);
  const [form, setForm] = useState({ customer_code: '', name: '', phone: '', address: '' });
  const [payForm, setPayForm] = useState({ amount: '', date: todayISO(), note: '', invoice_id: '' });
  const [editForm, setEditForm] = useState(null);
  const [q, setQ] = useState('');

  const set = useCallback((key, val) => setForm(p => ({ ...p, [key]: val })), []);

  const load = async () => {
    try {
      const r = await api.get('/customers');
      setCustomers(r.data);
    } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const { requestDelete, confirmTarget, cancelDelete, confirmDelete } = useSmartDelete({
    getUsageUrl: c => `/customers/${c.id}/usage`,
    getDeleteUrl: c => `/customers/${c.id}`,
    onDeleted: load,
  });

  const openDetail = async c => {
    setModal('detail'); setDL(true);
    try { const r = await api.get(`/customers/${c.id}`); setDetail(r.data); }
    finally { setDL(false); }
  };

  const save = async e => {
    e.preventDefault();
    try {
      await api.post('/customers', form);
      toast.success('مشتری اضافه شد');
      setModal(null); setForm({ customer_code: '', name: '', phone: '', address: '' }); load();
    } catch (err) { toast.error(err.response?.data?.message || 'خطا'); }
  };

  const savePay = async e => {
    e.preventDefault();
    try {
      await api.post('/customers/payments', { ...payForm, customer_id: detail.customer.id });
      toast.success('پرداخت ثبت شد');
      setModal(null); setPayForm({ amount: '', date: todayISO(), note: '', invoice_id: '' });
      openDetail(detail.customer);
    } catch (err) { toast.error(err.response?.data?.message || 'خطا'); }
  };

  const saveEdit = async e => {
    e.preventDefault();
    try {
      await api.put(`/customers/${editForm.id}`, editForm);
      toast.success('اطلاعات مشتری بروزرسانی شد');
      setModal(null); setEditForm(null); load();
    } catch (err) { toast.error(err.response?.data?.message || 'خطا'); }
  };

  const filtered = customers.filter(c => {
    const t = q.trim();
    return !t || [c.name, c.customer_code, c.phone, c.address].some(v => String(v || '').includes(t));
  });

  if (loading) return <Spinner />;

  return (
    <div className="fade-in">
      <PageHeader
        title="مدیریت مشتریان"
        subtitle={`${filtered.length.toLocaleString('fa')} از ${customers.length.toLocaleString('fa')} مشتری`}
        action={
          <button className="btn-primary" onClick={() => { setForm({ customer_code: '', name: '', phone: '', address: '' }); setModal('add'); }}>
            + افزودن مشتری
          </button>
        }
      />

      <div className="mb-5">
        <SearchInput value={q} onChange={setQ} placeholder="جستجوی نام، کد، شماره تماس یا آدرس..." className="sm:max-w-sm" />
      </div>

      {filtered.length === 0 ? (
        <EmptyState message={customers.length === 0 ? 'مشتری‌ای ثبت نشده' : 'مشتری‌ای با این جستجو یافت نشد'} icon="👥" />
      ) : (
        <>
          <div className="md:hidden space-y-3">
            {filtered.map(c => (
              <div key={c.id} className="mobile-data-card">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-ink font-bold text-sm truncate">{c.name}</p>
                    <p className="text-ink-faint text-xs mt-0.5" dir="ltr">{c.phone || 'بدون شماره'}</p>
                  </div>
                  <span className="badge badge-blue shrink-0">{c.customer_code}</span>
                </div>
                {c.address && <p className="text-ink-muted text-xs leading-5 line-clamp-2">{c.address}</p>}
                <div className="flex items-center gap-3 pt-2 border-t border-line/60">
                  <button className="btn-secondary text-xs py-1.5 px-3 flex-1 justify-center" onClick={() => openDetail(c)}>پرونده</button>
                  <button
                    className="text-amber-600 dark:text-amber-400 hover:underline text-xs font-semibold px-2"
                    onClick={() => { setEditForm({ id: c.id, customer_code: c.customer_code, name: c.name, phone: c.phone || '', address: c.address || '' }); setModal('edit'); }}
                  >
                    تغییر
                  </button>
                  <button className="text-red-600 dark:text-red-400 hover:underline text-xs font-semibold px-2" onClick={() => requestDelete(c)}>حذف</button>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block table-wrapper">
            <table className="milad-table">
              <thead>
                <tr><th>کد</th><th>نام مشتری</th><th>تماس</th><th>آدرس</th><th>عملیات</th></tr>
              </thead>
              <tbody>
                {filtered.map(c => (
                  <tr key={c.id}>
                    <td><span className="badge badge-blue">{c.customer_code}</span></td>
                    <td className="font-semibold text-ink">{c.name}</td>
                    <td dir="ltr" className="text-right">{c.phone || '—'}</td>
                    <td className="max-w-xs truncate text-ink-muted">{c.address || '—'}</td>
                    <td>
                      <div className="flex items-center gap-3 whitespace-nowrap">
                        <button className="text-accent hover:underline text-xs font-semibold" onClick={() => openDetail(c)}>مشاهده پرونده</button>
                        <button className="text-amber-600 dark:text-amber-400 hover:underline text-xs font-semibold"
                          onClick={() => { setEditForm({ id: c.id, customer_code: c.customer_code, name: c.name, phone: c.phone || '', address: c.address || '' }); setModal('edit'); }}>
                          تغییر
                        </button>
                        <button className="text-red-600 dark:text-red-400 hover:underline text-xs font-semibold" onClick={() => requestDelete(c)}>حذف</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* مودال افزودن */}
      <Modal open={modal === 'add'} onClose={() => setModal(null)} title="افزودن مشتری جدید">
        <form onSubmit={save} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div><label className="label">کد مشتری</label>
              <input className="input-field" value={form.customer_code}
                onChange={e => set('customer_code', e.target.value)} required /></div>
            <div><label className="label">نام مشتری</label>
              <input className="input-field" value={form.name}
                onChange={e => set('name', e.target.value)} required /></div>
            <div className="sm:col-span-2"><label className="label">شماره تماس</label>
              <input className="input-field" value={form.phone}
                onChange={e => set('phone', e.target.value)} /></div>
          </div>
          <div><label className="label">آدرس</label>
            <textarea className="input-field" rows={2} value={form.address}
              onChange={e => set('address', e.target.value)} /></div>
          <div className="flex gap-3 pt-2">
            <button type="submit" className="btn-primary flex-1 justify-center py-2.5">ذخیره</button>
            <button type="button" className="btn-secondary flex-1 justify-center py-2.5" onClick={() => setModal(null)}>انصراف</button>
          </div>
        </form>
      </Modal>

      {/* مودال تغییر */}
      <Modal open={modal === 'edit'} onClose={() => setModal(null)} title="تغییر اطلاعات مشتری">
        {editForm && (
          <form onSubmit={saveEdit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div><label className="label">کد مشتری</label>
                <input className="input-field" value={editForm.customer_code}
                  onChange={e => setEditForm(p => ({ ...p, customer_code: e.target.value }))} required /></div>
              <div><label className="label">نام مشتری</label>
                <input className="input-field" value={editForm.name}
                  onChange={e => setEditForm(p => ({ ...p, name: e.target.value }))} required /></div>
              <div className="sm:col-span-2"><label className="label">شماره تماس</label>
                <input className="input-field" value={editForm.phone}
                  onChange={e => setEditForm(p => ({ ...p, phone: e.target.value }))} /></div>
            </div>
            <div><label className="label">آدرس</label>
              <textarea className="input-field" rows={2} value={editForm.address}
                onChange={e => setEditForm(p => ({ ...p, address: e.target.value }))} /></div>
            <div className="flex gap-3 pt-2">
              <button type="submit" className="btn-primary flex-1 justify-center py-2.5">ذخیره تغییرات</button>
              <button type="button" className="btn-secondary flex-1 justify-center py-2.5" onClick={() => setModal(null)}>انصراف</button>
            </div>
          </form>
        )}
      </Modal>

      {/* مودال پرونده مشتری */}
      <Modal open={modal === 'detail'} onClose={() => setModal(null)} title={`پرونده${detail ? ' — ' + detail.customer.name : ''}`} size="xl">
        {detailLoading ? <Spinner /> : detail && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'مجموع خریدها', value: detail.financial.total_purchases, color: 'text-sky-600 dark:text-sky-400' },
                { label: 'مجموع پرداخت‌ها', value: detail.financial.total_paid, color: 'text-emerald-600 dark:text-emerald-400' },
                { label: detail.financial.balance > 0 ? 'بدهی' : 'طلب', value: Math.abs(detail.financial.balance), color: detail.financial.balance > 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400' },
              ].map((s, i) => (
                <div key={i} className="bg-surface-2/80 border border-line rounded-xl p-3.5 text-center">
                  <p className="text-ink-muted text-xs mb-1">{s.label}</p>
                  <p className={`font-extrabold text-sm ${s.color}`}>{formatAmount(s.value)}</p>
                </div>
              ))}
              <div className="flex items-center justify-center">
                <button className="btn-primary text-xs px-3 py-2.5 w-full justify-center" onClick={() => { setPayForm({ amount: '', date: todayISO(), note: '', invoice_id: '' }); setModal('pay'); }}>
                  + ثبت پرداخت
                </button>
              </div>
            </div>

            <div>
              <h4 className="text-ink font-bold mb-2 text-sm">فاکتورها</h4>
              {detail.invoices.length === 0 ? <p className="text-ink-faint text-sm">فاکتوری ندارد</p> : (
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {detail.invoices.map(inv => (
                    <div key={inv.id} className="flex items-center justify-between bg-surface-2/70 border border-line/60 rounded-xl px-3.5 py-2.5 text-sm">
                      <span className="text-ink-2 font-medium">بل #{inv.bill_number}</span>
                      <span className="text-ink-faint text-xs">{toShamsi(inv.date)}</span>
                      <span className="text-ink font-bold">{formatAmount(inv.total_amount)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h4 className="text-ink font-bold mb-2 text-sm">تاریخچه پرداخت‌ها</h4>
              {detail.payments.length === 0 ? <p className="text-ink-faint text-sm">پرداختی ثبت نشده</p> : (
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {detail.payments.map(p => (
                    <div key={p.id} className="flex items-center justify-between bg-surface-2/70 border border-line/60 rounded-xl px-3.5 py-2.5 text-sm">
                      <span className="text-ink-2">{toShamsi(p.date)}</span>
                      <span className="text-ink-faint text-xs">{p.note || '—'}</span>
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold">{formatAmount(p.amount)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* مودال پرداخت */}
      <Modal open={modal === 'pay'} onClose={() => setModal('detail')} title="ثبت پرداخت" size="sm">
        <form onSubmit={savePay} className="space-y-4">
          <div><label className="label">مبلغ (افغانی)</label>
            <input type="number" className="input-field" value={payForm.amount}
              onChange={e => setPayForm(p => ({ ...p, amount: e.target.value }))} required /></div>
          <div><label className="label">تاریخ</label>
            <JalaliDateSelect value={payForm.date} required onChange={val => setPayForm(p => ({ ...p, date: val }))} /></div>
          <div><label className="label">شماره بل (اختیاری)</label>
            <input className="input-field" value={payForm.invoice_id}
              onChange={e => setPayForm(p => ({ ...p, invoice_id: e.target.value }))} /></div>
          <div><label className="label">توضیحات</label>
            <textarea className="input-field" rows={2} value={payForm.note}
              onChange={e => setPayForm(p => ({ ...p, note: e.target.value }))} /></div>
          <div className="flex gap-3">
            <button type="submit" className="btn-primary flex-1 justify-center py-2.5">ثبت پرداخت</button>
            <button type="button" className="btn-secondary flex-1 justify-center py-2.5" onClick={() => setModal('detail')}>انصراف</button>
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
