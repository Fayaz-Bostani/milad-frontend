import React, { useEffect, useState } from 'react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { Modal, PageHeader, Spinner, EmptyState, SearchInput, ConfirmModal } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';

const API = process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:5000';

export default function Products() {
  const { isAdmin } = useAuth();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [selCat, setSelCat] = useState('');
  const [q, setQ] = useState('');
  const [selProduct, setSelProduct] = useState(null);
  const [form, setForm] = useState({ product_code: '', name: '', category_id: '', weight: '', height: '', width: '', description: '', note: '', is_custom: false });
  const [imgFile, setImgFile] = useState(null);
  const [imgPreview, setImgPreview] = useState(null);
  const [editForm, setEditForm] = useState(null);
  const [editImgFile, setEditImgFile] = useState(null);
  const [editImgPreview, setEditImgPreview] = useState(null);
  const [toDelete, setToDelete] = useState(null);

  const load = async () => {
    try {
      const [p, c] = await Promise.all([api.get('/products'), api.get('/products/categories')]);
      setProducts(p.data); setCategories(c.data);
    } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  useEffect(() => () => { if (imgPreview) URL.revokeObjectURL(imgPreview); }, [imgPreview]);
  useEffect(() => () => { if (editImgPreview) URL.revokeObjectURL(editImgPreview); }, [editImgPreview]);

  const handleImg = e => {
    const f = e.target.files?.[0];
    if (!f) return;
    setImgFile(f);
    setImgPreview(URL.createObjectURL(f));
  };

  const handleEditImg = e => {
    const f = e.target.files?.[0];
    if (!f) return;
    setEditImgFile(f);
    setEditImgPreview(URL.createObjectURL(f));
  };

  const save = async e => {
    e.preventDefault();
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (imgFile) fd.append('image', imgFile);
      await api.post('/products', fd);
      toast.success('محصول اضافه شد');
      setModal(null); setImgFile(null); setImgPreview(null);
      setForm({ product_code: '', name: '', category_id: '', weight: '', height: '', width: '', description: '', note: '', is_custom: false });
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'خطا'); }
  };

  const openEdit = p => {
    setEditForm({
      id: p.id, name: p.name, category_id: p.category_id || '',
      weight: p.weight ? parseFloat(p.weight) : '', height: p.height || '', width: p.width || '',
      description: p.description || '', note: p.note || '',
      is_custom: !!p.is_custom, is_active: 1, image_path: p.image_path || '',
    });
    setEditImgFile(null);
    setEditImgPreview(null);
    setModal('edit');
  };

  const saveEdit = async e => {
    e.preventDefault();
    try {
      const fd = new FormData();
      Object.entries(editForm).forEach(([k, v]) => {
        if (k !== 'id' && k !== 'image_path') fd.append(k, v);
      });
      if (editImgFile) fd.append('image', editImgFile);
      await api.put(`/products/${editForm.id}`, fd);
      toast.success('محصول بروزرسانی شد');
      setModal(null); setEditForm(null); setEditImgFile(null); setEditImgPreview(null);
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'خطا'); }
  };

  const confirmDelete = async () => {
    try {
      await api.delete(`/products/${toDelete.id}`);
      toast.success('محصول حذف شد');
      setToDelete(null); setModal(null); load();
    } catch (err) { toast.error(err.response?.data?.message || 'خطا در حذف'); }
  };

  const filtered = products.filter(p => {
    const matchCat = !selCat || String(p.category_id) === selCat;
    const t = q.trim();
    const matchQ = !t || [p.name, p.product_code, p.category_name].some(v => String(v || '').includes(t));
    return matchCat && matchQ;
  });

  if (loading) return <Spinner />;

  return (
    <div className="fade-in">
      <PageHeader
        title="کاتالوگ محصولات"
        subtitle={`${filtered.length.toLocaleString('fa')} از ${products.length.toLocaleString('fa')} محصول`}
        action={isAdmin && <button className="btn-primary" onClick={() => setModal('add')}>+ محصول جدید</button>}
      />

      {/* جستجو و فیلتر دسته‌بندی */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3 mb-6">
        <SearchInput value={q} onChange={setQ} placeholder="جستجوی نام، کد یا دسته..." className="lg:w-72" />
        <div className="flex gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setSelCat('')}
            className={`filter-chip ${!selCat ? 'filter-chip-active' : ''}`}
          >
            همه محصولات
          </button>
          {categories.map(c => (
            <button
              type="button"
              key={c.id}
              onClick={() => setSelCat(String(c.id))}
              className={`filter-chip ${selCat === String(c.id) ? 'filter-chip-active' : ''}`}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState message="محصولی یافت نشد" icon="📦" />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filtered.map(p => (
            <div
              key={p.id}
              className="glass rounded-2xl overflow-hidden hover:border-primary-500/45 transition-all duration-300 cursor-pointer group hover:-translate-y-1"
              onClick={() => { setSelProduct(p); setModal('view'); }}
            >
              <div className="aspect-[4/3] bg-surface-2 overflow-hidden relative">
                {p.image_path ? (
                  <img
                    src={`${API}${p.image_path}`}
                    alt={p.name}
                    loading="lazy"
                    className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center">
                    <span className="text-5xl text-ink-faint mb-2">🔩</span>
                    <span className="text-ink-faint text-xs">بدون عکس</span>
                  </div>
                )}
                <div className="absolute top-2.5 right-2.5">
                  <span className="badge badge-orange shadow-sm backdrop-blur-sm">{p.category_name}</span>
                </div>
                {!!p.is_custom && (
                  <div className="absolute top-2.5 left-2.5">
                    <span className="badge badge-blue shadow-sm backdrop-blur-sm">سفارشی</span>
                  </div>
                )}
              </div>

              <div className="p-4">
                <h3 className="text-ink font-bold text-base mb-1 leading-tight">{p.name}</h3>
                <p className="text-ink-faint text-xs mb-3 font-mono">{p.product_code}</p>

                <div className="grid grid-cols-3 gap-2 mb-3">
                  {p.weight && (
                    <div className="bg-surface-2 border border-line/60 rounded-xl p-2 text-center">
                      <p className="text-accent font-extrabold text-sm">{parseFloat(p.weight)}</p>
                      <p className="text-ink-faint text-[11px]">کیلو</p>
                    </div>
                  )}
                  {p.height && (
                    <div className="bg-surface-2 border border-line/60 rounded-xl p-2 text-center">
                      <p className="text-sky-600 dark:text-sky-400 font-extrabold text-sm">{p.height}</p>
                      <p className="text-ink-faint text-[11px]">ارتفاع</p>
                    </div>
                  )}
                  {p.width && (
                    <div className="bg-surface-2 border border-line/60 rounded-xl p-2 text-center">
                      <p className="text-emerald-600 dark:text-emerald-400 font-extrabold text-sm">{p.width}</p>
                      <p className="text-ink-faint text-[11px]">عرض</p>
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-end">
                  <span className="text-accent text-xs font-semibold">جزئیات ←</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* مودال جزئیات */}
      <Modal open={modal === 'view'} onClose={() => setModal(null)} title="جزئیات محصول" size="lg">
        {selProduct && (
          <div className="space-y-4">
            {selProduct.image_path && (
              <img src={`${API}${selProduct.image_path}`} alt={selProduct.name}
                className="w-full h-56 object-contain rounded-2xl bg-surface-2 border border-line" />
            )}
            <div>
              <h2 className="text-ink font-black text-xl">{selProduct.name}</h2>
              <p className="text-ink-faint text-sm font-mono mt-0.5">{selProduct.product_code}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                ['دسته‌بندی', selProduct.category_name],
                ['وزن', selProduct.weight ? `${parseFloat(selProduct.weight)} کیلو` : '—'],
                ['ارتفاع', selProduct.height ? `${selProduct.height} سانتی‌متر` : '—'],
                ['عرض', selProduct.width ? `${selProduct.width} سانتی‌متر` : '—'],
              ].map(([l, v]) => (
                <div key={l} className="bg-surface-2/80 border border-line rounded-xl p-3">
                  <p className="text-ink-faint text-xs mb-1">{l}</p>
                  <p className="text-ink font-semibold text-sm">{v}</p>
                </div>
              ))}
            </div>
            {selProduct.description && (
              <div className="bg-surface-2/80 border border-line rounded-xl p-3.5">
                <p className="text-ink-faint text-xs mb-1">توضیحات</p>
                <p className="text-ink-2 text-sm leading-7">{selProduct.description}</p>
              </div>
            )}
            {isAdmin && selProduct.note && (
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3.5">
                <p className="text-amber-700 dark:text-amber-400 text-xs font-semibold mb-1">یادداشت (فقط برای مدیر)</p>
                <p className="text-ink-2 text-sm leading-7 whitespace-pre-line">{selProduct.note}</p>
              </div>
            )}
            {isAdmin && (
              <div className="flex gap-3 pt-2">
                <button className="btn-secondary flex-1 justify-center py-2.5" onClick={() => openEdit(selProduct)}>ویرایش</button>
                <button className="btn-danger flex-1 justify-center py-2.5" onClick={() => setToDelete(selProduct)}>حذف محصول</button>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* مودال ویرایش */}
      <Modal open={modal === 'edit'} onClose={() => setModal(null)} title="ویرایش محصول" size="lg">
        {editForm && (
          <form onSubmit={saveEdit} className="space-y-4">
            <div className="flex gap-4 items-center">
              <label
                className="w-24 h-24 rounded-2xl bg-surface-2 flex items-center justify-center overflow-hidden shrink-0 border-2 border-dashed border-line-strong hover:border-primary-500 transition-colors cursor-pointer"
                title="تغییر عکس محصول"
              >
                <input type="file" accept="image/*" className="hidden" onChange={handleEditImg} />
                {editImgPreview ? (
                  <img src={editImgPreview} alt="" className="w-full h-full object-contain" />
                ) : editForm.image_path ? (
                  <img src={`${API}${editForm.image_path}`} alt="" className="w-full h-full object-contain" />
                ) : (
                  <span className="text-3xl text-ink-faint">📷</span>
                )}
              </label>
              <div className="text-xs text-ink-muted leading-6">
                <p className="font-semibold text-ink-2 mb-0.5">تصویر محصول</p>
                <p>برای جایگزین کردن عکس، روی کادر کلیک کنید (اختیاری).</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div><label className="label">نام محصول</label>
                <input className="input-field" value={editForm.name}
                  onChange={e => setEditForm(p => ({ ...p, name: e.target.value }))} required /></div>
              <div><label className="label">دسته‌بندی</label>
                <select className="input-field" value={editForm.category_id}
                  onChange={e => setEditForm(p => ({ ...p, category_id: e.target.value }))} required>
                  <option value="">انتخاب...</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div><label className="label">وزن (کیلوگرم)</label>
                <input type="number" step="0.001" className="input-field" value={editForm.weight}
                  onChange={e => setEditForm(p => ({ ...p, weight: e.target.value }))} /></div>
              <div><label className="label">ارتفاع (سانتی‌متر)</label>
                <input type="number" className="input-field" value={editForm.height}
                  onChange={e => setEditForm(p => ({ ...p, height: e.target.value }))} /></div>
              <div><label className="label">عرض (سانتی‌متر)</label>
                <input type="number" className="input-field" value={editForm.width}
                  onChange={e => setEditForm(p => ({ ...p, width: e.target.value }))} /></div>
              <div className="flex items-center gap-2 sm:mt-7">
                <input type="checkbox" id="edit-custom" checked={editForm.is_custom}
                  onChange={e => setEditForm(p => ({ ...p, is_custom: e.target.checked }))} className="w-4 h-4 accent-primary-500" />
                <label htmlFor="edit-custom" className="text-ink-2 text-sm cursor-pointer">محصول سفارشی</label>
              </div>
            </div>
            <div><label className="label">توضیحات</label>
              <textarea className="input-field" rows={3} value={editForm.description}
                onChange={e => setEditForm(p => ({ ...p, description: e.target.value }))} /></div>
            <div><label className="label">یادداشت <span className="text-ink-faint text-xs">(فقط مدیر می‌بیند)</span></label>
              <textarea className="input-field" rows={2} value={editForm.note}
                onChange={e => setEditForm(p => ({ ...p, note: e.target.value }))} /></div>
            <div className="flex gap-3 pt-2">
              <button type="submit" className="btn-primary flex-1 justify-center py-2.5">ذخیره تغییرات</button>
              <button type="button" className="btn-secondary flex-1 justify-center py-2.5" onClick={() => setModal('view')}>انصراف</button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmModal
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        message={toDelete ? `آیا از حذف محصول «${toDelete.name}» مطمئن هستید؟` : ''}
      />

      {/* مودال افزودن */}
      <Modal open={modal === 'add'} onClose={() => setModal(null)} title="افزودن محصول جدید" size="lg">
        <form onSubmit={save} className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-4 items-start">
            <label
              className="w-24 h-24 rounded-2xl bg-surface-2 flex items-center justify-center overflow-hidden shrink-0 border-2 border-dashed border-line-strong hover:border-primary-500 transition-colors cursor-pointer"
            >
              <input type="file" accept="image/*" className="hidden" onChange={handleImg} />
              {imgPreview
                ? <img src={imgPreview} alt="" className="w-full h-full object-contain" />
                : <span className="text-3xl text-ink-faint">📷</span>}
            </label>
            <div className="flex-1 w-full">
              <p className="text-ink-faint text-xs mb-3">برای آپلود عکس روی کادر کلیک کنید (اختیاری)</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div><label className="label">کد محصول</label>
                  <input className="input-field" value={form.product_code}
                    onChange={e => setForm(p => ({ ...p, product_code: e.target.value }))} required /></div>
                <div><label className="label">نام محصول</label>
                  <input className="input-field" value={form.name}
                    onChange={e => setForm(p => ({ ...p, name: e.target.value }))} required /></div>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div><label className="label">دسته‌بندی</label>
              <select className="input-field" value={form.category_id}
                onChange={e => setForm(p => ({ ...p, category_id: e.target.value }))} required>
                <option value="">انتخاب...</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div><label className="label">وزن (کیلوگرم)</label>
              <input type="number" step="0.001" className="input-field" value={form.weight}
                onChange={e => setForm(p => ({ ...p, weight: e.target.value }))} /></div>
            <div><label className="label">ارتفاع (سانتی‌متر)</label>
              <input type="number" className="input-field" value={form.height}
                onChange={e => setForm(p => ({ ...p, height: e.target.value }))} /></div>
            <div><label className="label">عرض (سانتی‌متر)</label>
              <input type="number" className="input-field" value={form.width}
                onChange={e => setForm(p => ({ ...p, width: e.target.value }))} /></div>
            <div className="flex items-center gap-2 sm:mt-2">
              <input type="checkbox" id="custom" checked={form.is_custom}
                onChange={e => setForm(p => ({ ...p, is_custom: e.target.checked }))} className="w-4 h-4 accent-primary-500" />
              <label htmlFor="custom" className="text-ink-2 text-sm cursor-pointer">محصول سفارشی</label>
            </div>
          </div>
          <div><label className="label">توضیحات</label>
            <textarea className="input-field" rows={3} value={form.description}
              onChange={e => setForm(p => ({ ...p, description: e.target.value }))} /></div>
          <div><label className="label">یادداشت <span className="text-ink-faint text-xs">(فقط مدیر می‌بیند)</span></label>
            <textarea className="input-field" rows={2} value={form.note}
              onChange={e => setForm(p => ({ ...p, note: e.target.value }))} /></div>
          <div className="flex gap-3 pt-2">
            <button type="submit" className="btn-primary flex-1 justify-center py-2.5">ذخیره</button>
            <button type="button" className="btn-secondary flex-1 justify-center py-2.5" onClick={() => setModal(null)}>انصراف</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
