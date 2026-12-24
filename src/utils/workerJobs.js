// فهرست کارهای کانتورات — برای اضافه‌کردن نوع جدید فقط یک خط به این لیست اضافه کن
// (گزینه‌ی «سایر» همیشه آخر بماند؛ کاربر خودش اسم کار را می‌نویسد)
export const JOB_TYPES = [
  { value: 'koura',    label: 'کوره' },
  { value: 'qichi',    label: 'قیچی' },
  { value: 'joshkari', label: 'جوش‌کاری' },
  { value: 'other',    label: 'سایر' },
];

export const UNITS = [
  { value: 'kg',    label: 'کیلو' },
  { value: 'piece', label: 'دانه' },
  { value: 'other', label: 'سایر' },
];

export const DAY_PARTS = [
  { value: 'full',   label: 'روز کامل' },
  { value: 'half',   label: 'نیم‌روز' },
  { value: 'hours',  label: 'ساعتی' },
  { value: 'absent', label: 'غایب' },
];

export const jobLabel = j =>
  j.job_type === 'other' ? (j.job_label || 'سایر') : (JOB_TYPES.find(t => t.value === j.job_type)?.label || j.job_type);

export const unitText = j =>
  j.unit === 'other' ? (j.unit_label || 'واحد') : (UNITS.find(u => u.value === j.unit)?.label || j.unit);

// همان فرمول سرور، فقط برای نمایش زنده‌ی مبلغ قبل از ثبت (مبلغ نهایی را سرور حساب می‌کند)
export function previewWage(worker, dayPart, hours) {
  if (!dayPart || dayPart === 'absent' || worker.work_type === 'contract') return 0;
  const dayH = Number(worker.day_hours) || 8;
  const daily = Number(worker.daily_rate) || 0;
  const hourly = Number(worker.hourly_rate) || 0;
  const full = daily > 0 ? daily : hourly * dayH;
  if (dayPart === 'full') return full;
  if (dayPart === 'half') return full / 2;
  const h = Number(hours) || 0;
  return hourly > 0 ? h * hourly : (daily > 0 ? daily * h / dayH : 0);
}
