import React, { useEffect, useState, useRef } from 'react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { PageHeader, Spinner, ConfirmModal, EmptyState } from '../../components/ui';

const API = process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:5000';

export default function SiteSettings() {
  const [loading, setLoading] = useState(true);
  const [logo, setLogo] = useState(null);
  const [heroImages, setHeroImages] = useState([]);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingHero, setUploadingHero] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [clearAllConfirm, setClearAllConfirm] = useState(false);
  const heroInputRef = useRef();

  const load = async () => {
    try {
      const [s, h] = await Promise.all([api.get('/site/settings'), api.get('/hero')]);
      setLogo(s.data);
      setHeroImages(h.data);
    } catch { toast.error('خطا در بارگذاری'); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const changeLogo = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    try {
      const fd = new FormData();
      fd.append('logo', file);
      const r = await api.post('/site/logo', fd);
      setLogo(r.data);
      toast.success('لوگو بروزرسانی شد');
    } catch { toast.error('خطا در آپلود لوگو'); }
    finally { setUploadingLogo(false); e.target.value = ''; }
  };

  const addHeroImages = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploadingHero(true);
    try {
      for (const file of files) {
        const fd = new FormData();
        fd.append('image', file);
        await api.post('/hero', fd);
      }
      toast.success('عکس‌ها اضافه شد');
      load();
    } catch { toast.error('خطا در آپلود'); }
    finally { setUploadingHero(false); e.target.value = ''; }
  };

  const confirmDelete = async () => {
    try {
      await api.delete(`/hero/${toDelete.id}`);
      toast.success('عکس حذف شد');
      setToDelete(null); load();
    } catch { toast.error('خطا در حذف'); }
  };

  const confirmClearAll = async () => {
    try {
      await Promise.all(heroImages.map(img => api.delete(`/hero/${img.id}`)));
      toast.success('گالری خالی شد');
      setClearAllConfirm(false); load();
    } catch { toast.error('خطا در پاک کردن'); }
  };

  if (loading) return <Spinner />;

  return (
    <div className="fade-in space-y-6">
      <PageHeader title="تنظیمات سایت" subtitle="لوگو و گالری تصاویر متحرک صفحه اصلی" />

      {/* لوگو */}
      <div className="glass rounded-2xl p-6">
        <h3 className="text-ink font-bold mb-1">لوگوی کارخانه</h3>
        <p className="text-ink-muted text-xs mb-5 leading-6">
          عکس به‌صورت خودکار به مربع تمیز تبدیل می‌شود تا در هدر، سایدبار و فاکتورها بدون بریدگی نمایش داده شود.
        </p>
        <div className="flex flex-wrap items-center gap-5">
          <div className="w-28 h-28 rounded-2xl bg-surface-2 border border-line overflow-hidden flex items-center justify-center shrink-0 shadow-soft">
            {logo?.logo_path
              ? <img src={`${API}${logo.logo_path}?t=${logo.logo_updated_at}`} alt="لوگو" className="w-full h-full object-contain" />
              : <span className="text-4xl text-ink-faint">🏭</span>}
          </div>
          <label className="btn-primary cursor-pointer text-sm">
            {uploadingLogo ? 'در حال آپلود...' : 'تغییر لوگو'}
            <input type="file" accept="image/*" className="hidden" onChange={changeLogo} disabled={uploadingLogo} />
          </label>
        </div>
      </div>

      {/* گالری صفحه اصلی */}
      <div className="glass rounded-2xl p-6">
        <h3 className="text-ink font-bold mb-1">گالری تصاویر متحرک صفحه اصلی</h3>
        <p className="text-ink-muted text-xs mb-5 leading-6">
          این عکس‌ها کاملاً جدا از محصولات و کاتالوگ هستند و فقط در صفحه اصلی سایت به‌صورت خودکار و متناوب نمایش داده می‌شوند.
        </p>

        <div className="flex flex-wrap items-center gap-3 mb-5">
          <label className="btn-primary cursor-pointer text-sm">
            {uploadingHero ? 'در حال آپلود...' : '+ افزودن عکس'}
            <input ref={heroInputRef} type="file" accept="image/*" multiple className="hidden" onChange={addHeroImages} disabled={uploadingHero} />
          </label>
          {heroImages.length > 0 && (
            <button type="button" className="btn-danger text-sm" onClick={() => setClearAllConfirm(true)}>
              پاک کردن همه ({heroImages.length.toLocaleString('fa')})
            </button>
          )}
        </div>

        {heroImages.length === 0 ? (
          <EmptyState message="هنوز عکسی اضافه نشده است." icon="🖼️" />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {heroImages.map(img => (
              <div key={img.id} className="rounded-2xl overflow-hidden bg-surface-2 border border-line shadow-soft">
                <div className="relative group aspect-square">
                  <img src={`${API}${img.image_path}`} alt={`عکس گالری شماره ${img.id}`} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    className="absolute top-2 left-2 bg-red-600/90 hover:bg-red-500 text-white text-xs font-semibold rounded-lg px-2.5 py-1 shadow-md transition-all"
                    onClick={() => setToDelete(img)}
                  >
                    حذف
                  </button>
                </div>
                <a
                  href={`${API}${img.image_path}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-center text-[11px] text-ink-faint hover:text-accent py-2 truncate px-2 transition-colors"
                >
                  مشاهده تصویر کامل ↗
                </a>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmModal
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        message="آیا از حذف این عکس از گالری صفحه اصلی مطمئن هستید؟"
      />

      <ConfirmModal
        open={clearAllConfirm}
        onClose={() => setClearAllConfirm(false)}
        onConfirm={confirmClearAll}
        message={`آیا از حذف کامل هر ${heroImages.length.toLocaleString('fa')} عکس گالری مطمئن هستید؟ این کار قابل بازگشت نیست.`}
      />
    </div>
  );
}
