import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import { ThemeToggle, BrandEmblem } from '../components/ui';

const API = process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:5000';

const WHATSAPPS = [
  { number: '93785789215', text: 'پیام در واتساپ' },
  { number: '93777949578', text: 'واتساپ — مسئول بخش دیجیتال' },
];
const PHONE_1 = '0775355824';
const PHONE_2 = '0784938585';
const ADDRESS = 'جاده شهید مزاری، بالاتر از قلعه نو، سرک کهنه';

const EXTRA_PHONES = [{ number: '0777949578', label: 'مسئول بخش دیجیتال' }];
const INSTAGRAM_URL = 'https://www.instagram.com/nds_fayaz';
const FACEBOOK_URL = 'https://www.facebook.com/profile.php?id=61594266856496';
const TIKTOK_URL = 'https://www.tiktok.com/@fayaz.bostani6';
const YOUTUBE_URL = 'https://www.youtube.com/@milad_farforja';
const PHONES = [{ number: PHONE_1 }, { number: PHONE_2 }, ...EXTRA_PHONES];

const InstagramIcon = () => (
  <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4.2" />
    <circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none" />
  </svg>
);
const FacebookIcon = () => (
  <svg viewBox="0 0 24 24" className="w-6 h-6" fill="currentColor">
    <path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.6-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.9v3h2.6V21h3z" />
  </svg>
);
const YouTubeIcon = () => (
  <svg viewBox="0 0 24 24" className="w-6 h-6" fill="currentColor">
    <path d="M21.6 7.2a2.5 2.5 0 00-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 002.4 7.2C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 001.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 001.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8zM10 15V9l5.2 3L10 15z" />
  </svg>
);
const TikTokIcon = () => (
  <svg viewBox="0 0 24 24" className="w-6 h-6" fill="currentColor">
    <path d="M16.6 3c.3 2.3 1.7 3.9 4 4.1v3.2c-1.5 0-2.9-.4-4-1.2v6.1a6 6 0 11-6-6c.3 0 .7 0 1 .1v3.3a2.8 2.8 0 102 2.6V3h3z" />
  </svg>
);

const HIGHLIGHTS = [
  { icon: '⚒️', title: 'کیفیت ساخت بالا', desc: 'آهنگری دقیق و جوشکاری مقاوم برای ماندگاری طولانی‌مدت' },
  { icon: '🎨', title: 'طراحی سفارشی', desc: 'اجرای دقیق هر طرح و نقشه مطابق سلیقه شما' },
  { icon: '⏱️', title: 'تحویل به‌موقع', desc: 'برنامه‌ریزی شفاف و پیگیری آنلاین وضعیت سفارش' },
  { icon: '🧾', title: 'حساب و فاکتور شفاف', desc: 'دسترسی آسان مشتریان ثابت به فاکتورها و سوابق خرید' },
];

const CATEGORIES = [
  { icon: '🌀', name: 'گل پتی (گل تسمه‌ای)', desc: 'قطعات تزیینی حاصل از خم‌کاری و جوشکاری تسمه‌های فلزی؛ ساختار اصلی هنر فرفورژه در نرده، حفاظ و درب‌های آکاردئونی.' },
  { icon: '✨', name: 'گل ۸ ملی',            desc: 'گل‌های فرفورژه در قالب ۸ میل، برای نرده و حفاظ‌های ظریف و مقاوم.' },
  { icon: '🔩', name: 'گل ۶ ملی',            desc: 'گل‌های فرفورژه در قالب ۶ میل، مناسب کارهای سبک‌تر و کم‌هزینه‌تر.' },
  { icon: '🛡️', name: 'حفاظ',                desc: 'حفاظ پنجره و بالکن با طرح‌های متنوع؛ هم امنیت، هم زیبایی.' },
  { icon: '🚪', name: 'دروازه',              desc: 'دروازه‌های فرفورژه برای پارکینگ، ویلا و حیاط، با طراحی سفارشی.' },
  { icon: '🪟', name: 'پنجره',               desc: 'پنجره‌های فلزی با فریم و شبکه‌های تزیینی فرفورژه.' },
  { icon: '🪜', name: 'نرده و راه‌پله',      desc: 'نرده‌های فرفورژه برای راه‌پله‌های داخلی و باغی.' },
  { icon: '📐', name: 'سفارشی',              desc: 'ساخت هر طرح دلخواه شما، مطابق نقشه یا نمونه.' },
];

