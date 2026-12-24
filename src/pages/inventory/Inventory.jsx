import React, { useEffect, useState } from 'react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { Modal, PageHeader, Spinner, EmptyState, SearchInput, ConfirmModal, JalaliDateSelect } from '../../components/ui';
import { todayISO } from '../../utils/jalali';
import useSmartDelete from '../../utils/useSmartDelete';
import { useAuth } from '../../context/AuthContext';

export default function Inventory() {
  const { isAdmin } = useAuth();
  const [rawMats,  setRawMats]  = useState([]);
  const [prodInv,  setProdInv]  = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [tab,      setTab]      = useState('raw');
  const [q,        setQ]        = useState('');
  const [onlyLow,  setOnlyLow]  = useState(false);
  const [modal,    setModal]    = useState(null);
  const [selMat,   setSelMat]   = useState(null);
  const [logForm,  setLogForm]  = useState({ amount: '', reason: '', date: todayISO() });
  const [addForm,  setAddForm]  = useState({ name: '', stock: '', unit: 'کیلو', min_stock: '' });
  const [editMat,  setEditMat]  = useState(null);
  const [editProdInv, setEditProdInv] = useState(null);

  const load = async () => {
    try {
      const [r, p] = await Promise.all([api.get('/inventory/raw'), api.get('/inventory/products')]);
      setRawMats(r.data); setProdInv(p.data);
    } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const { requestDelete, confirmTarget, cancelDelete, confirmDelete } = useSmartDelete({
    getUsageUrl: m => `/inventory/raw/${m.id}/usage`,
    getDeleteUrl: m => `/inventory/raw/${m.id}`,
    onDeleted: load,
  });

  const saveLog = async e => {
    e.preventDefault();
    const num = Math.abs(parseFloat(logForm.amount));
    if (!num || isNaN(num)) {
      toast.error('مقدار معتبر وارد کنید');
      return;
    }
    const change_amount = modal === 'log' ? num : -num;
    try {
      await api.post('/inventory/raw/log', {
        material_id: selMat.id,
        change_amount,
        reason: logForm.reason,
        date: logForm.date,
      });
      toast.success('موجودی بروزرسانی شد');
      setModal(null); load();
    } catch { toast.error('خطا'); }
  };

  const saveAdd = async e => {
    e.preventDefault();
    try {
      await api.post('/inventory/raw', addForm);
      toast.success('ماده اولیه اضافه شد');
      setModal(null); setAddForm({ name: '', stock: '', unit: 'کیلو', min_stock: '' }); load();
    } catch { toast.error('خطا'); }
  };

  const saveEditMat = async e => {
    e.preventDefault();
    try {
      await api.put(`/inventory/raw/${editMat.id}`, editMat);
      toast.success('ماده اولیه بروزرسانی شد');
      setModal(null); setEditMat(null); load();
    } catch { toast.error('خطا'); }
  };

  const saveProdInv = async e => {
    e.preventDefault();
    try {
      await api.put('/inventory/products', editProdInv);
      toast.success('موجودی محصول بروزرسانی شد');
      setModal(null); setEditProdInv(null); load();
    } catch { toast.error('خطا'); }
  };

  const lowCount = rawMats.filter(m => Number(m.stock) <= Number(m.min_stock)).length;

  const filteredRaw = rawMats.filter(m => {
    const matchLow = !onlyLow || Number(m.stock) <= Number(m.min_stock);
    const t = q.trim();
    const matchQ = !t || String(m.name || '').includes(t);
    return matchLow && matchQ;
  });

  const filteredProd = prodInv.filter(p => {
    const t = q.trim();
    return !t || [p.name, p.product_code, p.category_name].some(v => String(v || '').includes(t));
  });

  const previewStock = selMat && logForm.amount && !isNaN(parseFloat(logForm.amount))
    ? Number(selMat.stock) + (modal === 'log' ? Math.abs(parseFloat(logForm.amount)) : -Math.abs(parseFloat(logForm.amount)))
    : null;

  if (loading) return <Spinner />;

  return (
    <div className="fade-in">
      <PageHeader
        title="انبار"
        subtitle={lowCount > 0 ? `${lowCount.toLocaleString('fa')} قلم ماده اولیه رو به اتمام است` : 'مدیریت مواد اولیه و محصولات آماده'}
        action={
          tab === 'raw' && isAdmin ? (
            <button className="btn-primary" onClick={() => setModal('add')}>+ افزودن ماده اولیه</button>
          ) : null
        }
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div className="flex gap-2 flex-wrap">
          {[['raw', 'مواد اولیه'], ['products', 'محصولات آماده']].map(([k, v]) => (
            <button
              type="button"
              key={k}
              onClick={() => { setTab(k); setQ(''); }}
              className={`filter-chip ${tab === k ? 'filter-chip-active' : ''}`}
            >
              {v}
            </button>
          ))}
          {tab === 'raw' && lowCount > 0 && (
            <button
              type="button"
              onClick={() => setOnlyLow(v => !v)}
              className={`px-3.5 py-2 rounded-xl text-sm font-semibold transition-all border ${
                onlyLow
                  ? 'bg-red-600 text-white border-red-600 shadow-sm'
                  : 'bg-surface text-red-600 dark:text-red-400 border-red-500/30 hover:border-red-500/60'
              }`}
            >
              ⚠️ رو به اتمام ({lowCount.toLocaleString('fa')})
            </button>
          )}
        </div>
        <SearchInput
          value={q}
          onChange={setQ}
          placeholder={tab === 'raw' ? 'جستجوی ماده اولیه...' : 'جستجوی محصول، کد یا دسته...'}
          className="sm:w-64"
        />
      </div>

      {tab === 'raw' && (
        filteredRaw.length === 0 ? (
          <EmptyState message="موادی یافت نشد" icon="🏗️" />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredRaw.map(m => {
              const isLow = Number(m.stock) <= Number(m.min_stock);
              return (
                <div key={m.id} className={`glass rounded-2xl p-5 border ${isLow ? 'border-red-500/45' : ''}`}>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="min-w-0">
                      <p className="text-ink font-bold truncate">{m.name}</p>
                      <p className="text-ink-faint text-xs mt-0.5">حداقل هشدار: {m.min_stock} {m.unit}</p>
                    </div>
                    {isLow && <span className="badge badge-red shrink-0">رو به اتمام</span>}
                  </div>
                  <div className="flex items-end justify-between gap-2">
                    <div>
                      <p className={`text-3xl font-black leading-none ${isLow ? 'text-red-600 dark:text-red-400' : 'text-accent'}`}>
                        {m.stock}
                      </p>
                      <p className="text-ink-muted text-xs mt-1">{m.unit}</p>
                    </div>
                    {isAdmin && (
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <button
                          className="btn-secondary text-xs px-2.5 py-1.5 text-emerald-700 dark:text-emerald-400"
                          onClick={() => { setSelMat(m); setLogForm({ amount: '', reason: 'ورود مواد', date: todayISO() }); setModal('log'); }}
                        >
                          + ورود
                        </button>
                        <button
                          className="btn-secondary text-xs px-2.5 py-1.5 text-red-600 dark:text-red-400"
                          onClick={() => { setSelMat(m); setLogForm({ amount: '', reason: 'مصرف', date: todayISO() }); setModal('log-out'); }}
                        >
                          − مصرف
                        </button>
                      </div>
                    )}
                  </div>
                  {isAdmin && (
                    <div className="flex items-center justify-end gap-3 mt-3 pt-3 border-t border-line/60">
                      <button
                        className="text-amber-600 dark:text-amber-400 hover:underline text-xs font-semibold"
                        onClick={() => { setEditMat({ id: m.id, name: m.name, stock: m.stock, unit: m.unit, min_stock: m.min_stock }); setModal('edit-mat'); }}
                      >
                        تغییر
                      </button>
                      <button
                        className="text-red-600 dark:text-red-400 hover:underline text-xs font-semibold"
                        onClick={() => requestDelete(m)}
                      >
                        حذف
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )
      )}

      {tab === 'products' && (
        filteredProd.length === 0 ? (
          <EmptyState message="محصولی در انبار یافت نشد" icon="📦" />
        ) : (
          <>
            <div className="md:hidden space-y-3">
              {filteredProd.map(p => (
                <div key={p.product_id} className="mobile-data-card">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-ink text-sm truncate">{p.name}</p>
                      <p className="text-ink-faint text-xs mt-0.5">{p.category_name || 'بدون دسته'}</p>
                    </div>
                    <span className="badge badge-blue shrink-0">{p.product_code}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs bg-surface-2/70 rounded-xl px-3 py-2 border border-line/60 tabular-nums">
                    <span>
                      موجودی:{' '}
                      <strong className={`text-sm ${Number(p.quantity) === 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                        {p.quantity} عدد
                      </strong>
                    </span>
                    <span className="text-ink-muted">{p.total_weight ? `${p.total_weight} کیلو` : '—'}</span>
                  </div>
                  {isAdmin && (
                    <button
                      className="btn-secondary text-xs w-full justify-center py-1.5"
                      onClick={() => { setEditProdInv({ ...p }); setModal('edit-prod-inv'); }}
                    >
                      ویرایش موجودی
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="hidden md:block table-wrapper">
              <table className="milad-table">
                <thead>
                  <tr><th>محصول</th><th>دسته‌بندی</th><th>کد</th><th>تعداد موجود</th><th>وزن کل</th>{isAdmin && <th>عملیات</th>}</tr>
                </thead>
                <tbody>
                  {filteredProd.map(p => (
                    <tr key={p.product_id}>
                      <td className="font-semibold text-ink">{p.name}</td>
                      <td className="text-ink-muted">{p.category_name || '—'}</td>
                      <td><span className="badge badge-blue">{p.product_code}</span></td>
                      <td>
                        <span className={`font-extrabold text-base ${Number(p.quantity) === 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                          {p.quantity}
                        </span>
                        <span className="text-ink-faint text-xs mr-1">عدد</span>
                      </td>
                      <td>{p.total_weight ? `${p.total_weight} کیلو` : '—'}</td>
                      {isAdmin && (
                        <td>
                          <button
                            className="text-accent hover:underline text-xs font-semibold whitespace-nowrap"
                            onClick={() => { setEditProdInv({ ...p }); setModal('edit-prod-inv'); }}
                          >
                            ویرایش موجودی
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )
      )}

      {/* مودال ورود/مصرف ماده */}
      <Modal open={modal === 'log' || modal === 'log-out'} onClose={() => setModal(null)}
        title={`${modal === 'log' ? 'ورود مواد' : 'مصرف مواد'} — ${selMat?.name}`} size="sm">
        <form onSubmit={saveLog} className="space-y-4">
          <div>
            <label className="label">مقدار ({selMat?.unit})</label>
            <input
              type="number"
              step="0.001"
              min="0"
              className="input-field"
              placeholder="مثلاً 10"
              value={logForm.amount}
              onChange={e => setLogForm(p => ({ ...p, amount: e.target.value }))}
              required
              autoFocus
            />
            <p className="text-ink-muted text-xs mt-1.5">
              موجودی فعلی: <b className="text-ink">{selMat?.stock} {selMat?.unit}</b>
              {previewStock !== null && (
                <>
                  {' · '}پس از ثبت:{' '}
                  <b className={previewStock < 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'}>
                    {Number(previewStock.toFixed(3))} {selMat?.unit}
                  </b>
                </>
              )}
            </p>
          </div>
          <div>
            <label className="label">دلیل</label>
            <input className="input-field" value={logForm.reason} onChange={e => setLogForm(p => ({ ...p, reason: e.target.value }))} />
          </div>
          <div>
            <label className="label">تاریخ</label>
            <JalaliDateSelect value={logForm.date} required onChange={val => setLogForm(p => ({ ...p, date: val }))} />
          </div>
          <div className="flex gap-3">
            <button type="submit" className="btn-primary flex-1 justify-center py-2.5">ثبت</button>
            <button type="button" className="btn-secondary flex-1 justify-center py-2.5" onClick={() => setModal(null)}>انصراف</button>
          </div>
        </form>
      </Modal>

      {/* مودال افزودن ماده اولیه */}
      <Modal open={modal === 'add'} onClose={() => setModal(null)} title="افزودن ماده اولیه" size="sm">
        <form onSubmit={saveAdd} className="space-y-4">
          <div><label className="label">نام ماده</label><input className="input-field" value={addForm.name} onChange={e => setAddForm(p => ({ ...p, name: e.target.value }))} required /></div>
          <div><label className="label">موجودی اولیه</label><input type="number" step="0.001" className="input-field" value={addForm.stock} onChange={e => setAddForm(p => ({ ...p, stock: e.target.value }))} /></div>
          <div><label className="label">واحد اندازه‌گیری</label>
            <select className="input-field" value={addForm.unit} onChange={e => setAddForm(p => ({ ...p, unit: e.target.value }))}>
              {['کیلو', 'متر', 'لیتر', 'عدد'].map(u => <option key={u}>{u}</option>)}
            </select>
          </div>
          <div><label className="label">حداقل موجودی (هشدار)</label><input type="number" className="input-field" value={addForm.min_stock} onChange={e => setAddForm(p => ({ ...p, min_stock: e.target.value }))} /></div>
          <div className="flex gap-3">
            <button type="submit" className="btn-primary flex-1 justify-center py-2.5">ذخیره</button>
            <button type="button" className="btn-secondary flex-1 justify-center py-2.5" onClick={() => setModal(null)}>انصراف</button>
          </div>
        </form>
      </Modal>

      {/* مودال تغییر ماده اولیه */}
      <Modal open={modal === 'edit-mat'} onClose={() => setModal(null)} title="تغییر ماده اولیه" size="sm">
        {editMat && (
          <form onSubmit={saveEditMat} className="space-y-4">
            <div><label className="label">نام ماده</label>
              <input className="input-field" value={editMat.name} onChange={e => setEditMat(p => ({ ...p, name: e.target.value }))} required /></div>
            <div><label className="label">موجودی فعلی</label>
              <input type="number" step="0.001" className="input-field" value={editMat.stock} onChange={e => setEditMat(p => ({ ...p, stock: e.target.value }))} />
              <p className="text-ink-faint text-xs mt-1 leading-5">برای ورود و مصرف روزمره از دکمه‌های «+ ورود» و «− مصرف» استفاده کنید.</p></div>
            <div><label className="label">واحد اندازه‌گیری</label>
              <select className="input-field" value={editMat.unit} onChange={e => setEditMat(p => ({ ...p, unit: e.target.value }))}>
                {['کیلو', 'متر', 'لیتر', 'عدد'].map(u => <option key={u}>{u}</option>)}
              </select>
            </div>
            <div><label className="label">حداقل موجودی (هشدار)</label>
              <input type="number" className="input-field" value={editMat.min_stock} onChange={e => setEditMat(p => ({ ...p, min_stock: e.target.value }))} /></div>
            <div className="flex gap-3">
              <button type="submit" className="btn-primary flex-1 justify-center py-2.5">ذخیره تغییرات</button>
              <button type="button" className="btn-secondary flex-1 justify-center py-2.5" onClick={() => setModal(null)}>انصراف</button>
            </div>
          </form>
        )}
      </Modal>

      {/* مودال ویرایش موجودی محصول آماده */}
      <Modal open={modal === 'edit-prod-inv'} onClose={() => setModal(null)} title={`ویرایش موجودی — ${editProdInv?.name}`} size="sm">
        {editProdInv && (
          <form onSubmit={saveProdInv} className="space-y-4">
            <p className="text-ink-muted text-xs leading-6">
              هر وقت محصول ساخته یا فروخته شد، تعداد و وزن کل موجودی‌اش را از همین‌جا بروزرسانی کنید.
            </p>
            <div><label className="label">تعداد موجود</label>
              <input type="number" className="input-field" value={editProdInv.quantity}
                onChange={e => setEditProdInv(p => ({ ...p, quantity: e.target.value }))} /></div>
            <div><label className="label">وزن کل (کیلوگرم)</label>
              <input type="number" step="0.001" className="input-field" value={editProdInv.total_weight}
                onChange={e => setEditProdInv(p => ({ ...p, total_weight: e.target.value }))} /></div>
            <div className="flex gap-3">
              <button type="submit" className="btn-primary flex-1 justify-center py-2.5">ذخیره</button>
              <button type="button" className="btn-secondary flex-1 justify-center py-2.5" onClick={() => setModal(null)}>انصراف</button>
            </div>
          </form>
        )}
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
