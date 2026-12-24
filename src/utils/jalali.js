// تبدیل تاریخ میلادی به شمسی (جلالی) — بدون نیاز به پکیج خارجی
// الگوریتم استاندارد تبدیل گرگوری به جلالی

// تاریخ امروز به فرمت میلادی YYYY-MM-DD (بدون مشکل timezone) — برای مقدار پیش‌فرض فیلدهای تاریخ اجباری
export function todayISO() {
  const d = new Date();
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function div(a, b) { return Math.trunc(a / b); }

function gregorianToJalali(gy, gm, gd) {
  const g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  let jy = gy <= 1600 ? 0 : 979;
  gy -= gy <= 1600 ? 621 : 1600;
  const gy2 = gm > 2 ? gy + 1 : gy;
  let days = 365 * gy + div(gy2 + 3, 4) - div(gy2 + 99, 100) + div(gy2 + 399, 400) - 80 + gd + g_d_m[gm - 1];
  jy += 33 * div(days, 12053);
  days %= 12053;
  jy += 4 * div(days, 1461);
  days %= 1461;
  if (days > 365) {
    jy += div(days - 1, 365);
    days = (days - 1) % 365;
  }
  let jm, jd;
  if (days < 186) {
    jm = 1 + div(days, 31);
    jd = 1 + (days % 31);
  } else {
    jm = 7 + div(days - 186, 30);
    jd = 1 + ((days - 186) % 30);
  }
  return [jy, jm, jd];
}

// تبدیل تاریخ شمسی به میلادی (برای فرستادن به بک‌اند که MySQL DATE می‌خواد)
function jalaliToGregorian(jy, jm, jd) {
  jy += 1595;
  let days = -355668 + (365 * jy) + (Math.trunc(jy / 33) * 8) + Math.trunc(((jy % 33) + 3) / 4) + jd +
    ((jm < 7) ? (jm - 1) * 31 : ((jm - 7) * 30) + 186);
  let gy = 400 * Math.trunc(days / 146097);
  days %= 146097;
  if (days > 36524) {
    gy += 100 * Math.trunc(--days / 36524);
    days %= 36524;
    if (days >= 365) days++;
  }
  gy += 4 * Math.trunc(days / 1461);
  days %= 1461;
  if (days > 365) {
    gy += Math.trunc((days - 1) / 365);
    days = (days - 1) % 365;
  }
  let gd = days + 1;
  const isLeapG = (y) => (y % 4 === 0 && y % 100 !== 0) || (y % 400 === 0);
  const monthLens = [0, 31, isLeapG(gy) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let gm = 1;
  while (gm <= 12 && gd > monthLens[gm]) { gd -= monthLens[gm]; gm++; }
  return [gy, gm, gd];
}

// آیا سال شمسی کبیسه است (اسفند ۳۰ روزه)؟ — تقریب استاندارد چرخه ۳۳ ساله
function isLeapJalali(jy) {
  const cycle = ((jy % 33) + 33) % 33;
  return [1, 5, 9, 13, 17, 22, 26, 30].includes(cycle);
}

const MONTHS = ['حمل','ثور','جوزا','سرطان','اسد','سنبله','میزان','عقرب','قوس','جدی','دلو','حوت'];

export function jalaliMonthLength(jy, jm) {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  return isLeapJalali(jy) ? 30 : 29;
}

export { jalaliToGregorian, gregorianToJalali };
export const JALALI_MONTHS = MONTHS;

// گرفتن [jy, jm, jd] از یه رشته تاریخ میلادی 'YYYY-MM-DD'؛ اگه خالی بود امروز رو برمی‌گردونه
export function toJalaliParts(dateInput) {
  const d = dateInput ? new Date(dateInput) : new Date();
  if (isNaN(d.getTime())) return gregorianToJalali(new Date().getFullYear(), new Date().getMonth() + 1, new Date().getDate());
  return gregorianToJalali(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

// ساخت رشته تاریخ میلادی 'YYYY-MM-DD' از اجزای شمسی، برای فرستادن به بک‌اند
export function fromJalaliParts(jy, jm, jd) {
  const [gy, gm, gd] = jalaliToGregorian(Number(jy), Number(jm), Number(jd));
  const pad = n => String(n).padStart(2, '0');
  return `${gy}-${pad(gm)}-${pad(gd)}`;
}

// ورودی: 'YYYY-MM-DD' یا هر چیزی که new Date بفهمه، خروجی: '۱۴۰۳/۰۴/۲۶' یا با نام ماه
export function toShamsi(dateInput, withMonthName = false) {
  if (!dateInput) return '—';
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return dateInput; // اگه قابل تبدیل نبود همون مقدار خام رو نشون بده
  const [jy, jm, jd] = gregorianToJalali(d.getFullYear(), d.getMonth() + 1, d.getDate());
  const toFa = n => String(n).replace(/\d/g, x => '۰۱۲۳۴۵۶۷۸۹'[x]);
  if (withMonthName) return `${toFa(jd)} ${MONTHS[jm - 1]} ${toFa(jy)}`;
  const pad = n => String(n).padStart(2, '0');
  return toFa(`${jy}/${pad(jm)}/${pad(jd)}`);
}
