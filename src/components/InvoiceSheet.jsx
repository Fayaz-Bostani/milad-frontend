import React, { forwardRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { toShamsi } from '../utils/jalali';

const ROW_COUNT = 18; // تعداد سطرهای فاکتور (همان قالب چاپ پنل مدیر)

const MiladLogo = ({ size = 80 }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="invbg" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#1a1a2e"/>
        <stop offset="100%" stopColor="#0d0d1a"/>
      </radialGradient>
    </defs>
    <circle cx="50" cy="50" r="48" fill="url(#invbg)" stroke="#c9a84c" strokeWidth="2"/>
    {[0,30,60,90,120,150,180,210,240,270,300,330].map((deg, i) => (
      <rect key={i} x="47" y="4" width="6" height="14" rx="2" fill="#c9a84c" transform={`rotate(${deg} 50 50)`}/>
    ))}
    <circle cx="50" cy="50" r="32" fill="#1a1a2e" stroke="#c9a84c" strokeWidth="1.5"/>
    <text x="50" y="58" textAnchor="middle" fontSize="28" fontWeight="900" fill="#c9a84c" fontFamily="serif">M</text>
    <line x1="28" y1="68" x2="72" y2="68" stroke="#c9a84c" strokeWidth="1" opacity="0.6"/>
    <text x="50" y="76" textAnchor="middle" fontSize="6" fill="#c9a84c" fontFamily="sans-serif" letterSpacing="1">FARFORJA</text>
  </svg>
);

// قالب چاپ فاکتور برای مشتری (فقط‌خواندنی). ref به همین قالب وصل می‌شود تا چاپ و PDF بگیریم.
const InvoiceSheet = forwardRef(function InvoiceSheet({ invoice, items, logoSrc, onLogoError }, ref) {
  return (
    <div ref={ref} style={{ fontFamily: 'Vazirmatn, Arial, sans-serif', direction: 'rtl', background: '#fff', color: '#111', padding: '20px', minWidth: 700 }}>
      <div style={{ border: '11px solid #16a34a', borderRadius: 8, padding: 16, background: '#fff' }}>

        <div style={{ textAlign: 'center', borderBottom: '2px solid #3b82f6', paddingBottom: 12, marginBottom: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 8 }}>
            {logoSrc
              ? <img src={logoSrc} alt="لوگو" crossOrigin="anonymous" onError={onLogoError}
                  style={{ width: 90, height: 90, objectFit: 'cover', borderRadius: '50%' }} />
              : <MiladLogo size={90} />}
          </div>
          <p style={{ fontSize: 11, color: '#555', margin: '4px 0' }}>
            تولید کننده هر نوع گل از قبیل سیخ ۱۰ ملی، ۸ ملی، ۶ ملی و گل پتی و هر نوع سفارشات شما پذیرفته میشود
          </p>
          <p style={{ fontSize: 11, color: '#333', margin: '4px 0' }}>
            شماره های تماس: <strong>۰۷۷۵۳۵۵۸۲۴ — ۰۷۸۴۹۳۸۵۸۵</strong> &nbsp;|&nbsp; واتساپ: <strong>۰۷۸۵۷۸۹۲۱۵ — ۰۷۷۷۹۴۹۵۷۸</strong>
          </p>
          <div style={{ background: '#2563eb', color: '#fff', padding: '4px 16px', borderRadius: 4, display: 'inline-block', fontSize: 11, margin: '4px 0' }}>
            آدرس: جاده شهید مزاری، بالاتر از قلعه نو سرک کهنه
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, fontSize: 14 }}>
          <div><span style={{ fontWeight: 600 }}>نمبر بل: </span><span style={{ color: '#dc2626', fontWeight: 900, fontSize: 18 }}>{invoice.bill_number}</span></div>
          <div><span style={{ fontWeight: 600 }}>اسم مشتری: </span><span style={{ fontWeight: 900, fontSize: 16 }}>{invoice.customer_name}</span></div>
          <div><span style={{ fontWeight: 600 }}>تاریخ: </span><span style={{ fontWeight: 700 }}>{toShamsi(invoice.date)}</span></div>
        </div>

        <div style={{ border: '3px solid #1d4ed8', borderRadius: 6, padding: 3, background: '#1d4ed8', marginBottom: 12 }}>
          <div style={{ border: '2px solid #ffffff', borderRadius: 3, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr style={{ background: '#1d4ed8' }}>
                  {['شماره', 'اسم جنس', 'وزن', 'تعداد', 'قیمت فی', 'قیمت مجموعی'].map(h => (
                    <th key={h} style={{ border: '1px solid #1e40af', padding: '6px 8px', textAlign: 'right', fontWeight: 700, color: '#fff' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: Math.max(ROW_COUNT, ...items.map(x => x.row_number || 0)) }, (_, i) => {
                  const item = items.find(it => it.row_number === i + 1) || {};
                  return (
                    <tr key={i} style={{ background: i % 2 === 0 ? '#f9fafb' : '#fff' }}>
                      <td style={{ border: '1px solid #d1d5db', padding: '5px 8px', textAlign: 'center', color: '#6b7280', fontWeight: 600 }}>{i + 1}</td>
                      <td style={{ border: '1px solid #d1d5db', padding: '5px 8px', fontWeight: item.item_name ? 600 : 400, minWidth: 120 }}>{item.item_name || ''}</td>
                      <td style={{ border: '1px solid #d1d5db', padding: '5px 8px', textAlign: 'center' }}>{item.weight ? `${parseFloat(item.weight)} کیلو` : ''}</td>
                      <td style={{ border: '1px solid #d1d5db', padding: '5px 8px', textAlign: 'center' }}>{item.quantity || ''}</td>
                      <td style={{ border: '1px solid #d1d5db', padding: '5px 8px', textAlign: 'center' }}>{item.unit_price ? Number(item.unit_price).toLocaleString('fa') : ''}</td>
                      <td style={{ border: '1px solid #d1d5db', padding: '5px 8px', textAlign: 'center', fontWeight: 700, color: '#b45309' }}>{item.total_price ? Number(item.total_price).toLocaleString('fa') : ''}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ background: '#dc2626', color: '#fff', padding: '8px 24px', borderRadius: 6, fontWeight: 900, fontSize: 16 }}>
              جمع کل: {Number(invoice.total_amount).toLocaleString('fa')} افغانی
            </div>
            {(!!invoice.show_total_weight && invoice.total_weight > 0) && (
              <div style={{ fontSize: 12, color: '#333' }}>وزن کل: <strong>{Number(invoice.total_weight).toLocaleString('fa')} کیلو</strong></div>
            )}
            {(!!invoice.show_total_quantity && invoice.total_quantity) && (
              <div style={{ fontSize: 12, color: '#333' }}>تعداد کل: <strong>{invoice.total_quantity}</strong></div>
            )}
          </div>
          <div style={{ textAlign: 'center' }}>
            <p style={{ fontSize: 10, color: '#6b7280', marginBottom: 4 }}>تهیه و ترتیب: انجنیر فیاض بوستانی</p>
            <QRCodeSVG value={`${process.env.REACT_APP_PUBLIC_URL || window.location.origin}/catalog`} size={64} />
            <p style={{ fontSize: 9, color: '#9ca3af', marginTop: 2 }}>اسکن برای کاتالوگ</p>
          </div>
        </div>

        {invoice.notes && (
          <div style={{ marginTop: 10, borderTop: '1px solid #e5e7eb', paddingTop: 8, fontSize: 11, color: '#555' }}>
            <strong>توضیحات: </strong>{invoice.notes}
          </div>
        )}
      </div>
    </div>
  );
});

export default InvoiceSheet;
