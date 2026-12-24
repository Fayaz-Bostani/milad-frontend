import React, { useEffect, useState } from 'react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { Modal, PageHeader, Spinner, OrderBadge, EmptyState, SearchInput, JalaliDateSelect, ConfirmModal } from '../../components/ui';
import useSmartDelete from '../../utils/useSmartDelete';
import { toShamsi, todayISO } from '../../utils/jalali';

const STATUS_OPTIONS = [
  { value: '', label: 'همه' },
  { value: 'registered', label: 'ثبت شده' },
  { value: 'in_progress', label: 'در حال ساخت' },
  { value: 'ready', label: 'آماده تحویل' },
  { value: 'delivered', label: 'تحویل شده' },
  { value: 'cancelled', label: 'لغو شده' },
];

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [q, setQ] = useState('');
  const [modal, setModal] = useState(null);
  const [detail, setDetail] = useState(null);
  const blankForm = () => ({
    order_number: '', bill_number: '', customer_id: '',
    order_date: todayISO(), delivery_date: '', note: '',
    items: [{ description: '', quantity: 1 }],
  });
  const [form, setForm] = useState(blankForm);

  const openAdd = async () => {
    const f = blankForm();
    try { const r = await api.get('/orders/next-number'); f.order_number = r.data.next; } catch (e) {}
    setForm(f); setModal('add');
  };

  const load = async () => {
    try {
      const [o, c] = await Promise.all([
        api.get('/orders' + (filter ? `?status=${filter}` : '')),
        api.get('/customers'),
      ]);
      setOrders(o.data); setCustomers(c.data);
    } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [filter]);

  const { requestDelete, confirmTarget, cancelDelete, confirmDelete } = useSmartDelete({
    getUsageUrl: o => `/orders/${o.id}/usage`,
    getDeleteUrl: o => `/orders/${o.id}`,
    onDeleted: load,
  });

  const openDetail = async o => {
    setModal('detail');
    const r = await api.get(`/orders/${o.id}`);
    setDetail(r.data);
  };

  const changeStatus = async (id, status) => {
    try {
      await api.patch(`/orders/${id}/status`, { status });
      toast.success('وضعیت بروزرسانی شد');
      load();
      if (detail?.order?.id === id) setDetail(p => ({ ...p, order: { ...p.order, status } }));
    } catch { toast.error('خطا'); }
  };

  const addItem = () => setForm(p => ({ ...p, items: [...p.items, { description: '', quantity: 1 }] }));
  const removeItem = i => setForm(p => ({ ...p, items: p.items.filter((_, idx) => idx !== i) }));
  const updateItemDesc = (i, val) => setForm(p => {
    const items = [...p.items]; items[i] = { ...items[i], description: val }; return { ...p, items };
  });
  const updateItemQty = (i, val) => setForm(p => {
    const items = [...p.items]; items[i] = { ...items[i], quantity: val }; return { ...p, items };
  });

  const save = async e => {
    e.preventDefault();
    try {
      await api.post('/orders', form);
      toast.success('سفارش ثبت شد');
      setModal(null); setForm(blankForm()); load();
    } catch (err) { toast.error(err.response?.data?.message || 'خطا'); }
  };

  const filtered = orders.filter(o => {
    const t = q.trim();
    return !t || [o.order_number, o.customer_name, o.bill_number].some(v => String(v || '').includes(t));
  });

  if (loading) return <Spinner />;

  return (
    <div className="fade-in">
      <PageHeader
        title="مدیریت سفارشات"
        subtitle={`${filtered.length.toLocaleString('fa')} از ${orders.length.toLocaleString('fa')} سفارش`}
        action={<button className="btn-primary" onClick={openAdd}>+ سفارش جدید</button>}
      />

      <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3 mb-6">
        <SearchInput value={q} onChange={setQ} placeholder="جستجوی شماره سفارش، مشتری یا شماره بل..." className="lg:w-72" />
        <div className="flex gap-2 flex-wrap">
          {STATUS_OPTIONS.map(s => (
            <button
              type="button"
              key={s.value}
              onClick={() => setFilter(s.value)}
              className={`filter-chip ${filter === s.value ? 'filter-chip-active' : ''}`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState message="سفارشی یافت نشد" icon="📋" />
      ) : (
        <>
          <div className="md:hidden space-y-3">
            {filtered.map(o => (
              <div key={o.id} className="mobile-data-card">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-extrabold text-ink text-sm">{o.order_number}</p>
                      {o.source === 'customer' && <span className="badge badge-blue">🛒 آنلاین</span>}
                    </div>
                    <p className="text-ink-2 text-xs mt-1 font-medium">{o.customer_name}</p>
                  </div>
                  <OrderBadge status={o.status} />
                </div>
                <div className="flex items-center justify-between text-xs text-ink-faint tabular-nums">
                  <span>ثبت: {toShamsi(o.order_date)}</span>
                  <span>تحویل: {o.delivery_date ? toShamsi(o.delivery_date) : '—'}</span>
                </div>
                <div className="flex items-center gap-3 pt-2 border-t border-line/60">
                  <button className="btn-secondary text-xs py-1.5 px-3 flex-1 justify-center" onClick={() => openDetail(o)}>جزئیات</button>
                  <button className="text-red-600 dark:text-red-400 hover:underline text-xs font-semibold px-2" onClick={() => requestDelete(o)}>حذف</button>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block table-wrapper">
            <table className="milad-table">
              <thead>
                <tr>
                  <th>شماره سفارش</th><th>مشتری</th><th>منبع</th><th>تاریخ</th><th>تحویل</th><th>وضعیت</th><th>عملیات</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(o => (
                  <tr key={o.id}>
                    <td className="font-bold text-ink">{o.order_number}</td>
                    <td className="font-medium">{o.customer_name}</td>
                    <td>
                      {o.source === 'customer'
                        ? <span className="badge badge-blue">🛒 آنلاین</span>
                        : <span className="text-ink-faint text-xs">دستی</span>}
                    </td>
                    <td>{toShamsi(o.order_date)}</td>
                    <td>{o.delivery_date ? toShamsi(o.delivery_date) : '—'}</td>
                    <td><OrderBadge status={o.status} /></td>
                    <td>
                      <div className="flex items-center gap-3 whitespace-nowrap">
                        <button className="text-accent hover:underline text-xs font-semibold" onClick={() => openDetail(o)}>جزئیات</button>
                        <button className="text-red-600 dark:text-red-400 hover:underline text-xs font-semibold" onClick={() => requestDelete(o)}>حذف</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* مودال جزئیات */}
      <Modal open={modal === 'detail'} onClose={() => setModal(null)} title="جزئیات سفارش" size="xl">
        {detail && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
              {[
                ['شماره سفارش', detail.order.order_number],
                ['مشتری', detail.order.customer_name],
                ['تاریخ ثبت', toShamsi(detail.order.order_date)],
                ['تاریخ تحویل', detail.order.delivery_date ? toShamsi(detail.order.delivery_date) : '—'],
                ['شماره بل', detail.order.bill_number || '—'],
              ].map(([l, v]) => (
                <div key={l} className="bg-surface-2/80 border border-line rounded-xl p-3">
                  <p className="text-ink-faint text-xs mb-1">{l}</p>
                  <p className="text-ink font-semibold">{v}</p>
                </div>
              ))}
            </div>
            <div>
              <label className="label">تغییر وضعیت</label>
              <div className="flex flex-wrap gap-2">
                {STATUS_OPTIONS.slice(1).map(s => (
                  <button
                    type="button"
                    key={s.value}
                    onClick={() => changeStatus(detail.order.id, s.value)}
                    className={`filter-chip text-xs py-1.5 px-3 ${detail.order.status === s.value ? 'filter-chip-active' : ''}`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
            {detail.order.note && (
              <div className="bg-surface-2/80 border border-line rounded-xl p-3.5">
                <p className="text-ink-faint text-xs mb-1">یادداشت</p>
                <p className="text-ink-2 text-sm leading-6">{detail.order.note}</p>
              </div>
            )}
            {detail.items.length > 0 && (
              <div>
                <h4 className="text-ink font-bold mb-2 text-sm">اقلام سفارش</h4>
                <div className="table-wrapper">
                  <table className="milad-table text-xs">
                    <thead><tr><th>شرح کالا</th><th>تعداد</th></tr></thead>
                    <tbody>
                      {detail.items.map((it, i) => (
                        <tr key={i}>
                          <td>{it.description || '—'}</td>
                          <td className="font-semibold text-ink">{it.quantity}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* مودال سفارش جدید */}
      <Modal open={modal === 'add'} onClose={() => setModal(null)} title="سفارش جدید" size="xl">
        <form onSubmit={save} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">شماره سفارش</label>
              <input className="input-field" value={form.order_number} placeholder="خودکار"
                onChange={e => setForm(p => ({ ...p, order_number: e.target.value }))} />
              <p className="text-ink-faint text-xs mt-1">خودکار پر می‌شود؛ می‌توانید عوضش کنید</p>
            </div>
            <div>
              <label className="label">شماره بل</label>
              <input className="input-field" value={form.bill_number}
                onChange={e => setForm(p => ({ ...p, bill_number: e.target.value }))} />
            </div>
            <div>
              <label className="label">مشتری</label>
              <select className="input-field" value={form.customer_id}
                onChange={e => setForm(p => ({ ...p, customer_id: e.target.value }))} required>
                <option value="">انتخاب مشتری...</option>
                {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label">تاریخ سفارش</label>
              <JalaliDateSelect value={form.order_date} required onChange={val => setForm(p => ({ ...p, order_date: val }))} />
            </div>
            <div className="sm:col-span-2">
              <label className="label">تاریخ تحویل</label>
              <JalaliDateSelect value={form.delivery_date} onChange={val => setForm(p => ({ ...p, delivery_date: val }))} />
            </div>
          </div>

          {/* اقلام */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="label !mb-0">اقلام سفارش</label>
              <button type="button" className="text-accent text-sm font-semibold hover:underline" onClick={addItem}>+ افزودن ردیف</button>
            </div>
            <div className="space-y-2 max-h-56 overflow-y-auto">
              {form.items.map((item, i) => (
                <div key={i} className="flex gap-2 items-center bg-surface-2/70 border border-line rounded-xl p-2">
                  <span className="text-ink-faint text-xs w-5 text-center shrink-0">{i + 1}</span>
                  <input className="input-field text-sm py-2" style={{ flex: 3 }} placeholder="شرح کالا"
                    value={item.description}
                    onChange={e => updateItemDesc(i, e.target.value)} />
                  <input type="text" inputMode="numeric" className="input-field text-sm py-2 text-center" style={{ flex: 1, maxWidth: 96 }} placeholder="تعداد"
                    value={item.quantity}
                    onFocus={e => e.target.select()}
                    onChange={e => updateItemQty(i, e.target.value.replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[^\d]/g, ''))} />
                  {form.items.length > 1 && (
                    <button type="button" onClick={() => removeItem(i)} className="text-red-600 dark:text-red-400 hover:bg-red-500/10 rounded-lg text-xl w-8 h-8 flex items-center justify-center shrink-0">×</button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="label">یادداشت</label>
            <textarea className="input-field" rows={2} value={form.note}
              onChange={e => setForm(p => ({ ...p, note: e.target.value }))} />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="submit" className="btn-primary flex-1 justify-center py-2.5">ثبت سفارش</button>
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
