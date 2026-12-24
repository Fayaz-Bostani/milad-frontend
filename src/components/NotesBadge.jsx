import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../utils/api';

// عدد کوچک «یادداشت تازه» کنار منوی یادداشت‌ها
export default function NotesBadge() {
  const [n, setN] = useState(0);
  const location = useLocation();

  useEffect(() => {
    let alive = true;
    const load = () => api.get('/notes/unread-count').then(r => { if (alive) setN(r.data.count); }).catch(() => {});
    load();
    const t = setInterval(load, 60000);
    window.addEventListener('notes-changed', load);
    return () => { alive = false; clearInterval(t); window.removeEventListener('notes-changed', load); };
  }, [location.pathname]);

  if (!n) return null;
  return (
    <span className="mr-auto min-w-[1.25rem] h-5 px-1.5 rounded-full bg-red-500 text-white text-[11px] font-bold flex items-center justify-center shadow-sm">
      {n > 99 ? '99+' : n}
    </span>
  );
}
