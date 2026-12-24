import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../utils/api';
import { Spinner, Modal, EmptyState, SearchInput, ThemeToggle, BrandEmblem } from '../../components/ui';

const API = process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:5000';

export default function Catalog() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [site, setSite] = useState(null);
  const [logoFailed, setLogoFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selCat, setSelCat] = useState('');
  const [q, setQ] = useState('');
  const [selProduct, setSelProduct] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [p, c, s] = await Promise.all([
          api.get('/products/public'),
          api.get('/products/categories'),
          api.get('/site/settings').catch(() => ({ data: null })),
        ]);
        setProducts(p.data);
        setCategories(c.data);
        setSite(s.data);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const filtered = products.filter(p => {
    const matchCat = !selCat || String(p.category_id) === selCat;
    const t = q.trim();
    const matchQ = !t || [p.name, p.category_name, p.description].some(v => String(v || '').includes(t));
    return matchCat && matchQ;
  });

  if (loading) return <div className="min-h-screen bg-canvas flex items-center justify-center"><Spinner size="lg" /></div>;

  return (
    <div className="min-h-screen bg-canvas text-ink transition-colors duration-300 fade-in" dir="rtl">
      {/* نوار بالا */}
      <header className="sticky top-0 z-40 border-b border-line bg-surface/85 backdrop-blur-lg">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <Link to="/" className="text-ink-2 hover:text-accent text-sm font-semibold flex items-center gap-1.5 transition-colors">
            <span>→</span>
            <span className="hidden sm:inline">صفحه اصلی</span>
          </Link>
          <span className="text-ink font-extrabold text-sm">کاتالوگ میلاد فرفورژه</span>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link to="/login" className="btn-primary text-xs sm:text-sm py-1.5 px-3.5">ورود</Link>
          </div>
        </div>
      </header>

      {/* هدر کاتالوگ */}
      <div className="relative overflow-hidden border-b border-line bg-gradient-to-b from-surface to-canvas py-10 px-6 text-center">
        <div className="absolute inset-0 forge-pattern opacity-45 pointer-events-none" />
        <div className="relative max-w-2xl mx-auto">
          <div className="flex justify-center mb-4">
            {site?.logo_path && !logoFailed ? (
              <img
                src={`${API}${site.logo_path}?t=${site.logo_updated_at}`}
                alt="لوگو"
                onError={() => setLogoFailed(true)}
                className="w-20 h-20 rounded-full object-cover border-2 border-gold/60 shadow-card"
              />
            ) : (
              <BrandEmblem size={76} className="shadow-card rounded-full" />
            )}
          </div>
          <h1 className="text-ink text-2xl sm:text-3xl font-black mb-1.5">کارخانه میلاد فرفورژه</h1>
          <p className="text-ink-muted text-sm">کاتالوگ محصولات — {filtered.length.toLocaleString('fa')} محصول</p>
          <p className="text-ink-faint text-xs mt-2.5">
            📞 <a href="tel:0775355824" dir="ltr" className="hover:text-accent">0775355824</a>
            {' · '}
            واتساپ: <a href="https://wa.me/93785789215" target="_blank" rel="noopener noreferrer" dir="ltr" className="hover:text-emerald-600 dark:hover:text-emerald-400">0785789215</a>
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* جستجو و فیلتر */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-6">
          <SearchInput
            value={q}
            onChange={setQ}
            placeholder="جستجو در نام، دسته یا توضیحات محصول..."
            className="sm:w-80"
          />
          <div className="flex gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setSelCat('')}
              className={`filter-chip ${!selCat ? 'filter-chip-active' : ''}`}
            >
              همه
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

        <div className="text-center mb-8">
          <Link to="/login" className="inline-flex items-center gap-1.5 text-accent hover:underline text-sm font-semibold">
            مشتری ثابت هستید؟ وارد شوید و از همین کاتالوگ سفارش ثبت کنید ←
          </Link>
        </div>

        {filtered.length === 0 ? (
          <EmptyState message="محصولی با این مشخصات یافت نشد" icon="🔩" />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {filtered.map(p => (
              <button
                type="button"
                key={p.id}
                onClick={() => setSelProduct(p)}
                className="text-right glass rounded-2xl overflow-hidden hover:border-primary-500/45 hover:-translate-y-1 transition-all duration-300 group flex flex-col"
              >
                <div className="aspect-square bg-surface-2 overflow-hidden relative w-full">
                  {p.image_path ? (
                    <img
                      src={`${API}${p.image_path}`}
                      alt={p.name}
                      loading="lazy"
                      className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-4xl text-ink-faint">🔩</div>
                  )}
                  {p.category_name && (
                    <span className="badge badge-orange absolute top-2.5 right-2.5 shadow-sm backdrop-blur-sm">
                      {p.category_name}
                    </span>
                  )}
                </div>
                <div className="p-3.5 flex-1 flex flex-col justify-between w-full">
                  <div>
                    <p className="text-ink font-bold text-sm leading-snug mb-1.5">{p.name}</p>
                    <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-ink-muted text-xs tabular-nums">
                      {p.weight && <span>وزن: {parseFloat(p.weight)} کیلو</span>}
                      {(p.height || p.width) && (
                        <span>{p.height && `ارتفاع: ${p.height}سم`} {p.width && `عرض: ${p.width}سم`}</span>
                      )}
                    </div>
                    {p.description && <p className="text-ink-faint text-xs mt-1.5 line-clamp-2 leading-5">{p.description}</p>}
                  </div>
                  <span className="text-accent text-xs font-semibold mt-3 inline-block">مشاهده جزئیات ←</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* مودال نمایش بزرگ محصول */}
      <Modal open={!!selProduct} onClose={() => setSelProduct(null)} title={selProduct?.name || 'جزئیات محصول'} size="md">
        {selProduct && (
          <div className="space-y-4">
            <div className="aspect-[4/3] rounded-2xl bg-surface-2 border border-line overflow-hidden">
              {selProduct.image_path ? (
                <img src={`${API}${selProduct.image_path}`} alt={selProduct.name} className="w-full h-full object-contain" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-6xl text-ink-faint">🔩</div>
              )}
            </div>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h3 className="text-ink font-black text-xl">{selProduct.name}</h3>
              {selProduct.category_name && <span className="badge badge-orange">{selProduct.category_name}</span>}
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {selProduct.weight && (
                <div className="bg-surface-2 border border-line rounded-xl p-3 text-center">
                  <p className="text-accent font-extrabold text-sm">{parseFloat(selProduct.weight)} کیلو</p>
                  <p className="text-ink-faint text-xs mt-0.5">وزن</p>
                </div>
              )}
              {selProduct.height && (
                <div className="bg-surface-2 border border-line rounded-xl p-3 text-center">
                  <p className="text-sky-600 dark:text-sky-400 font-extrabold text-sm">{selProduct.height} سم</p>
                  <p className="text-ink-faint text-xs mt-0.5">ارتفاع</p>
                </div>
              )}
              {selProduct.width && (
                <div className="bg-surface-2 border border-line rounded-xl p-3 text-center">
                  <p className="text-emerald-600 dark:text-emerald-400 font-extrabold text-sm">{selProduct.width} سم</p>
                  <p className="text-ink-faint text-xs mt-0.5">عرض</p>
                </div>
              )}
            </div>
            {selProduct.description && (
              <div className="bg-surface-2/80 border border-line rounded-xl p-3.5">
                <p className="text-ink-faint text-xs mb-1">توضیحات</p>
                <p className="text-ink-2 text-sm leading-7">{selProduct.description}</p>
              </div>
            )}
            <a
              href={`https://wa.me/93785789215?text=${encodeURIComponent(`سلام، درباره محصول «${selProduct.name}» سوال دارم.`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-xl transition-all"
            >
              استعلام و سفارش در واتساپ
            </a>
          </div>
        )}
      </Modal>
    </div>
  );
}
