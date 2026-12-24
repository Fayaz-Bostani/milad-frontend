import React, { useEffect, useRef, useState } from 'react';
import { printElement } from '../../utils/printElement';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { Modal, Spinner, formatAmount, OrderBadge, EmptyState, SearchInput } from '../../components/ui';
import InvoiceSheet from '../../components/InvoiceSheet';
import { toShamsi } from '../../utils/jalali';

const API = process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:5000';

const SectionTitle = ({ children }) => (
  <h3 className="flex items-center gap-2 text-ink font-bold text-sm mb-3">
    <span className="w-1.5 h-4 rounded-full bg-gold" />
    {children}
  </h3>
);

export default function MyAccount() {
  const [loading, setLoading] = useState(true);
  const [account, setAccount] = useState(null);
  const [notLinked, setNotLinked] = useState(false);
  const [tab, setTab] = useState('summary');
  const [stock, setStock] = useState(null);
  const [stockQ, setStockQ] = useState('');
  const [orderQ, setOrderQ] = useState('');

  const [catalog, setCatalog] = useState([]);
  const [cart, setCart] = useState({});
  const [orderNote, setOrderNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [site, setSite] = useState(null);
  const [logoFailed, setLogoFailed] = useState(false);
  const [viewInv, setViewInv] = useState(null);
  const [openingId, setOpeningId] = useState(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const printRef = useRef();

  const loadAccount = async () => {
    try {
      const r = await api.get('/me/account');
      setAccount(r.data);
    } catch (err) {
      if (err.response?.status === 404) setNotLinked(true);
      else toast.error('خطا در بارگذاری اطلاعات حساب');
    } finally { setLoading(false); }
  };

  useEffect(() => {
    loadAccount();
    api.get('/site/settings').then(r => setSite(r.data)).catch(() => {});
  }, []);

  const openInvoice = async (id) => {
    setOpeningId(id);
    try {
      const r = await api.get(`/me/invoices/${id}`);
      setViewInv(r.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'خطا در بارگذاری فاکتور');
    } finally { setOpeningId(null); }
  };

  const handlePrint = () => {
    printElement(printRef.current, `فاکتور-${viewInv?.invoice?.bill_number || ''}`)
      .catch(err => {
        console.error('print error', err);
        toast.error('چاپ با مشکل مواجه شد: ' + (err?.message || 'نامشخص'));
      });
  };

  const handleDownloadPdf = async () => {
    if (!printRef.current) return;
    setDownloadingPdf(true);
    try {
      const canvas = await html2canvas(printRef.current, { scale: 2, backgroundColor: '#ffffff', useCORS: true });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({ orientation: 'p', unit: 'px', format: [canvas.width, canvas.height] });
      pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
      pdf.save(`فاکتور-${viewInv?.invoice?.bill_number || 'invoice'}.pdf`);
    } catch {
      toast.error('خطا در ساخت PDF');
    } finally { setDownloadingPdf(false); }
  };

  const loadStock = async () => {
    if (stock) return;
    try { const r = await api.get('/me/stock'); setStock(r.data); }
    catch { setStock([]); }
  };

  const openOrderTab = async () => {
    setTab('new-order');
    loadStock();
    if (!catalog.length) {
      try { const r = await api.get('/me/catalog'); setCatalog(r.data); }
      catch { toast.error('خطا در بارگذاری کاتالوگ'); }
    }
  };

  const cleanQty = (raw) => String(raw)
    .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[^\d]/g, '')
    .slice(0, 6);

  const addToCart = (product) => {
    setCart(p => ({ ...p, [product.id]: { product, quantity: '1' } }));
  };
  const removeFromCart = (productId) => {
    setCart(p => { const c = { ...p }; delete c[productId]; return c; });
  };
  const changeQty = (productId, raw) => {
    setCart(p => ({ ...p, [productId]: { ...p[productId], quantity: cleanQty(raw) } }));
  };
  const stepQty = (productId, delta) => {
    setCart(p => {
      const cur = parseInt(p[productId].quantity, 10) || 0;
      return { ...p, [productId]: { ...p[productId], quantity: String(Math.max(1, cur + delta)) } };
    });
  };

  const stockById = Object.fromEntries((stock || []).map(s => [s.id, s.available]));
  const cartItems = Object.values(cart);

  const submitOrder = async () => {
    if (!cartItems.length) { toast.error('حداقل یک محصول انتخاب کنید'); return; }
    const bad = cartItems.find(i => !(parseInt(i.quantity, 10) > 0));
    if (bad) { toast.error(`تعداد «${bad.product.name}» را وارد کنید`); return; }
    setSubmitting(true);
    try {
      const items = cartItems.map(i => ({ product_id: i.product.id, description: i.product.name, quantity: parseInt(i.quantity, 10) }));
      await api.post('/me/orders', { items, note: orderNote });
      toast.success('سفارش شما ثبت شد! کارخانه به‌زودی روی آن کار می‌کند.');
      setCart({}); setOrderNote(''); setTab('orders');
      loadAccount();
    } catch (err) { toast.error(err.response?.data?.message || 'خطا در ثبت سفارش'); }
    finally { setSubmitting(false); }
  };

  if (loading) return <Spinner />;

  if (notLinked) {
    return (
      <div className="fade-in max-w-lg mx-auto mt-10">
        <div className="portal-card p-8 text-center">
          <p className="text-5xl mb-3">🔗</p>
          <p className="text-ink font-bold mb-2">حساب شما هنوز وصل نشده</p>
          <p className="text-ink-muted text-sm leading-7">
            حساب کاربری‌تان هنوز به پرونده مشتری در کارخانه وصل نشده. لطفاً با کارخانه تماس بگیرید تا این کار انجام شود.
          </p>
        </div>
      </div>
    );
  }

  const { customer, orders, invoices, payments, financial } = account;
  const inDebt = financial.balance > 0;
  const logoSrc = site?.logo_path && !logoFailed ? `${API}${site.logo_path}?t=${site.logo_updated_at}` : null;

  const filteredStock = (stock || []).filter(p => !stockQ.trim() || `${p.name} ${p.product_code}`.includes(stockQ.trim()));
  const filteredCatalog = catalog.filter(p => !orderQ.trim() || `${p.name} ${p.product_code || ''}`.includes(orderQ.trim()));

  return (
    <div className="fade-in">
      {/* کارت خوش‌آمد */}
      <div className="portal-hero relative overflow-hidden rounded-3xl p-6 sm:p-8 mb-6">
        <div className="absolute -top-16 -left-16 w-52 h-52 rounded-full bg-gold opacity-[0.12]" />
        <div className="absolute -bottom-20 right-10 w-40 h-40 rounded-full bg-gold opacity-[0.08]" />
        <p className="relative text-gold-text text-sm font-semibold mb-1">خوش آمدید</p>
        <h1 className="relative text-ink text-2xl sm:text-3xl font-black">{customer.name}</h1>
        <p className="relative text-ink-muted text-xs mt-3">
          کد مشتری: <span className="text-gold-text font-extrabold">{customer.customer_code}</span>
        </p>
      </div>

      {/* تب‌ها */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {[
          ['summary', 'خلاصه حساب'],
          ['orders', 'سفارش‌های من'],
          ['stock', 'موجودی انبار'],
          ['new-order', '+ سفارش جدید'],
        ].map(([k, v]) => (
          <button
            type="button"
            key={k}
            onClick={() => k === 'new-order' ? openOrderTab() : k === 'stock' ? (loadStock(), setTab('stock')) : setTab(k)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all border ${
              tab === k ? 'portal-tab-on' : 'portal-tab-off'
            }`}
          >
            {v}
          </button>
        ))}
      </div>

      {tab === 'summary' && (
        <div className="space-y-7 tabular-nums">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="portal-card p-5 border-t-[3px] border-t-gold">
              <p className="text-ink-muted text-xs mb-2">مجموع خریدها</p>
              <p className="text-ink text-xl font-black">{formatAmount(financial.total_purchases)}</p>
            </div>
            <div className="portal-card p-5 border-t-[3px] border-t-emerald-500">
              <p className="text-ink-muted text-xs mb-2">مجموع پرداخت‌ها</p>
              <p className="text-emerald-600 dark:text-emerald-400 text-xl font-black">{formatAmount(financial.total_paid)}</p>
            </div>
            <div className={`portal-card p-5 border-t-[3px] ${inDebt ? 'border-t-red-500' : 'border-t-gold'}`}>
              <p className="text-ink-muted text-xs mb-2">{inDebt ? 'بدهکار هستید' : 'طلبکار هستید'}</p>
              <p className={`text-xl font-black ${inDebt ? 'text-red-600 dark:text-red-400' : 'text-gold-text'}`}>
                {formatAmount(Math.abs(financial.balance))}
              </p>
            </div>
          </div>

          <div>
            <SectionTitle>فاکتورهای شما</SectionTitle>
            {invoices.length === 0 ? <p className="text-ink-faint text-sm">فاکتوری ثبت نشده</p> : (
              <div className="space-y-2">
                {invoices.map(inv => (
                  <div key={inv.id} className="portal-card px-4 py-3.5 flex items-center justify-between gap-3 flex-wrap text-sm">
                    <span className="text-ink font-bold">بل #{inv.bill_number}</span>
                    <span className="text-ink-faint text-xs">{toShamsi(inv.date)}</span>
                    <span className="text-ink font-extrabold">{formatAmount(inv.total_amount)}</span>
                    <button className="portal-ghost" disabled={openingId === inv.id} onClick={() => openInvoice(inv.id)}>
                      {openingId === inv.id ? 'در حال باز کردن...' : 'مشاهده و چاپ'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <SectionTitle>پرداخت‌های شما</SectionTitle>
            {payments.length === 0 ? <p className="text-ink-faint text-sm">پرداختی ثبت نشده</p> : (
              <div className="space-y-2">
                {payments.map(p => (
                  <div key={p.id} className="portal-card px-4 py-3.5 flex items-center justify-between gap-3 text-sm">
                    <span className="text-ink-2 font-medium">{toShamsi(p.date)}</span>
                    <span className="text-ink-faint text-xs flex-1 text-center">{p.note || '—'}</span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-extrabold">{formatAmount(p.amount)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'orders' && (
        orders.length === 0 ? <EmptyState message="هنوز سفارشی ثبت نکرده‌اید" icon="📋" /> : (
          <div className="space-y-2.5">
            {orders.map(o => (
              <div key={o.id} className="portal-card p-4 flex items-center justify-between flex-wrap gap-2">
                <div>
                  <p className="text-ink font-bold">سفارش #{o.order_number}</p>
                  <p className="text-ink-faint text-xs mt-0.5">تاریخ ثبت: {toShamsi(o.order_date)}</p>
                </div>
                <OrderBadge status={o.status} />
              </div>
            ))}
          </div>
        )
      )}

      {tab === 'stock' && (
        stock === null ? <Spinner /> : (
          <div>
            <SearchInput value={stockQ} onChange={setStockQ} placeholder="جستجوی محصول..." variant="portal" className="mb-4" />
            {filteredStock.length === 0 ? (
              <EmptyState message="محصولی پیدا نشد" icon="📦" />
            ) : (
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredStock.map(p => (
                  <div key={p.id} className="portal-card overflow-hidden flex flex-col">
                    <div className="aspect-[4/3] bg-portal-input">
                      {p.image_path
                        ? <img src={`${API}${p.image_path}`} alt={p.name} loading="lazy" className="w-full h-full object-contain" />
                        : <div className="w-full h-full flex items-center justify-center text-4xl text-ink-faint">🔩</div>}
                    </div>
                    <div className="p-3.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-ink font-semibold text-sm truncate">{p.name}</p>
                        {p.category_name && <p className="text-ink-faint text-xs mt-0.5">{p.category_name}</p>}
                      </div>
                      <span className={`shrink-0 text-xs font-bold px-2.5 py-1 rounded-lg border ${
                        p.available
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/25'
                          : 'bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/25'
                      }`}>
                        {p.available ? 'موجود' : 'ناموجود'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )
      )}

      {tab === 'new-order' && (
        <div className="space-y-5">
          <SearchInput value={orderQ} onChange={setOrderQ} placeholder="جستجو در محصولات برای سفارش..." variant="portal" />
          {catalog.length === 0 ? <Spinner /> : filteredCatalog.length === 0 ? (
            <EmptyState message="محصولی پیدا نشد" icon="🔩" />
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredCatalog.map(p => (
                <div key={p.id} className="portal-card overflow-hidden flex flex-col">
                  <div className="aspect-[4/3] bg-portal-input">
                    {p.image_path
                      ? <img src={`${API}${p.image_path}`} alt={p.name} loading="lazy" className="w-full h-full object-contain" />
                      : <div className="w-full h-full flex items-center justify-center text-4xl text-ink-faint">🔩</div>}
                  </div>
                  <div className="p-3.5 flex flex-col flex-1 justify-between">
                    <div>
                      <p className="text-ink font-semibold text-sm">{p.name}</p>
                      {stock && p.id in stockById && (
                        <span className={`inline-block mt-1 text-xs font-semibold ${stockById[p.id] ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                          {stockById[p.id] ? 'موجود' : 'ناموجود'}
                        </span>
                      )}
                    </div>
                    {cart[p.id] ? (
                      <div className="mt-3">
                        <p className="text-gold-text text-xs font-semibold text-center mb-2">تعداد را وارد کنید</p>
                        <div className="flex items-center justify-center gap-2">
                          <button type="button" className="portal-ghost" onClick={() => stepQty(p.id, -1)}>−</button>
                          <input
                            type="text"
                            inputMode="numeric"
                            placeholder="تعداد"
                            className="portal-input !w-20 text-center !py-1.5"
                            value={cart[p.id].quantity}
                            onFocus={e => e.target.select()}
                            onChange={e => changeQty(p.id, e.target.value)}
                          />
                          <button type="button" className="portal-ghost" onClick={() => stepQty(p.id, 1)}>+</button>
                        </div>
                        <button type="button" className="block mx-auto mt-2 text-xs text-red-600 dark:text-red-400 hover:underline font-medium" onClick={() => removeFromCart(p.id)}>
                          حذف از سفارش
                        </button>
                      </div>
                    ) : (
                      <button className="portal-btn mt-3 w-full text-xs" onClick={() => addToCart(p)}>
                        + افزودن به سفارش
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {cartItems.length > 0 && (
            <div className="portal-card p-5 sticky bottom-4 border-gold/55 backdrop-blur-md shadow-elevated">
              <p className="text-ink font-black mb-2">سبد سفارش ({cartItems.length.toLocaleString('fa')} قلم)</p>
              <div className="space-y-1.5 mb-3">
                {cartItems.map(i => (
                  <div key={i.product.id} className="flex justify-between text-sm text-ink-2">
                    <span>{i.product.name}</span>
                    <span className="font-semibold">
                      {i.quantity ? `${i.quantity} عدد` : <span className="text-red-600 dark:text-red-400">تعداد را وارد کنید</span>}
                    </span>
                  </div>
                ))}
              </div>
              <textarea
                className="portal-input mb-3"
                rows={2}
                placeholder="توضیحات سفارش (اختیاری)"
                value={orderNote}
                onChange={e => setOrderNote(e.target.value)}
              />
              <button className="portal-btn w-full py-2.5" disabled={submitting} onClick={submitOrder}>
                {submitting ? 'در حال ثبت...' : 'ثبت سفارش'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* مودال دیدن و چاپ فاکتور */}
      <Modal open={!!viewInv} onClose={() => setViewInv(null)} title="فاکتور شما" size="xl">
        {viewInv && (
          <>
            <div className="flex flex-wrap justify-end gap-3 mb-4 pb-3 border-b border-line">
              <button className="btn-secondary" onClick={handleDownloadPdf} disabled={downloadingPdf}>
                {downloadingPdf ? 'در حال ساخت PDF...' : '⬇️ دانلود PDF'}
              </button>
              <button className="btn-primary" onClick={handlePrint}>🖨️ چاپ</button>
            </div>
            <div className="overflow-x-auto rounded-xl border border-line">
              <InvoiceSheet
                ref={printRef}
                invoice={viewInv.invoice}
                items={viewInv.items}
                logoSrc={logoSrc}
                onLogoError={() => setLogoFailed(true)}
              />
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}
