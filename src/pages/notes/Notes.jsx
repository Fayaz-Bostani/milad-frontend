import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { Modal, Spinner, ConfirmModal, SearchInput, EmptyState } from '../../components/ui';
import { toShamsi } from '../../utils/jalali';

const sizeText = b => (b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
const safeName = s => String(s || 'یادداشت').replace(/[\\/:*?"<>|]/g, ' ').trim() || 'یادداشت';

const saveBlob = (blob, name) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export default function Notes() {
  const { user } = useAuth();
  const gold = user?.role === 'staff';
  const T = gold ? {
    card: 'portal-card hover:border-gold/60 hover:-translate-y-0.5',
    input: 'portal-input',
    btn: 'portal-btn',
    ghost: 'portal-ghost',
    tabOn: 'portal-tab-on',
    tabOff: 'portal-tab-off',
    accent: 'text-gold-text',
    variant: 'portal',
  } : {
    card: 'glass rounded-2xl hover:border-primary-500/45 hover:-translate-y-0.5',
    input: 'input-field',
    btn: 'btn-primary',
    ghost: 'btn-secondary text-xs py-1.5 px-3',
    tabOn: 'bg-primary-600 text-white border-primary-600 font-semibold',
    tabOff: 'bg-surface text-ink-2 border-line hover:text-ink hover:border-line-strong',
    accent: 'text-accent',
    variant: 'default',
  };

  const [tab, setTab] = useState('mine');
  const [mine, setMine] = useState(null);
  const [received, setReceived] = useState(null);
  const [recipients, setRecipients] = useState([]);
  const [q, setQ] = useState('');
  const [ed, setEd] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [fileToDelete, setFileToDelete] = useState(null);
  const [renameTarget, setRenameTarget] = useState(null); // { file, name }

  const load = async () => {
    try {
      const [a, b] = await Promise.all([api.get('/notes'), api.get('/notes/received')]);
      setMine(a.data); setReceived(b.data);
    } catch { toast.error('خطا در بارگذاری یادداشت‌ها'); setMine([]); setReceived([]); }
    window.dispatchEvent(new Event('notes-changed'));
  };

  useEffect(() => {
    load();
    api.get('/notes/recipients').then(r => setRecipients(r.data)).catch(() => {});
  }, []);

  const openNew = () => setEd({ id: null, mine: true, title: '', body: '', files: [], shareIds: [], queued: [] });

  const openNote = async id => {
    try {
      const r = await api.get(`/notes/${id}`);
      const n = r.data.note;
      setEd({
        id: n.id, mine: n.mine, title: n.title, body: n.body, files: r.data.files,
        shareIds: (r.data.shared_with || []).map(s => s.id), queued: [], ownerName: n.owner_name || '',
      });
      if (!n.mine) {
        window.dispatchEvent(new Event('notes-changed'));
        load();
      }
    } catch (e) { toast.error(e.response?.data?.message || 'یادداشت پیدا نشد'); }
  };

  const save = async () => {
    setSaving(true);
    let createdId = null;
    try {
      let id = ed.id;
      const payload = { title: ed.title, body: ed.body, share_with: ed.shareIds };
      if (id) await api.put(`/notes/${id}`, payload);
      else { const r = await api.post('/notes', payload); id = r.data.id; createdId = id; }
      if (ed.queued.length) {
        const fd = new FormData();
        ed.queued.forEach(f => fd.append('files', f));
        await api.post(`/notes/${id}/files`, fd);
      }
      toast.success('یادداشت ذخیره شد');
      setEd(null); load();
    } catch (e) {
      toast.error(e.response?.data?.message || 'خطا در ذخیره');
      if (createdId) { setEd(p => ({ ...p, id: createdId })); load(); }
    } finally { setSaving(false); }
  };

  const delNote = async () => {
    try {
      await api.delete(`/notes/${ed.id}`);
      toast.success('یادداشت حذف شد');
      setConfirmDel(false); setEd(null); load();
    } catch (e) { toast.error(e.response?.data?.message || 'خطا'); }
  };

  const leave = async () => {
    try {
      await api.delete(`/notes/received/${ed.id}`);
      toast.success('از دریافتی‌ها حذف شد');
      setEd(null); load();
    } catch (e) { toast.error(e.response?.data?.message || 'خطا'); }
  };

  const downloadFile = async f => {
    try {
      const r = await api.get(`/notes/files/${f.id}/download`, { responseType: 'blob' });
      saveBlob(r.data, f.download_name);
    } catch { toast.error('خطا در دانلود فایل'); }
  };

  const submitRename = async e => {
    e.preventDefault();
    const trimmed = renameTarget?.name?.trim();
    if (!trimmed || trimmed === renameTarget.file.display_name) { setRenameTarget(null); return; }
    try {
      await api.patch(`/notes/files/${renameTarget.file.id}`, { display_name: trimmed });
      const r = await api.get(`/notes/${ed.id}`);
      setEd(p => ({ ...p, files: r.data.files }));
      setRenameTarget(null);
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'خطا'); }
  };

  const confirmRemoveFile = async () => {
    if (!fileToDelete) return;
    try {
      await api.delete(`/notes/files/${fileToDelete.id}`);
      setEd(p => ({ ...p, files: p.files.filter(x => x.id !== fileToDelete.id) }));
      setFileToDelete(null);
      load();
    } catch (e) { toast.error(e.response?.data?.message || 'خطا'); }
  };

  const downloadText = () => {
    const text = `${ed.title}\n\n${ed.body || ''}`;
    saveBlob(new Blob(['\ufeff' + text], { type: 'text/plain;charset=utf-8' }), `${safeName(ed.title)}.txt`);
  };

  const toggleShare = id => setEd(p => ({
    ...p,
    shareIds: p.shareIds.includes(id) ? p.shareIds.filter(x => x !== id) : [...p.shareIds, id],
  }));

  const filter = list => (list || []).filter(n => !q.trim() || `${n.title} ${n.preview || ''}`.includes(q.trim()));
  const unread = (received || []).filter(n => !n.is_read).length;

  const NoteCard = ({ n, rec }) => (
    <button type="button" onClick={() => openNote(n.id)} className={`${T.card} p-4 text-right w-full transition-all`}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-ink font-bold text-sm">{n.title}</p>
        {rec && !n.is_read && <span className="bg-red-500 text-white text-[11px] font-bold rounded-full px-2 py-0.5 shrink-0">تازه</span>}
      </div>
      {n.preview && <p className="text-ink-muted text-xs mt-2 leading-6 line-clamp-2">{n.preview}</p>}
      <div className="flex flex-wrap items-center gap-3 mt-3 text-xs text-ink-faint">
        <span>{toShamsi(n.updated_at)}</span>
        {rec && <span className={`${T.accent} font-semibold`}>از: {n.from_name}</span>}
        {n.file_count > 0 && <span>📎 {n.file_count}</span>}
        {!rec && n.share_count > 0 && <span>👥 {n.share_count}</span>}
      </div>
    </button>
  );

  const list = tab === 'mine' ? mine : received;

  return (
    <div className="fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3 mb-5">
        <div>
          <h1 className="text-ink text-xl sm:text-2xl font-black">یادداشت‌ها</h1>
          <p className="text-ink-muted text-xs mt-1">یادداشت بنویس، فایل ضمیمه کن و برای بقیه بفرست</p>
        </div>
        <button className={T.btn} onClick={openNew}>+ یادداشت جدید</button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-5 sm:items-center">
        <div className="flex gap-2 flex-wrap">
          {[['mine', 'یادداشت‌های من'], ['received', `دریافتی‌ها${unread ? ` (${unread} تازه)` : ''}`]].map(([k, v]) => (
            <button
              type="button"
              key={k}
              onClick={() => setTab(k)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all border ${tab === k ? T.tabOn : T.tabOff}`}
            >
              {v}
            </button>
          ))}
        </div>
        <SearchInput value={q} onChange={setQ} placeholder="جستجو..." variant={T.variant} className="sm:w-64 sm:mr-auto" />
      </div>

      {list === null ? <Spinner /> : filter(list).length === 0 ? (
        <EmptyState
          message={tab === 'mine' ? 'هنوز یادداشتی ننوشته‌ای.' : 'یادداشتی برایت فرستاده نشده.'}
          icon="📝"
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filter(list).map(n => <NoteCard key={n.id} n={n} rec={tab === 'received'} />)}
        </div>
      )}

      <Modal open={!!ed} onClose={() => !saving && setEd(null)} size="lg"
        title={!ed ? '' : ed.mine ? (ed.id ? 'ویرایش یادداشت' : 'یادداشت جدید') : 'یادداشت دریافتی'}>
        {ed && ed.mine && (
          <div className="space-y-4">
            <div>
              <label className="label">موضوع</label>
              <input className={T.input} value={ed.title} placeholder="اگر خالی بماند: یادداشت شماره ..."
                onChange={e => setEd(p => ({ ...p, title: e.target.value }))} />
            </div>
            <div>
              <label className="label">جزئیات</label>
              <textarea className={T.input} rows={7} value={ed.body}
                onChange={e => setEd(p => ({ ...p, body: e.target.value }))} />
            </div>

            <div>
              <label className="label">فایل‌ها</label>
              {ed.files.length === 0 && ed.queued.length === 0 && <p className="text-ink-faint text-xs mb-2">فایلی ضمیمه نشده</p>}
              <div className="space-y-2 mb-2">
                {ed.files.map(f => (
                  <div key={f.id} className="flex items-center justify-between gap-2 bg-surface-2 border border-line rounded-xl px-3 py-2 text-sm">
                    <span className="text-ink truncate">📎 {f.display_name} <span className="text-ink-faint text-xs">({sizeText(f.size)})</span></span>
                    <span className="flex gap-2.5 shrink-0">
                      <button type="button" className="text-xs text-ink-2 hover:text-ink font-medium" onClick={() => downloadFile(f)}>دانلود</button>
                      <button type="button" className="text-xs text-amber-600 dark:text-amber-400 hover:underline font-medium"
                        onClick={() => setRenameTarget({ file: f, name: f.display_name })}>تغییر نام</button>
                      <button type="button" className="text-xs text-red-600 dark:text-red-400 hover:underline font-medium"
                        onClick={() => setFileToDelete(f)}>حذف</button>
                    </span>
                  </div>
                ))}
                {ed.queued.map((f, i) => (
                  <div key={`q${i}`} className="flex items-center justify-between gap-2 bg-surface-2/60 border border-dashed border-line-strong rounded-xl px-3 py-2 text-sm">
                    <span className="text-ink-2 truncate">🆕 {f.name} <span className="text-ink-faint text-xs">({sizeText(f.size)}) — با ذخیره اضافه می‌شود</span></span>
                    <button type="button" className="text-xs text-red-600 dark:text-red-400 hover:underline shrink-0 font-medium"
                      onClick={() => setEd(p => ({ ...p, queued: p.queued.filter((_, j) => j !== i) }))}>برداشتن</button>
                  </div>
                ))}
              </div>
              <label className={`${T.ghost} inline-block cursor-pointer`}>
                + افزودن فایل
                <input type="file" multiple className="hidden"
                  onChange={e => { const fs = Array.from(e.target.files || []); setEd(p => ({ ...p, queued: [...p.queued, ...fs] })); e.target.value = ''; }} />
              </label>
              <p className="text-ink-faint text-xs mt-1.5">هر فایل حداکثر ۵ مگابایت. اسم پیش‌فرض فایل همان موضوع یادداشت است.</p>
            </div>

            <div>
              <label className="label">فرستادن برای</label>
              {recipients.length === 0 ? <p className="text-ink-faint text-xs">کس دیگری برای فرستادن نیست.</p> : (
                <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto">
                  {recipients.map(r => {
                    const on = ed.shareIds.includes(r.id);
                    return (
                      <button type="button" key={r.id} onClick={() => toggleShare(r.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs border transition-colors ${on ? T.tabOn : T.tabOff}`}>
                        {on ? '✓ ' : ''}{r.name}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-line">
              <button className={T.btn} onClick={save} disabled={saving}>{saving ? 'در حال ذخیره...' : 'ذخیره'}</button>
              <button type="button" className={T.ghost} onClick={downloadText}>دانلود متن</button>
              {ed.id && (
                <button type="button" className="btn-danger text-xs py-1.5 px-3 mr-auto" onClick={() => setConfirmDel(true)}>
                  حذف یادداشت
                </button>
              )}
            </div>
          </div>
        )}

        {ed && !ed.mine && (
          <div className="space-y-4">
            <div>
              <p className="text-ink font-black text-lg">{ed.title}</p>
              <p className={`text-xs mt-1 font-semibold ${T.accent}`}>از: {ed.ownerName}</p>
            </div>
            <div className="bg-surface-2 border border-line rounded-2xl p-4 text-ink-2 text-sm leading-7 whitespace-pre-wrap min-h-[5rem]">
              {ed.body || '—'}
            </div>
            {ed.files.length > 0 && (
              <div className="space-y-2">
                {ed.files.map(f => (
                  <div key={f.id} className="flex items-center justify-between gap-2 bg-surface-2 border border-line rounded-xl px-3 py-2 text-sm">
                    <span className="text-ink truncate">📎 {f.display_name} <span className="text-ink-faint text-xs">({sizeText(f.size)})</span></span>
                    <button type="button" className={T.ghost} onClick={() => downloadFile(f)}>دانلود</button>
                  </div>
                ))}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-line">
              <button type="button" className={T.ghost} onClick={downloadText}>دانلود متن</button>
              <button type="button" className="btn-danger text-xs py-1.5 px-3 mr-auto" onClick={leave}>حذف از دریافتی‌ها</button>
            </div>
          </div>
        )}
      </Modal>

      {/* مودال تغییر نام فایل */}
      <Modal open={!!renameTarget} onClose={() => setRenameTarget(null)} title="تغییر نام فایل" size="sm">
        <form onSubmit={submitRename} className="space-y-4">
          <div>
            <label className="label">اسم جدید فایل</label>
            <input
              className="input-field"
              value={renameTarget?.name || ''}
              onChange={e => setRenameTarget(p => ({ ...p, name: e.target.value }))}
              autoFocus
              required
            />
          </div>
          <div className="flex gap-3">
            <button type="submit" className="btn-primary flex-1 justify-center py-2.5">ذخیره</button>
            <button type="button" className="btn-secondary flex-1 justify-center py-2.5" onClick={() => setRenameTarget(null)}>انصراف</button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={!!fileToDelete}
        onClose={() => setFileToDelete(null)}
        onConfirm={confirmRemoveFile}
        message={fileToDelete ? `فایل «${fileToDelete.display_name}» حذف شود؟` : ''}
      />

      <ConfirmModal
        open={confirmDel}
        onClose={() => setConfirmDel(false)}
        onConfirm={delNote}
        message="این یادداشت و فایل‌هایش برای همیشه حذف می‌شود. مطمئن هستید؟"
      />
    </div>
  );
}
