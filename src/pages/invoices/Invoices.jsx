import React, { useEffect, useState, useRef } from 'react';
import { printElement } from '../../utils/printElement';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { Modal, PageHeader, Spinner, EmptyState, SearchInput, ConfirmModal, JalaliDateSelect, formatAmount } from '../../components/ui';
import InvoiceSheet from '../../components/InvoiceSheet';
import { toShamsi, todayISO } from '../../utils/jalali';

const ROW_COUNT = 18;
const API = process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:5000';

export default function Invoices() {
  const [invoices, setInvoices] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [modal, setModal] = useState(null);
  const [viewInv, setViewInv] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [siteLogo, setSiteLogo] = useState(null);
  const [logoFailed, setLogoFailed] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const printRef = useRef();

  useEffect(() => { api.get('/site/settings').then(r => setSiteLogo(r.data)).catch(() => {}); }, []);

  const emptyItems = () => Array.from({ length: ROW_COUNT }, () => ({ item_name: '', specifications: '', weight: '', quantity: '', unit_price: '', total_price: '' }));
  const emptyTotals = { total_weight: '', total_quantity: '', show_total_weight: true, show_total_quantity: true };
  const blankForm = () => ({ bill_number: '', customer_id: '', customer_name_text: '', customer_mode: 'list', date: todayISO(), notes: '', items: emptyItems(), ...emptyTotals });
  const [form, setForm] = useState(blankForm);

  const load = async () => {
    try {
      const [inv, cust] = await Promise.all([api.get('/invoices'), api.get('/customers')]);
      setInvoices(inv.data); setCustomers(cust.data);
    } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const updateItem = (i, k, v) => setForm(p => {
    const items = [...p.items];
    items[i] = { ...items[i], [k]: v };
    if (k === 'weight' || k === 'unit_price') {
      const w = parseFloat(items[i].weight || 0);
      const pr = parseFloat(items[i].unit_price || 0);
      if (w && pr) items[i].total_price = (w * pr).toFixed(0);
    }
    return { ...p, items };
  });

  const parseQtyToken = (str) => {
    const s = String(str || '').trim();
    if (!s) return null;
    const m = s.match(/^([\d.,]+)\s*(.*)$/);
    if (!m) return null;
    const num = parseFloat(m[1].replace(/,/g, ''));
    if (isNaN(num)) return null;
    return { num, unit: m[2].trim() || 'عدد' };
  };

  const suggestTotalQuantity = () => {
    const groups = {};
    form.items.forEach(i => {
      const p = parseQtyToken(i.quantity);
      if (p) groups[p.unit] = (groups[p.unit] || 0) + p.num;
    });
    return Object.entries(groups).map(([unit, num]) => `${num.toLocaleString('fa')} ${unit}`).join('، ');
  };

  const suggestTotalWeight = () => {
    const w = form.items.reduce((s, i) => s + (parseFloat(i.weight) || 0), 0);
    return w ? String(w) : '';
  };

  const totalAmount = form.items.reduce((s, i) => s + (parseFloat(i.total_price) || 0), 0);

  const save = async e => {
    e.preventDefault();
    const payload = form.customer_mode === 'text'
      ? { ...form, customer_id: '' }
      : { ...form, customer_name_text: '' };
    try {
      if (form.id) {
        await api.put(`/invoices/${form.id}`, payload);
        toast.success('فاکتور بروزرسانی شد');
      } else {
        await api.post('/invoices', payload);
        toast.success('فاکتور ثبت شد');
      }
      setModal(null); setForm(blankForm()); load();
    } catch (err) { toast.error(err.response?.data?.message || 'خطا'); }
  };

  const confirmDelete = async () => {
    try {
      await api.delete(`/invoices/${toDelete.id}`);
      toast.success('فاکتور حذف شد');
      setToDelete(null); load();
    } catch (err) { toast.error(err.response?.data?.message || 'خطا در حذف'); }
  };

  const openNew = async () => {
    const f = blankForm();
    try { const r = await api.get('/invoices/next-number'); f.bill_number = r.data.next; } catch (e) {}
    setForm(f); setModal('add');
  };

  const openView = async inv => {
    const r = await api.get(`/invoices/${inv.id}`);
    setViewInv(r.data); setModal('view');
  };

  const openEdit = async inv => {
    const r = await api.get(`/invoices/${inv.id}`);
    const rowCount = Math.max(ROW_COUNT, ...r.data.items.map(x => x.row_number || 0));
    const items = Array.from({ length: rowCount }, (_, i) => {
      const it = r.data.items.find(x => x.row_number === i + 1);
      return it
        ? { item_name: it.item_name || '', specifications: it.specifications || '', weight: it.weight ? parseFloat(it.weight) : '', quantity: it.quantity || '', unit_price: it.unit_price ? parseFloat(it.unit_price) : '', total_price: it.total_price ? parseFloat(it.total_price) : '' }
        : { item_name: '', specifications: '', weight: '', quantity: '', unit_price: '', total_price: '' };
    });
    setForm({
      id: r.data.invoice.id,
      bill_number: r.data.invoice.bill_number,
      customer_id: r.data.invoice.customer_id || '',
      customer_name_text: r.data.invoice.customer_name_text || '',
      customer_mode: r.data.invoice.customer_id ? 'list' : 'text',
      date: r.data.invoice.date?.slice(0, 10) || todayISO(),
      notes: r.data.invoice.notes || '',
      total_weight: r.data.invoice.total_weight ? parseFloat(r.data.invoice.total_weight) : '',
      total_quantity: r.data.invoice.total_quantity || '',
      show_total_weight: !!r.data.invoice.show_total_weight,
      show_total_quantity: !!r.data.invoice.show_total_quantity,
      items,
    });
    setModal('add');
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

  const filtered = invoices.filter(inv => {
    const t = q.trim();
    return !t || [inv.bill_number, inv.customer_name].some(v => String(v || '').includes(t));
  });

  const sumFiltered = filtered.reduce((s, inv) => s + (Number(inv.total_amount) || 0), 0);
  const logoSrc = siteLogo?.logo_path && !logoFailed ? `${API}${siteLogo.logo_path}?t=${siteLogo.logo_updated_at}` : null;

  if (loading) return <Spinner />;

  return (
    <div className="fade-in">
      <PageHeader
        title="فاکتور فروش"
        subtitle={`${filtered.length.toLocaleString('fa')} فاکتور · مجموع: ${formatAmount(sumFiltered)}`}
        action={<button className="btn-primary" onClick={openNew}>+ فاکتور جدید</button>}
      />

      <div className="mb-5">
        <SearchInput value={q} onChange={setQ} placeholder="جستجوی شماره بل یا نام مشتری..." className="sm:max-w-sm" />
      </div>

      {filtered.length === 0 ? (
        <EmptyState message={invoices.length === 0 ? 'فاکتوری ثبت نشده' : 'فاکتوری با این جستجو یافت نشد'} icon="🧾" />
      ) : (
        <>
          <div className="md:hidden space-y-3">
            {filtered.map(inv => (
              <div key={inv.id} className="mobile-data-card">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-extrabold text-accent text-sm">بل #{inv.bill_number}</p>
                    <p className="text-ink font-semibold text-sm mt-0.5 truncate">{inv.customer_name}</p>
                  </div>
                  <span className="text-emerald-600 dark:text-emerald-400 font-extrabold text-sm tabular-nums shrink-0">
                    {Number(inv.total_amount).toLocaleString('fa')} ؋
                  </span>
                </div>
                <p className="text-ink-faint text-xs tabular-nums">{toShamsi(inv.date)}</p>
                <div className="flex items-center gap-3 pt-2 border-t border-line/60">
                  <button className="btn-secondary text-xs py-1.5 px-3 flex-1 justify-center" onClick={() => openView(inv)}>مشاهده / چاپ</button>
                  <button className="text-amber-600 dark:text-amber-400 hover:underline text-xs font-semibold px-2" onClick={() => openEdit(inv)}>تغییر</button>
                  <button className="text-red-600 dark:text-red-400 hover:underline text-xs font-semibold px-2" onClick={() => setToDelete(inv)}>حذف</button>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block table-wrapper">
            <table className="milad-table">
              <thead>
                <tr><th>شماره بل</th><th>مشتری</th><th>تاریخ</th><th>جمع کل</th><th>عملیات</th></tr>
              </thead>
              <tbody>
                {filtered.map(inv => (
                  <tr key={inv.id}>
                    <td className="font-extrabold text-accent">#{inv.bill_number}</td>
                    <td className="text-ink font-semibold">{inv.customer_name}</td>
                    <td>{toShamsi(inv.date)}</td>
                    <td className="text-emerald-600 dark:text-emerald-400 font-bold whitespace-nowrap">
                      {Number(inv.total_amount).toLocaleString('fa')} ؋
                    </td>
                    <td>
                      <div className="flex items-center gap-3 whitespace-nowrap">
                        <button className="text-accent hover:underline text-xs font-semibold" onClick={() => openView(inv)}>مشاهده / چاپ</button>
                        <button className="text-amber-600 dark:text-amber-400 hover:underline text-xs font-semibold" onClick={() => openEdit(inv)}>تغییر</button>
                        <button className="text-red-600 dark:text-red-400 hover:underline text-xs font-semibold" onClick={() => setToDelete(inv)}>حذف</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* مودال افزودن / ویرایش فاکتور */}
      <Modal open={modal === 'add'} onClose={() => setModal(null)} title={form.id ? `ویرایش فاکتور #${form.bill_number}` : 'فاکتور فروش جدید'} size="xl">
        <form onSubmit={save} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label">شماره بل</label>
              <input className="input-field" value={form.bill_number} placeholder="خودکار"
                onChange={e => setForm(p => ({ ...p, bill_number: e.target.value }))} />
              <p className="text-ink-faint text-xs mt-1">خودکار پر می‌شود؛ می‌توانید عوضش کنید</p>
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="label !mb-0">مشتری</label>
                <div className="flex gap-1 text-xs">
                  <button
                    type="button"
                    className={`px-2 py-0.5 rounded-md border transition-colors ${form.customer_mode === 'list' ? 'bg-primary-600 text-white border-primary-600' : 'bg-surface-2 text-ink-muted border-line'}`}
                    onClick={() => setForm(p => ({ ...p, customer_mode: 'list' }))}
                  >
                    از لیست
                  </button>
                  <button
                    type="button"
                    className={`px-2 py-0.5 rounded-md border transition-colors ${form.customer_mode === 'text' ? 'bg-primary-600 text-white border-primary-600' : 'bg-surface-2 text-ink-muted border-line'}`}
                    onClick={() => setForm(p => ({ ...p, customer_mode: 'text' }))}
                  >
                    نوشتن نام
                  </button>
                </div>
              </div>
              <select
                className="input-field"
                value={form.customer_mode === 'text' ? '__text__' : form.customer_id}
                onChange={e => {
                  const v = e.target.value;
                  if (v === '__text__') setForm(p => ({ ...p, customer_mode: 'text', customer_id: '' }));
                  else setForm(p => ({ ...p, customer_mode: 'list', customer_id: v }));
                }}
                required
              >
                <option value="">انتخاب...</option>
                <option value="__text__">✏️ نوشتن نام</option>
                {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              {form.customer_mode === 'text' && (
                <input
                  className="input-field mt-2"
                  placeholder="نام طرف حساب را بنویسید"
                  value={form.customer_name_text}
                  onChange={e => setForm(p => ({ ...p, customer_name_text: e.target.value }))}
                  required
                  autoFocus
                />
              )}
            </div>
            <div>
              <label className="label">تاریخ</label>
              <JalaliDateSelect value={form.date} required onChange={val => setForm(p => ({ ...p, date: val }))} />
            </div>
          </div>

          {/* جدول سطرهای فاکتور */}
          <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-surface-2 text-ink-muted border-b border-line">
                  <th className="px-2 py-2.5 text-center w-8">#</th>
                  <th className="px-2 py-2.5 text-right">اسم جنس</th>
                  <th className="px-2 py-2.5 text-right w-28">وزن (کیلو)</th>
                  <th className="px-2 py-2.5 text-right w-24">تعداد</th>
                  <th className="px-2 py-2.5 text-right w-28">قیمت فی</th>
                  <th className="px-2 py-2.5 text-right w-28">قیمت مجموعی</th>
                </tr>
              </thead>
              <tbody>
                {form.items.map((row, i) => {
                  const hasData = Boolean(row.item_name || row.weight || row.quantity || row.total_price);
                  return (
                  <tr key={i} className={`border-t border-line/60 ${hasData ? 'bg-primary-500/5' : ''}`}>
                    <td className="px-2 py-1 text-ink-faint text-center tabular-nums">{i + 1}</td>
                    <td className="px-1 py-1"><input className="input-field text-xs py-1.5 px-2 rounded-lg" style={{ minWidth: 160 }} value={form.items[i].item_name} onChange={e => updateItem(i, 'item_name', e.target.value)} /></td>
                    <td className="px-1 py-1"><input type="number" className="input-field text-xs py-1.5 px-2 rounded-lg" style={{ minWidth: 90 }} value={form.items[i].weight} onChange={e => updateItem(i, 'weight', e.target.value)} /></td>
                    <td className="px-1 py-1"><input type="text" className="input-field text-xs py-1.5 px-2 rounded-lg" style={{ minWidth: 80 }} value={form.items[i].quantity} onChange={e => updateItem(i, 'quantity', e.target.value)} /></td>
                    <td className="px-1 py-1"><input type="number" className="input-field text-xs py-1.5 px-2 rounded-lg" style={{ minWidth: 90 }} value={form.items[i].unit_price} onChange={e => updateItem(i, 'unit_price', e.target.value)} /></td>
                    <td className="px-1 py-1">
                      <input
                        type="number"
                        className="input-field text-xs py-1.5 px-2 rounded-lg text-emerald-700 dark:text-emerald-400 font-semibold"
                        style={{ minWidth: 90 }}
                        value={form.items[i].total_price}
                        onChange={e => updateItem(i, 'total_price', e.target.value)}
                        placeholder="خودکار"
                      />
                    </td>
                  </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-surface-2 border-t-2 border-primary-500/40">
                  <td colSpan={6} className="px-4 py-2.5 text-left">
                    <span className="text-ink-muted text-xs ml-2">جمع کل:</span>
                    <span className="text-accent font-extrabold text-sm">{totalAmount.toLocaleString('fa')} ؋</span>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-surface-2/70 border border-line rounded-2xl p-4">
            <div>
              <label className="label flex items-center justify-between gap-2">
                <span>وزن کل (اختیاری)</span>
                <label className="flex items-center gap-1.5 text-xs text-ink-muted font-normal cursor-pointer">
                  <input type="checkbox" className="accent-primary-500" checked={form.show_total_weight}
                    onChange={e => setForm(p => ({ ...p, show_total_weight: e.target.checked }))} />
                  توی چاپ نشون بده
                </label>
              </label>
              <div className="flex gap-2">
                <input className="input-field" placeholder="مثلاً 536"
                  value={form.total_weight} onChange={e => setForm(p => ({ ...p, total_weight: e.target.value }))} />
                <button type="button" className="btn-secondary text-xs px-3 whitespace-nowrap"
                  onClick={() => setForm(p => ({ ...p, total_weight: suggestTotalWeight() }))}>
                  🔄 خودکار
                </button>
              </div>
            </div>
            <div>
              <label className="label flex items-center justify-between gap-2">
                <span>تعداد کل (اختیاری)</span>
                <label className="flex items-center gap-1.5 text-xs text-ink-muted font-normal cursor-pointer">
                  <input type="checkbox" className="accent-primary-500" checked={form.show_total_quantity}
                    onChange={e => setForm(p => ({ ...p, show_total_quantity: e.target.checked }))} />
                  توی چاپ نشون بده
                </label>
              </label>
              <div className="flex gap-2">
                <input className="input-field" placeholder="مثلاً ۱۰۰ عدد، ۷ بوجی"
                  value={form.total_quantity} onChange={e => setForm(p => ({ ...p, total_quantity: e.target.value }))} />
                <button type="button" className="btn-secondary text-xs px-3 whitespace-nowrap"
                  onClick={() => setForm(p => ({ ...p, total_quantity: suggestTotalQuantity() }))}>
                  🔄 خودکار
                </button>
              </div>
            </div>
          </div>
          <p className="text-ink-faint text-xs -mt-2 leading-5">
            دکمه «🔄 خودکار» تعدادهای هم‌نوع (بوجی با بوجی، بسته با بسته، عدد با عدد) را جمع می‌زند — اما همیشه می‌توانید دستی ویرایش کنید.
          </p>

          <div>
            <label className="label">توضیحات</label>
            <textarea className="input-field" rows={2} value={form.notes}
              onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="submit" className="btn-primary flex-1 justify-center py-2.5">{form.id ? 'ذخیره تغییرات' : 'ثبت فاکتور'}</button>
            <button type="button" className="btn-secondary flex-1 justify-center py-2.5" onClick={() => setModal(null)}>انصراف</button>
          </div>
        </form>
      </Modal>

      {/* مودال مشاهده و چاپ — استفاده مجدد از InvoiceSheet */}
      <Modal open={modal === 'view'} onClose={() => setModal(null)} title="پیش‌نمایش فاکتور" size="xl">
        {viewInv && (
          <>
            <div className="flex flex-wrap justify-end gap-3 mb-4 pb-3 border-b border-line">
              <button className="btn-secondary" onClick={handleDownloadPdf} disabled={downloadingPdf}>
                {downloadingPdf ? 'در حال ساخت PDF...' : '⬇️ دانلود مستقیم PDF'}
              </button>
              <button className="btn-primary" onClick={handlePrint}>🖨️ چاپ (از مرورگر)</button>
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

      <ConfirmModal
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        message={toDelete ? `آیا از حذف فاکتور شماره #${toDelete.bill_number} مطمئن هستید؟` : ''}
      />
    </div>
  );
}
