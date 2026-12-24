import React, { useEffect, useState } from 'react';
import api from '../../utils/api';
import { Spinner, Modal, SearchInput, EmptyState } from '../../components/ui';

const API = process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:5000';

// محصولات برای کارگر: فقط دیدن (بدون قیمت و بدون یادداشت داخلی مدیر)
export default function WorkerProducts() {
  const [items, setItems] = useState(null);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    api.get('/worker/products').then(r => setItems(r.data)).catch(() => setItems([]));
  }, []);

  if (items === null) return <Spinner />;

  const cats = [...new Set(items.map(i => i.category_name).filter(Boolean))];
  const shown = items.filter(i =>
    (!cat || i.category_name === cat) &&
    (!q.trim() || `${i.name} ${i.product_code}`.includes(q.trim()))
  );

  return (
    <div className="fade-in">
      <div className="mb-5">
        <h1 className="text-ink text-xl font-black">محصولات</h1>
        <p className="text-ink-faint text-xs mt-1">فقط برای دیدن است · {shown.length.toLocaleString('fa')} محصول</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-2.5 mb-5">
        <SearchInput value={q} onChange={setQ} placeholder="جستجوی اسم یا کد..." variant="portal" className="flex-1" />
        <select className="portal-input !w-auto sm:min-w-[11rem]" value={cat} onChange={e => setCat(e.target.value)}>
          <option value="">همهٔ دسته‌ها</option>
          {cats.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {shown.length === 0 ? (
        <EmptyState message="محصولی پیدا نشد." icon="🔩" />
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {shown.map(p => (
            <button
              type="button"
              key={p.id}
              onClick={() => setSelected(p)}
              className="portal-card overflow-hidden flex flex-col text-right hover:border-gold/60 hover:-translate-y-0.5 transition-all"
            >
              <div className="aspect-[4/3] bg-portal-input w-full">
                {p.image_path
                  ? <img src={`${API}${p.image_path}`} alt={p.name} loading="lazy" className="w-full h-full object-contain" />
                  : <div className="w-full h-full flex items-center justify-center text-4xl text-ink-faint">🔩</div>}
              </div>
              <div className="p-3.5 space-y-1 w-full">
                <p className="text-ink font-bold text-sm">{p.name}</p>
                <p className="text-ink-faint text-xs">کد {p.product_code}{p.category_name ? ` · ${p.category_name}` : ''}</p>
                <p className="text-gold-text font-semibold text-xs">
                  {[p.weight ? `وزن ${Number(p.weight)}` : '', p.height && p.width ? `${Number(p.height)}×${Number(p.width)}` : ''].filter(Boolean).join(' · ')}
                </p>
                {p.description && <p className="text-ink-muted text-xs leading-relaxed line-clamp-2">{p.description}</p>}
              </div>
            </button>
          ))}
        </div>
      )}

      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected?.name || 'جزئیات محصول'} size="md">
        {selected && (
          <div className="space-y-4">
            <div className="aspect-[4/3] rounded-2xl bg-surface-2 border border-line overflow-hidden">
              {selected.image_path
                ? <img src={`${API}${selected.image_path}`} alt={selected.name} className="w-full h-full object-contain" />
                : <div className="w-full h-full flex items-center justify-center text-6xl text-ink-faint">🔩</div>}
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="bg-surface-2 border border-line rounded-xl p-3">
                <p className="text-ink-faint text-xs mb-0.5">کد</p>
                <p className="text-ink font-bold">{selected.product_code}</p>
              </div>
              <div className="bg-surface-2 border border-line rounded-xl p-3">
                <p className="text-ink-faint text-xs mb-0.5">دسته</p>
                <p className="text-ink font-bold">{selected.category_name || '—'}</p>
              </div>
              {selected.weight && (
                <div className="bg-surface-2 border border-line rounded-xl p-3">
                  <p className="text-ink-faint text-xs mb-0.5">وزن</p>
                  <p className="text-ink font-bold">{Number(selected.weight)} کیلو</p>
                </div>
              )}
              {(selected.height || selected.width) && (
                <div className="bg-surface-2 border border-line rounded-xl p-3">
                  <p className="text-ink-faint text-xs mb-0.5">ابعاد</p>
                  <p className="text-ink font-bold">{selected.height && `ارتفاع ${Number(selected.height)}`} {selected.width && `عرض ${Number(selected.width)}`}</p>
                </div>
              )}
            </div>
            {selected.description && (
              <div className="bg-surface-2 border border-line rounded-xl p-3.5">
                <p className="text-ink-faint text-xs mb-1">توضیحات</p>
                <p className="text-ink-2 text-sm leading-7">{selected.description}</p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
