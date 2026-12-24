import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import { toShamsi } from '../../utils/jalali';

const timeOf = iso => {
  const d = new Date(iso);
  return isNaN(d) ? '' : d.toLocaleTimeString('fa-AF', { hour: '2-digit', minute: '2-digit' });
};

// زنگ اعلان‌ها (فقط مالک و ادمین): هر ۳۰ ثانیه چک می‌کند و اگر سفارش تازه آمد، پیام نشان می‌دهد
export default function NotificationBell() {
  const navigate = useNavigate();
  const [data, setData] = useState({ items: [], unread: 0 });
  const [open, setOpen] = useState(false);
  const lastUnread = useRef(null);
  const box = useRef(null);

  const load = async () => {
    try {
      const r = await api.get('/notifications');
      if (lastUnread.current !== null && r.data.unread > lastUnread.current && r.data.items[0]) {
        toast(`🛒 ${r.data.items[0].message}`, { duration: 8000 });
      }
      lastUnread.current = r.data.unread;
      setData(r.data);
    } catch { /* بی‌صدا رد می‌شویم */ }
  };

  useEffect(() => {
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const close = e => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    const onKey = e => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const openItem = async n => {
    try { if (!n.is_read) await api.patch(`/notifications/${n.id}/read`); } catch {}
    setOpen(false);
    navigate('/orders');
    load();
  };

  const readAll = async () => {
    try { await api.patch('/notifications/read-all'); } catch {}
    load();
  };

  return (
    <div className="relative" ref={box}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-label="اعلان‌ها"
        title="اعلان‌ها"
        className="relative inline-flex items-center justify-center w-9 h-9 text-ink-2 hover:text-ink bg-surface-2 hover:bg-surface-3 border border-line rounded-xl transition-all active:scale-95"
      >
        <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 10-12 0v3.2a2 2 0 01-.6 1.4L4 17h5m6 0a3 3 0 11-6 0" />
        </svg>
        {data.unread > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center shadow-sm ring-2 ring-surface">
            {data.unread > 9 ? '9+' : data.unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute left-0 top-full mt-2 w-80 max-w-[88vw] z-50 rounded-2xl border border-line bg-surface shadow-elevated overflow-hidden scale-in">
          <div className="flex items-center justify-between px-4 py-3 border-b border-line bg-surface-2/60">
            <span className="text-ink font-bold text-sm">اعلان‌ها</span>
            {data.unread > 0 && (
              <button type="button" onClick={readAll} className="text-accent text-xs font-semibold hover:underline">
                همه خوانده شد
              </button>
            )}
          </div>
          <div className="max-h-96 overflow-y-auto divide-y divide-line/60">
            {data.items.length === 0 && (
              <p className="text-ink-faint text-sm text-center py-8">اعلانی نیست</p>
            )}
            {data.items.map(n => (
              <button
                type="button"
                key={n.id}
                onClick={() => openItem(n)}
                className={`w-full text-right px-4 py-3 hover:bg-surface-2 transition-colors ${n.is_read ? 'opacity-65' : 'bg-primary-500/5'}`}
              >
                <p className="text-ink text-sm leading-6">
                  {!n.is_read && <span className="inline-block w-2 h-2 rounded-full bg-red-500 ml-2 align-middle" />}
                  🛒 {n.message}
                </p>
                <p className="text-ink-faint text-xs mt-1">{toShamsi(n.created_at)} — {timeOf(n.created_at)}</p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
