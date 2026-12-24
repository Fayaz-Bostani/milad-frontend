import React, { useEffect, useState } from 'react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { Modal, ConfirmModal, JalaliDateSelect, formatAmount } from '../ui';
import { todayISO } from '../../utils/jalali';
import { JOB_TYPES, UNITS, DAY_PARTS, previewWage } from '../../utils/workerJobs';

const emptyJob = () => ({ job_type: 'koura', job_label: '', quantity: '', unit: 'kg', unit_label: '', unit_price: '' });

// ثبت یا ویرایش کار یک روز یک کارگر: حضور/ساعت + کارهای کانتورات + شرح کار
export default function WorkerDayEntry({ open, onClose, worker, initialDate, onSaved }) {
  const [date, setDate] = useState(todayISO());
  const [dayPart, setDayPart] = useState('full');
  const [hours, setHours] = useState('');
  const [note, setNote] = useState('');
  const [jobs, setJobs] = useState([]);
  const [exists, setExists] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const hasWage = worker && worker.work_type !== 'contract';
  const hasContract = worker && ['contract', 'both'].includes(worker.work_type);

  useEffect(() => { if (open) setDate(initialDate || todayISO()); }, [open, initialDate]);

  useEffect(() => {
    if (!open || !worker) return;
    let cancelled = false;
    api.get(`/workers/${worker.id}/day`, { params: { date } }).then(r => {
      if (cancelled) return;
      const { attendance, jobs: js } = r.data;
      setExists(!!attendance || js.length > 0);
      setDayPart(attendance?.day_part || (hasWage ? 'full' : ''));
      setHours(attendance?.day_part === 'hours' ? String(attendance.hours_worked) : '');
      setNote(attendance?.note || '');
      setJobs(js.map(j => ({
        job_type: j.job_type, job_label: j.job_label || '', quantity: String(j.quantity),
        unit: j.unit, unit_label: j.unit_label || '', unit_price: String(j.unit_price),
      })));
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [open, worker, date, hasWage]);

  if (!worker) return null;

  const setJob = (i, key, val) => setJobs(p => p.map((j, idx) => idx === i ? { ...j, [key]: val } : j));
  const jobTotal = j => (Number(j.quantity) || 0) * (Number(j.unit_price) || 0);
  const wage = hasWage ? previewWage(worker, dayPart, hours) : 0;
  const contractSum = jobs.reduce((s, j) => s + jobTotal(j), 0);

  const save = async e => {
    e.preventDefault();
    if (dayPart === 'hours' && !(Number(hours) > 0)) return toast.error('ساعت کار را وارد کن');
    setBusy(true);
    try {
      await api.post('/workers/day-entry', {
        worker_id: worker.id, date,
        day_part: hasWage ? dayPart : '',
        hours, note,
        jobs: jobs.filter(j => Number(j.quantity) > 0),
      });
      toast.success('کار روز ثبت شد');
      onSaved && onSaved();
      onClose();
    } catch (err) { toast.error(err.response?.data?.message || 'خطا'); }
    finally { setBusy(false); }
  };

  const removeDay = async () => {
    try {
      await api.delete(`/workers/${worker.id}/day`, { params: { date } });
      toast.success('حذف شد');
      setConfirmRemove(false);
      onSaved && onSaved();
      onClose();
    } catch (err) { toast.error(err.response?.data?.message || 'خطا'); }
  };

  return (
    <>
      <Modal open={open} onClose={onClose} title={`ثبت کار روز — ${worker.full_name}`} size="lg">
        <form onSubmit={save} className="space-y-5">
          <div>
            <label className="label">تاریخ</label>
            <JalaliDateSelect value={date} onChange={setDate} required />
            {exists && (
              <p className="text-amber-600 dark:text-amber-400 text-xs mt-2 font-medium">
                این روز قبلاً ثبت شده؛ با ذخیره، همان ویرایش می‌شود.
              </p>
            )}
          </div>

          {hasWage && (
            <div>
              <label className="label">حضور (مزد روزانه)</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {DAY_PARTS.map(p => (
                  <button
                    type="button"
                    key={p.value}
                    onClick={() => setDayPart(p.value)}
                    className={`rounded-xl py-2.5 text-sm font-medium border transition-all ${
                      dayPart === p.value
                        ? 'bg-primary-600 border-primary-600 text-white shadow-sm'
                        : 'bg-surface-2 border-line text-ink-2 hover:border-line-strong'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              {dayPart === 'hours' && (
                <div className="mt-3">
                  <label className="label">چند ساعت کار کرد؟</label>
                  <input type="number" step="0.5" min="0" className="input-field" value={hours}
                    onChange={e => setHours(e.target.value)} />
                </div>
              )}
              <p className="text-ink-muted text-xs mt-2.5">
                یک روز کامل = {worker.day_hours || 8} ساعت. مزد این روز:{' '}
                <span className="text-emerald-600 dark:text-emerald-400 font-bold">{formatAmount(Math.round(wage))}</span>
                {!(Number(worker.daily_rate) > 0 || Number(worker.hourly_rate) > 0) && (
                  <span className="text-red-600 dark:text-red-400"> — نرخ روزانه یا ساعتی این کارگر تعریف نشده</span>
                )}
              </p>
            </div>
          )}

          {hasContract && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="label !mb-0">کارهای کانتورات</label>
                <button type="button" className="btn-secondary text-xs px-3 py-1.5"
                  onClick={() => setJobs(p => [...p, emptyJob()])}>+ افزودن کار</button>
              </div>
              {jobs.length === 0 && <p className="text-ink-faint text-xs">کاری اضافه نشده.</p>}
              <div className="space-y-3">
                {jobs.map((j, i) => (
                  <div key={i} className="bg-surface-2/80 rounded-xl p-3.5 space-y-2.5 border border-line">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <select className="input-field" value={j.job_type} onChange={e => setJob(i, 'job_type', e.target.value)}>
                        {JOB_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                      </select>
                      {j.job_type === 'other'
                        ? <input className="input-field" placeholder="اسم کار را بنویس" value={j.job_label}
                            onChange={e => setJob(i, 'job_label', e.target.value)} />
                        : <div className="hidden sm:block" />}
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="label text-xs">مقدار</label>
                        <input type="number" step="0.01" min="0" className="input-field" value={j.quantity}
                          onChange={e => setJob(i, 'quantity', e.target.value)} />
                      </div>
                      <div>
                        <label className="label text-xs">واحد</label>
                        <select className="input-field" value={j.unit} onChange={e => setJob(i, 'unit', e.target.value)}>
                          {UNITS.map(u => <option key={u.value} value={u.value}>{u.label}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="label text-xs">{j.unit === 'other' ? 'اسم واحد' : 'قیمت هر واحد'}</label>
                        {j.unit === 'other'
                          ? <input className="input-field" placeholder="مثلاً متر" value={j.unit_label}
                              onChange={e => setJob(i, 'unit_label', e.target.value)} />
                          : <input type="number" step="0.01" min="0" className="input-field" value={j.unit_price}
                              onChange={e => setJob(i, 'unit_price', e.target.value)} />}
                      </div>
                    </div>
                    {j.unit === 'other' && (
                      <div>
                        <label className="label text-xs">قیمت هر واحد</label>
                        <input type="number" step="0.01" min="0" className="input-field" value={j.unit_price}
                          onChange={e => setJob(i, 'unit_price', e.target.value)} />
                      </div>
                    )}
                    <div className="flex items-center justify-between text-sm pt-1">
                      <span className="text-ink-muted">
                        جمع این کار: <span className="text-emerald-600 dark:text-emerald-400 font-bold">{formatAmount(Math.round(jobTotal(j)))}</span>
                      </span>
                      <button type="button" className="text-red-600 dark:text-red-400 hover:underline text-xs font-medium"
                        onClick={() => setJobs(p => p.filter((_, idx) => idx !== i))}>حذف</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="label">شرح کار (اختیاری)</label>
            <textarea className="input-field" rows={2} value={note} onChange={e => setNote(e.target.value)}
              placeholder="مثلاً: دروازه‌ها را جوش داد و رنگ کرد" />
          </div>

          <div className="bg-emerald-500/10 border border-emerald-500/25 rounded-xl px-4 py-3 flex items-center justify-between">
            <span className="text-ink-2 text-sm font-medium">جمع حق این روز</span>
            <span className="text-emerald-700 dark:text-emerald-400 font-extrabold text-base">{formatAmount(Math.round(wage + contractSum))}</span>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button type="submit" disabled={busy} className="btn-primary flex-1 justify-center py-2.5">
              {busy ? 'در حال ثبت...' : 'ثبت'}
            </button>
            {exists && (
              <button type="button" onClick={() => setConfirmRemove(true)} className="btn-danger px-4">
                حذف روز
              </button>
            )}
            <button type="button" className="btn-secondary flex-1 justify-center py-2.5" onClick={onClose}>
              انصراف
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={confirmRemove}
        onClose={() => setConfirmRemove(false)}
        onConfirm={removeDay}
        message="کل ثبت این روز برای این کارگر حذف شود؟"
      />
    </>
  );
}
