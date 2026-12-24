import React, { useEffect, useState } from 'react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { PageHeader, Spinner, EmptyState, SearchInput, ConfirmModal } from '../../components/ui';
import { toShamsi } from '../../utils/jalali';
import { useAuth } from '../../context/AuthContext';

const ROLES = { owner: 'مالک', admin: 'ادمین', staff: 'کارگر', customer: 'مشتری' };
const ROLE_COLORS = { owner: 'badge-orange', admin: 'badge-orange', staff: 'badge-blue', customer: 'badge-gray' };

export default function Users() {
  const { user: me, isOwner } = useAuth();
  const canEdit = u => u.id !== me.id && u.role !== 'owner' && (isOwner || ['staff', 'customer'].includes(u.role));
  const [users,     setUsers]     = useState([]);
  const [customers, setCustomers] = useState([]);
  const [workers,   setWorkers]   = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [q,         setQ]         = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [delUser,   setDelUser]   = useState(null);

  const load = async () => {
    try {
      const [u, c, w] = await Promise.all([api.get('/users'), api.get('/customers'), api.get('/workers')]);
      setUsers(u.data); setCustomers(c.data); setWorkers(w.data);
    } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const approve   = async (id, val) => { await api.patch(`/users/${id}/approve`, { is_approved: val }); toast.success(val ? 'تأیید شد' : 'لغو تأیید شد'); load(); };
  const setRole   = async (id, role) => { await api.patch(`/users/${id}`, { role }); toast.success('نقش تغییر کرد'); load(); };
  const setActive = async (id, val) => { await api.patch(`/users/${id}`, { is_active: val }); toast.success(val ? 'فعال شد' : 'غیرفعال شد'); load(); };
  const confirmDel = async () => {
    if (!delUser) return;
    try {
      await api.delete(`/users/${delUser.id}`);
      toast.success('حذف شد');
      setDelUser(null);
      load();
    } catch (e) { toast.error(e.response?.data?.message || 'خطا'); }
  };
  const linkCustomer = async (userId, customerId) => {
    await api.patch(`/users/${userId}/link-customer`, { customer_id: customerId || null });
    toast.success(customerId ? 'حساب به پرونده مشتری وصل شد' : 'اتصال قطع شد');
    load();
  };
  const linkWorker = async (userId, workerId) => {
    try {
      await api.patch(`/users/${userId}/link-worker`, { worker_id: workerId || null });
      toast.success(workerId ? 'حساب به پرونده‌ی کارگر وصل شد' : 'اتصال قطع شد');
    } catch (e) { toast.error(e.response?.data?.message || 'خطا'); }
    load();
  };

  if (loading) return <Spinner />;

  const pending = users.filter(u => !u.is_approved);
  const approved = users.filter(u => {
    if (!u.is_approved) return false;
    const matchRole = !roleFilter || u.role === roleFilter;
    const t = q.trim();
    const matchQ = !t || [u.name, u.email].some(v => String(v || '').includes(t));
    return matchRole && matchQ;
  });

  const smallSelect = 'bg-surface border border-line-strong text-ink text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-primary-500';

  return (
    <div className="fade-in space-y-6">
      <PageHeader title="مدیریت کاربران" subtitle={`${users.length.toLocaleString('fa')} کاربر ثبت‌شده`} />

      {/* کاربران در انتظار تأیید */}
      {pending.length > 0 && (
        <div className="glass rounded-2xl p-5 border border-orange-500/35">
          <h3 className="text-orange-700 dark:text-orange-400 font-bold text-sm mb-3 flex items-center gap-2">
            ⏳ در انتظار تأیید ({pending.length.toLocaleString('fa')})
          </h3>
          <div className="space-y-2">
            {pending.map(u => (
              <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 bg-surface-2/80 border border-line rounded-xl px-4 py-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-orange-500/15 border border-orange-500/25 flex items-center justify-center text-orange-700 dark:text-orange-400 font-bold text-sm shrink-0">
                    {u.name[0]}
                  </div>
                  <div className="min-w-0">
                    <p className="text-ink text-sm font-semibold truncate">{u.name}</p>
                    <p className="text-ink-faint text-xs truncate" dir="ltr">{u.email}</p>
                  </div>
                  <span className={`badge ${ROLE_COLORS[u.role]}`}>{ROLES[u.role]}</span>
                </div>
                <div className="flex gap-2">
                  <button
                    className="bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-semibold text-xs px-3.5 py-1.5 rounded-xl transition-all"
                    onClick={() => approve(u.id, true)}
                  >
                    تأیید
                  </button>
                  <button
                    className="bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-700 dark:text-red-300 font-semibold text-xs px-3.5 py-1.5 rounded-xl transition-all"
                    onClick={() => setDelUser(u)}
                  >
                    رد
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* فیلتر و جستجو */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <SearchInput value={q} onChange={setQ} placeholder="جستجوی نام یا ایمیل..." className="sm:w-72" />
        <div className="flex gap-2 flex-wrap">
          {[['', 'همه'], ['admin', 'ادمین'], ['staff', 'کارگر'], ['customer', 'مشتری']].map(([k, v]) => (
            <button
              type="button"
              key={k}
              onClick={() => setRoleFilter(k)}
              className={`filter-chip ${roleFilter === k ? 'filter-chip-active' : ''}`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {/* همه کاربران */}
      {approved.length === 0 ? (
        <EmptyState message="کاربری با این مشخصات یافت نشد" icon="👤" />
      ) : (
        <>
          <div className="md:hidden space-y-3">
            {approved.map(u => (
              <div key={u.id} className="mobile-data-card">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-primary-500/15 border border-primary-500/20 flex items-center justify-center text-accent text-xs font-extrabold shrink-0">
                      {u.name[0]}
                    </div>
                    <div className="min-w-0">
                      <p className="text-ink font-bold text-sm truncate">{u.name}</p>
                      <p className="text-ink-faint text-xs truncate" dir="ltr">{u.email}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => canEdit(u) && setActive(u.id, !u.is_active)}
                    className={`badge shrink-0 ${canEdit(u) ? 'cursor-pointer' : 'cursor-default'} ${u.is_active ? 'badge-green' : 'badge-red'}`}
                  >
                    {u.is_active ? 'فعال' : 'غیرفعال'}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-ink-faint block mb-1">نقش</span>
                    {canEdit(u) ? (
                      <select className={`${smallSelect} w-full`} value={u.role} onChange={e => setRole(u.id, e.target.value)}>
                        {isOwner && <option value="admin">ادمین</option>}
                        <option value="staff">کارگر</option>
                        <option value="customer">مشتری</option>
                      </select>
                    ) : <span className={`badge ${ROLE_COLORS[u.role]}`}>{ROLES[u.role]}</span>}
                  </div>
                  <div>
                    <span className="text-ink-faint block mb-1">پرونده متصل</span>
                    {u.role === 'customer' ? (
                      <select
                        className={`${smallSelect} w-full`}
                        value={customers.find(c => c.user_id === u.id)?.id || ''}
                        onChange={e => linkCustomer(u.id, e.target.value)}
                      >
                        <option value="">وصل نشده</option>
                        {customers.map(c => <option key={c.id} value={c.id}>{c.name} ({c.customer_code})</option>)}
                      </select>
                    ) : u.role === 'staff' ? (
                      <select
                        className={`${smallSelect} w-full`}
                        value={workers.find(w => w.user_id === u.id)?.id || ''}
                        onChange={e => linkWorker(u.id, e.target.value)}
                      >
                        <option value="">وصل نشده</option>
                        {workers.map(w => (
                          <option key={w.id} value={w.id} disabled={!!w.user_id && w.user_id !== u.id}>
                            {w.full_name} ({w.worker_code})
                          </option>
                        ))}
                      </select>
                    ) : <span className="text-ink-faint">—</span>}
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-ink-faint pt-2 border-t border-line/60">
                  <span>عضویت: {toShamsi(u.created_at)}</span>
                  {canEdit(u) && (
                    <button
                      type="button"
                      onClick={() => setDelUser(u)}
                      className="text-red-600 dark:text-red-400 hover:underline font-semibold"
                    >
                      حذف
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block table-wrapper">
            <table className="milad-table">
              <thead>
                <tr><th>نام</th><th>ایمیل</th><th>نقش</th><th>پرونده</th><th>وضعیت</th><th>عضویت</th><th>عملیات</th></tr>
              </thead>
              <tbody>
                {approved.map(u => (
                  <tr key={u.id}>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-primary-500/15 border border-primary-500/20 flex items-center justify-center text-accent text-xs font-extrabold shrink-0">
                          {u.name[0]}
                        </div>
                        <span className="text-ink font-semibold text-sm whitespace-nowrap">{u.name}</span>
                      </div>
                    </td>
                    <td className="text-ink-muted text-xs" dir="ltr">{u.email}</td>
                    <td>
                      {canEdit(u) ? (
                        <select className={smallSelect} value={u.role} onChange={e => setRole(u.id, e.target.value)}>
                          {isOwner && <option value="admin">ادمین</option>}
                          <option value="staff">کارگر</option>
                          <option value="customer">مشتری</option>
                        </select>
                      ) : <span className={`badge ${ROLE_COLORS[u.role]}`}>{ROLES[u.role]}</span>}
                    </td>
                    <td>
                      {u.role === 'customer' ? (
                        <select
                          className={smallSelect}
                          value={customers.find(c => c.user_id === u.id)?.id || ''}
                          onChange={e => linkCustomer(u.id, e.target.value)}
                        >
                          <option value="">وصل نشده</option>
                          {customers.map(c => <option key={c.id} value={c.id}>{c.name} ({c.customer_code})</option>)}
                        </select>
                      ) : u.role === 'staff' ? (
                        <select
                          className={smallSelect}
                          value={workers.find(w => w.user_id === u.id)?.id || ''}
                          onChange={e => linkWorker(u.id, e.target.value)}
                        >
                          <option value="">وصل نشده</option>
                          {workers.map(w => (
                            <option key={w.id} value={w.id} disabled={!!w.user_id && w.user_id !== u.id}>
                              {w.full_name} ({w.worker_code})
                            </option>
                          ))}
                        </select>
                      ) : <span className="text-ink-faint text-xs">—</span>}
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() => canEdit(u) && setActive(u.id, !u.is_active)}
                        className={`badge ${canEdit(u) ? 'cursor-pointer hover:brightness-95' : 'cursor-default'} ${u.is_active ? 'badge-green' : 'badge-red'}`}
                      >
                        {u.is_active ? 'فعال' : 'غیرفعال'}
                      </button>
                    </td>
                    <td className="text-ink-faint text-xs whitespace-nowrap">{toShamsi(u.created_at)}</td>
                    <td>
                      {canEdit(u) && (
                        <button
                          type="button"
                          onClick={() => setDelUser(u)}
                          className="text-red-600 dark:text-red-400 hover:underline text-xs font-semibold"
                        >
                          حذف
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <ConfirmModal
        open={!!delUser}
        onClose={() => setDelUser(null)}
        onConfirm={confirmDel}
        message={delUser ? `آیا از حذف حساب کاربری «${delUser.name}» مطمئن هستید؟` : ''}
      />
    </div>
  );
}