export default function Home() {
  const [logo, setLogo] = useState(null);
  const [logoFailed, setLogoFailed] = useState(false);
  const [heroImages, setHeroImages] = useState([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [galleryPaused, setGalleryPaused] = useState(false);

  useEffect(() => {
    api.get('/site/settings').then(r => setLogo(r.data)).catch(() => {});
    api.get('/hero').then(r => setHeroImages(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    if (heroImages.length < 2 || galleryPaused) return undefined;
    const timer = setInterval(() => {
      setActiveIdx(i => (i + 1) % heroImages.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [heroImages, galleryPaused]);

  return (
    <div className="min-h-screen bg-canvas text-ink transition-colors duration-300 flex flex-col" dir="rtl">
      <a
        href="#home-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:right-3 focus:z-[60] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-primary-600 focus:text-white focus:font-bold"
      >
        پرش به محتوای اصلی
      </a>
      {/* هدر */}
      <header className="sticky top-0 z-40 border-b border-line bg-surface/80 backdrop-blur-lg">
        <div className="max-w-6xl mx-auto px-5 py-3.5 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-3 group min-w-0">
            {logo?.logo_path && !logoFailed ? (
              <img
                src={`${API}${logo.logo_path}?t=${logo.logo_updated_at}`}
                alt="لوگو"
                onError={() => setLogoFailed(true)}
                className="w-10 h-10 rounded-xl object-cover border border-line-strong shrink-0 shadow-soft"
              />
            ) : (
              <div className="shrink-0 transition-transform duration-200 group-hover:scale-105">
                <BrandEmblem size={40} />
              </div>
            )}
            <div className="min-w-0">
              <span className="block text-ink font-extrabold text-sm sm:text-base leading-tight truncate">میلاد فرفورژه</span>
              <span className="hidden sm:block text-ink-faint text-[11px]">هنر فلز و طراحی سفارشی</span>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link to="/catalog" className="text-ink-2 hover:text-accent text-sm font-semibold px-2.5 py-1.5 rounded-lg hover:bg-surface-2 transition-colors">
              کاتالوگ
            </Link>
            <ThemeToggle />
            <Link to="/login" className="btn-primary text-sm py-2 px-4">
              ورود
            </Link>
          </div>
        </div>
      </header>

      {/* محتوای اصلی */}
      <main id="home-main" className="flex-1">
      {/* هیرو */}
      <section className="relative overflow-hidden border-b border-line/60">
        <div className="absolute inset-0 forge-pattern opacity-70 pointer-events-none" />
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[36rem] h-[20rem] rounded-full bg-primary-500/10 dark:bg-primary-500/15 blur-3xl pointer-events-none" />

        <div className="relative max-w-6xl mx-auto px-5 py-14 sm:py-20 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary-500/10 border border-primary-500/25 text-accent text-xs font-bold mb-6 fade-in">
            <span className="w-2 h-2 rounded-full bg-primary-500 animate-pulse" />
            تولیدکننده تخصصی انواع محصولات فرفورژه
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-ink mb-5 leading-tight tracking-tight fade-in">
            کارخانه{' '}
            <span className="bg-gradient-to-l from-primary-600 via-amber-500 to-primary-500 bg-clip-text text-transparent">
              میلاد فرفورژه
            </span>
          </h1>
          <p className="text-ink-muted text-sm sm:text-base max-w-2xl mx-auto mb-10 leading-8 fade-in">
            تولیدکننده انواع محصولات فرفورژه — دروازه، پنجره، حفاظ، نرده و گل‌های تزیینی —
            با کیفیت بالا و طراحی سفارشی مطابق نیاز و سلیقه شما.
          </p>

          {/* گالری متحرک */}
          {heroImages.length > 0 && (
            <div
              className="mb-10"
              onMouseEnter={() => setGalleryPaused(true)}
              onMouseLeave={() => setGalleryPaused(false)}
            >
              <div className="flex justify-center gap-4 sm:gap-7 flex-wrap mb-4">
                {[0, 1, 2, 3].map(slot => {
                  const imgIndex = (activeIdx + slot) % heroImages.length;
                  const img = heroImages[imgIndex];
                  return (
                    <div
                      key={slot}
                      className="w-24 h-24 sm:w-36 sm:h-36 rounded-full p-1 bg-gradient-to-br from-primary-500/70 via-gold/60 to-primary-700/40 shadow-elevated shrink-0 transition-transform duration-300 hover:scale-105"
                    >
                      <div className="w-full h-full rounded-full overflow-hidden bg-surface-2 relative">
                        <img
                          key={img.id}
                          src={`${API}${img.image_path}`}
                          alt="نمونه‌کار فرفورژه"
                          loading="lazy"
                          className="absolute inset-0 w-full h-full object-cover transition-opacity duration-1000"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              {heroImages.length > 1 && (
                <div className="flex justify-center gap-1.5" aria-label="کنترل اسلاید گالری">
                  {heroImages.slice(0, 8).map((img, i) => (
                    <button
                      type="button"
                      key={img.id}
                      onClick={() => setActiveIdx(i)}
                      aria-label={`نمایش تصویر ${i + 1}`}
                      className={`h-1.5 rounded-full transition-all ${
                        activeIdx % Math.min(heroImages.length, 8) === i
                          ? 'w-6 bg-primary-500'
                          : 'w-1.5 bg-line-strong hover:bg-ink-muted'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link to="/catalog" className="btn-primary text-sm sm:text-base py-3 px-8 shadow-glow-primary">
              مشاهده کاتالوگ محصولات
              <span aria-hidden="true">←</span>
            </Link>
            <Link to="/login" className="btn-secondary text-sm sm:text-base py-3 px-7">
              ورود به پنل کاربری
            </Link>
          </div>
        </div>
      </section>

      {/* ویژگی‌ها */}
      <section className="max-w-6xl mx-auto px-5 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {HIGHLIGHTS.map(h => (
            <div key={h.title} className="glass rounded-2xl p-5 flex items-start gap-3.5 hover:-translate-y-0.5">
              <div className="w-11 h-11 rounded-xl bg-primary-500/10 border border-primary-500/20 flex items-center justify-center text-2xl shrink-0">
                {h.icon}
              </div>
              <div>
                <h3 className="text-ink font-bold text-sm mb-1">{h.title}</h3>
                <p className="text-ink-muted text-xs leading-relaxed">{h.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* دسته‌بندی محصولات */}
      <section className="bg-surface/45 border-y border-line/60 py-12 sm:py-14">
        <div className="max-w-6xl mx-auto px-5">
          <div className="text-center mb-8">
            <h2 className="text-ink font-black text-2xl sm:text-3xl mb-2">محصولات ما</h2>
            <p className="text-ink-muted text-sm">مجموعه کامل تولیدات فرفورژه کارگاهی و سفارشی</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {CATEGORIES.map(c => (
              <Link
                key={c.name}
                to="/catalog"
                className="glass rounded-2xl p-5 group hover:border-primary-500/45 hover:-translate-y-1 transition-all duration-200 flex flex-col"
              >
                <div className="w-10 h-10 rounded-xl bg-surface-2 border border-line flex items-center justify-center text-xl mb-3 group-hover:scale-110 transition-transform">
                  {c.icon}
                </div>
                <p className="text-accent font-bold text-sm mb-1.5 group-hover:underline">{c.name}</p>
                <p className="text-ink-muted text-xs leading-6">{c.desc}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* تماس */}
      <section className="max-w-6xl mx-auto px-5 py-10">
        <div className="glass rounded-3xl p-6 sm:p-10 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          <div className="space-y-3.5">
            <span className="inline-block text-xs font-bold text-accent bg-primary-500/10 border border-primary-500/20 px-3 py-1 rounded-full">
              ارتباط مستقیم با کارخانه
            </span>
            <h3 className="text-ink font-black text-2xl">تماس با ما</h3>
            <p className="text-ink-2 text-sm leading-7 flex items-start gap-2">
              <span className="shrink-0">📍</span>
              <span>{ADDRESS}</span>
            </p>
            <div className="space-y-2 pt-1">
              {PHONES.map(ph => (
                <p key={ph.number} className="text-ink-2 text-sm flex flex-wrap items-center gap-2">
                  <span>☎️</span>
                  <a href={`tel:${ph.number}`} dir="ltr" className="font-bold hover:text-accent transition-colors">
                    {ph.number}
                  </a>
                  {ph.label && <span className="text-ink-faint text-xs">— {ph.label}</span>}
                </p>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-3">
            {WHATSAPPS.map(w => (
              <a
                key={w.number}
                href={`https://wa.me/${w.number}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-2xl py-3.5 px-6 transition-all shadow-sm hover:shadow-lg active:scale-[0.98]"
              >
                <svg className="w-5 h-5 fill-white shrink-0" viewBox="0 0 24 24">
                  <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.29-1.39c1.45.79 3.08 1.21 4.75 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.8 14.03c-.24.68-1.4 1.3-1.94 1.38-.5.08-1.11.11-1.79-.11-.41-.13-.94-.3-1.61-.6-2.85-1.23-4.7-4.1-4.84-4.29-.14-.19-1.16-1.54-1.16-2.94s.73-2.08 1-2.37c.26-.28.57-.35.76-.35h.55c.18 0 .41-.03.64.49.24.55.8 1.9.87 2.04.07.14.11.3.02.49-.09.19-.14.3-.28.46-.14.16-.29.36-.42.48-.14.14-.28.28-.12.55.16.28.71 1.17 1.53 1.9 1.05.94 1.94 1.23 2.21 1.37.28.14.44.12.6-.07.16-.19.7-.81.88-1.09.19-.28.37-.23.63-.14.26.09 1.65.78 1.93.92.28.14.47.21.53.32.07.12.07.65-.17 1.33z" />
                </svg>
                {w.text}
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* شبکه‌های اجتماعی */}
      {(INSTAGRAM_URL || FACEBOOK_URL || TIKTOK_URL || YOUTUBE_URL) && (
        <section className="max-w-6xl mx-auto px-5 pb-14">
          <h2 className="text-ink font-extrabold text-xl mb-5 text-center">ما را دنبال کنید</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {INSTAGRAM_URL && (
              <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer"
                className="glass rounded-2xl hover:border-pink-500/50 hover:-translate-y-0.5 p-5 flex items-center gap-4 transition-all">
                <span className="w-12 h-12 rounded-xl bg-gradient-to-br from-pink-600 via-rose-500 to-amber-400 flex items-center justify-center text-white shrink-0 shadow-sm"><InstagramIcon /></span>
                <span className="min-w-0">
                  <span className="block text-ink font-bold text-sm">اینستاگرام</span>
                  <span className="block text-ink-muted text-xs mt-1 leading-relaxed">نمونه‌کارها و طرح‌های تازهٔ ما را ببینید</span>
                </span>
              </a>
            )}
            {FACEBOOK_URL && (
              <a href={FACEBOOK_URL} target="_blank" rel="noopener noreferrer"
                className="glass rounded-2xl hover:border-blue-500/50 hover:-translate-y-0.5 p-5 flex items-center gap-4 transition-all">
                <span className="w-12 h-12 rounded-xl bg-[#1877f2] flex items-center justify-center text-white shrink-0 shadow-sm"><FacebookIcon /></span>
                <span className="min-w-0">
                  <span className="block text-ink font-bold text-sm">فیسبوک</span>
                  <span className="block text-ink-muted text-xs mt-1 leading-relaxed">اخبار و محصولات تازه را در فیسبوک دنبال کنید</span>
                </span>
              </a>
            )}
            {YOUTUBE_URL && (
              <a href={YOUTUBE_URL} target="_blank" rel="noopener noreferrer"
                className="glass rounded-2xl hover:border-red-500/50 hover:-translate-y-0.5 p-5 flex items-center gap-4 transition-all">
                <span className="w-12 h-12 rounded-xl bg-[#ff0000] flex items-center justify-center text-white shrink-0 shadow-sm"><YouTubeIcon /></span>
                <span className="min-w-0">
                  <span className="block text-ink font-bold text-sm">یوتیوب</span>
                  <span className="block text-ink-muted text-xs mt-1 leading-relaxed">ویدیوهای کامل ساخت و معرفی محصولات</span>
                </span>
              </a>
            )}
            {TIKTOK_URL && (
              <a href={TIKTOK_URL} target="_blank" rel="noopener noreferrer"
                className="glass rounded-2xl hover:border-cyan-500/50 hover:-translate-y-0.5 p-5 flex items-center gap-4 transition-all">
                <span className="w-12 h-12 rounded-xl bg-neutral-900 border border-line-strong flex items-center justify-center text-white shrink-0 shadow-sm"><TikTokIcon /></span>
                <span className="min-w-0">
                  <span className="block text-ink font-bold text-sm">تیک‌تاک</span>
                  <span className="block text-ink-muted text-xs mt-1 leading-relaxed">ویدیوهای ساخت و مراحل کار در کارگاه</span>
                </span>
              </a>
            )}
          </div>
        </section>
      )}

      </main>

      <footer className="border-t border-line bg-surface/50 py-6 px-5">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-ink-faint">
          <p>© میلاد فرفورژه — سیستم مدیریت کارخانه</p>
          <div className="flex items-center gap-4">
            <Link to="/catalog" className="hover:text-accent transition-colors">کاتالوگ محصولات</Link>
            <Link to="/login" className="hover:text-accent transition-colors">ورود به سیستم</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
