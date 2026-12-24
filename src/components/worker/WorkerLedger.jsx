import React, { useEffect, useMemo, useState } from 'react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { Spinner, EmptyState, ConfirmModal, formatAmount } from '../ui';
import {
  JALALI_MONTHS, jalaliMonthLength, fromJalaliParts, toJalaliParts, toShamsi, todayISO,
} from '../../utils/jalali';
import { jobLabel, unitText } from '../../utils/workerJobs';

const WEEKDAYS = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه'];
const ORD = ['اول', 'دوم', 'سوم', 'چهارم', 'پنجم', 'ششم'];

const weekdayOf = iso => WEEKDAYS[new Date(`${iso}T00:00:00`).getDay()];

function dayStatus(d) {
  if (d.day_part === 'absent' || d.status === 'absent') return 'غایب';
  if (d.day_part === 'full') return 'روز کامل';
  if (d.day_part === 'half') return 'نیم‌روز';
  if (d.day_part === 'hours') return `${d.hours_worked} ساعت`;
  if (d.status === 'present') return d.hours_worked > 0 ? `${d.hours_worked} ساعت` : 'حاضر';
  return '—';
}

// دفتر حساب کارگر به تفکیک ماه و هفته (شنبه تا جمعه)
export default function WorkerLedger({ url, onEditDay, reloadKey = 0, variant = 'admin' }) {
  const portal = variant === 'portal';
  const S = portal ? {
    select: 'portal-input !w-auto',
    week: 'portal-card overflow-hidden',
    summary: 'cursor-pointer px-4 py-3.5 flex flex-wrap items-center justify-between gap-2 bg-gold/10 hover:bg-gold/15 transition-colors',
    wrap: 'overflow-x-auto',
    table: 'w-full text-sm border-collapse',
    headRow: 'bg-gold/5 text-gold-text text-xs border-b border-gold/20',
    th: 'text-right font-semibold px-3 py-2.5 whitespace-nowrap',
    td: 'px-3 py-2.5 border-t border-gold/15 align-top ',
    balance: 'text-gold-text',
  } : {
    select: 'input-field !w-auto',
    week: 'glass rounded-2xl overflow-hidden',
    summary: 'cursor-pointer px-4 py-3.5 flex flex-wrap items-center justify-between gap-2 bg-surface-2/80 hover:bg-surface-2 transition-colors',
    wrap: 'table-wrapper !rounded-none !border-0 !border-t !border-line',
    table: 'milad-table',
    headRow: '',
    th: '',
    td: '',
    balance: 'text-emerald-600 dark:text-emerald-400',
  };

  const [jy0, jm0] = toJalaliParts(todayISO());
  const [jy, setJy] = useState(jy0);
  const [jm, setJm] = useState(jm0);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  const [delPayId, setDelPayId] = useState(null);

  const len = jalaliMonthLength(jy, jm);
  const from = fromJalaliParts(jy, jm, 1);
  const to = fromJalaliParts(jy, jm, len);

  useEffect(() => {
    let cancelled = false;
    setLoading(true); setError('');
    api.get(url, { params: { from, to } })
      .then(r => { if (!cancelled) setData(r.data); })
      .catch(e => { if (!cancelled) { setData(null); setError(e.response?.data?.message || 'خطا در دریافت اطلاعات'); } })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [url, from, to, reloadKey, tick]);

  const weeks = useMemo(() => {
    const out = [];
    let cur = null;
    for (let d = 1; d <= len; d++) {
      const iso = fromJalaliParts(jy, jm, d);
      const dow = new Date(`${iso}T00:00:00`).getDay();
      if (!cur || dow === 6) { cur = { dates: [] }; out.push(cur); }
      cur.dates.push(iso);
    }
    return out;
  }, [jy, jm, len]);

  const confirmDelPayment = async () => {
    try {
      await api.delete(`${url.replace('/ledger', '')}/payments/${delPayId}`);
      toast.success('پرداخت حذف شد');
      setDelPayId(null);
      setTick(t => t + 1);
    } catch (e) { toast.error(e.response?.data?.message || 'خطا'); }
  };

  const monthYearPicker = (
    <div className="flex flex-wrap gap-2 mb-4">
      <select className={S.select} value={jm} onChange={e => setJm(Number(e.target.value))}>
        {JALALI_MONTHS.map((n, i) => <option key={i} value={i + 1}>{n}</option>)}
      </select>
      <select className={S.select} value={jy} onChange={e => setJy(Number(e.target.value))}>
        {Array.from({ length: 6 }, (_, i) => jy0 - 4 + i).map(y => <option key={y} value={y}>{y}</option>)}
      </select>
    </div>
  );

  if (error) {
    return (
      <div className="rounded-xl p-5 bg-orange-500/10 border border-orange-500/30 text-orange-700 dark:text-orange-300 text-sm">
        {error}
      </div>
    );
  }

  const days = data?.days || [];
  const pays = data?.payments || [];
  let running = data?.opening_balance || 0;

  return (
    <div>
      {monthYearPicker}
      {loading || !data ? <Spinner /> : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5 tabular-nums">
            <Box portal={portal} title="مانده از ماه‌های قبل" value={data.opening_balance} />
            <Box portal={portal} title={`کار ${JALALI_MONTHS[jm - 1]}`} value={data.totals.earned} color="text-ink" />
            <Box portal={portal} title="پرداخت‌شده" value={data.totals.given} color="text-amber-600 dark:text-amber-400" />
            <Box portal={portal} title="مانده (طلب کارگر)" value={data.totals.closing_balance} color={S.balance} strong />
          </div>

          {days.length === 0 && pays.length === 0 && <EmptyState message="در این ماه چیزی ثبت نشده است." />}

          <div className="space-y-3">
            {weeks.map((w, wi) => {
              const wDays = days.filter(d => w.dates.includes(d.date));
              const wPays = pays.filter(p => w.dates.includes(p.date));
              if (wDays.length === 0 && wPays.length === 0) return null;
              const earned = wDays.reduce((s, d) => s + d.total, 0);
              const given = wPays.reduce((s, p) => s + Number(p.amount), 0);
              running += earned - given;
              return (
                <details key={wi} open className={S.week}>
                  <summary className={`${S.summary} tabular-nums`}>
                    <span className="text-ink font-bold text-sm">
                      هفته‌ی {ORD[wi]} {JALALI_MONTHS[jm - 1]}
                      <span className="text-ink-muted font-normal text-xs mr-2">
                        {toShamsi(w.dates[0])} تا {toShamsi(w.dates[w.dates.length - 1])}
                      </span>
                    </span>
                    <span className="text-xs text-ink-2">
                      کار: <b className="text-ink">{formatAmount(Math.round(earned))}</b>
                      {' · '}پرداخت: <b className="text-amber-600 dark:text-amber-400">{formatAmount(Math.round(given))}</b>
                      {' · '}مانده: <b className={S.balance}>{formatAmount(Math.round(running))}</b>
                    </span>
                  </summary>

                  <div className={S.wrap}>
                    <table className={S.table}>
                      <thead><tr className={S.headRow}>
                        {['روز', 'حضور', 'مزد', 'کانتورات', 'جمع', 'شرح کار'].map(h => <th key={h} className={S.th}>{h}</th>)}
                        {onEditDay && <th className={S.th}></th>}
                      </tr></thead>
                      <tbody>
                        {wDays.map(d => (
                          <tr key={d.date}>
                            <td className={S.td + 'text-ink text-xs font-medium whitespace-nowrap'}>
                              {weekdayOf(d.date)}<br /><span className="text-ink-faint font-normal">{toShamsi(d.date)}</span>
                            </td>
                            <td className={S.td + 'text-ink-2 text-xs'}>{dayStatus(d)}</td>
                            <td className={S.td + 'text-ink-2 text-xs'}>{d.wage_amount ? formatAmount(Math.round(d.wage_amount)) : '—'}</td>
                            <td className={S.td + 'text-ink-2 text-xs'}>
                              {d.jobs.length === 0 ? '—' : d.jobs.map((j, i) => (
                                <div key={i}>{jobLabel(j)}: {Number(j.quantity)} {unitText(j)} × {Number(j.unit_price)} = <b>{formatAmount(Math.round(j.amount))}</b></div>
                              ))}
                            </td>
                            <td className={S.td + S.balance + ' text-sm font-bold whitespace-nowrap'}>{formatAmount(Math.round(d.total))}</td>
                            <td className={S.td + 'text-ink-muted text-xs max-w-[200px]'}>{d.note || '—'}</td>
                            {onEditDay && (
                              <td className={S.td}>
                                <button type="button" className="text-amber-600 dark:text-amber-400 hover:underline text-xs font-semibold" onClick={() => onEditDay(d.date)}>
                                  ویرایش
                                </button>
                              </td>
                            )}
                          </tr>
                        ))}
                        {wPays.map(p => (
                          <tr key={`p${p.id}`} className="bg-amber-500/10">
                            <td className={S.td + 'text-ink text-xs font-medium whitespace-nowrap'}>
                              {weekdayOf(p.date)}<br /><span className="text-ink-faint font-normal">{toShamsi(p.date)}</span>
                            </td>
                            <td colSpan={3} className={S.td + 'text-amber-700 dark:text-amber-400 text-xs font-semibold'}>
                              {p.kind === 'payment' ? '💰 پرداخت حقوق' : '💵 مساعده'}
                            </td>
                            <td className={S.td + 'text-amber-700 dark:text-amber-400 text-sm font-bold whitespace-nowrap'}>
                              − {formatAmount(Math.round(p.amount))}
                            </td>
                            <td className={S.td + 'text-ink-muted text-xs'}>{p.note || '—'}</td>
                            {onEditDay && (
                              <td className={S.td}>
                                <button type="button" className="text-red-600 dark:text-red-400 hover:underline text-xs font-semibold" onClick={() => setDelPayId(p.id)}>
                                  حذف
                                </button>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </details>
              );
            })}
          </div>
        </>
      )}

      <ConfirmModal
        open={!!delPayId}
        onClose={() => setDelPayId(null)}
        onConfirm={confirmDelPayment}
        message="آیا از حذف این پرداخت مطمئن هستید؟"
      />
    </div>
  );
}

function Box({ title, value, color = 'text-ink-2', strong, portal }) {
  const cls = portal
    ? (strong ? 'border-gold/55 bg-gold/15' : 'border-gold/25 bg-portal-input/70')
    : (strong ? 'border-emerald-500/35 bg-emerald-500/10' : 'border-line bg-surface-2/70');
  return (
    <div className={`rounded-xl p-3.5 border ${cls}`}>
      <p className="text-ink-muted text-xs mb-1">{title}</p>
      <p className={`font-extrabold text-sm sm:text-base ${color}`}>{formatAmount(Math.round(value))}</p>
    </div>
  );
}
