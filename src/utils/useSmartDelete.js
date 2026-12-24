import { useState } from 'react';
import api from './api';
import toast from 'react-hot-toast';

// getUsageUrl(item) و getDeleteUrl(item) باید مسیر API رو برگردونن
// onDeleted() بعد از حذف موفق صدا زده می‌شه (معمولاً برای reload کردن لیست)
export default function useSmartDelete({ getUsageUrl, getDeleteUrl, onDeleted }) {
  const [confirmTarget, setConfirmTarget] = useState(null); // { item, message }
  const [checking, setChecking] = useState(false);

  const requestDelete = async (item) => {
    setChecking(true);
    try {
      const r = await api.get(getUsageUrl(item));
      if (!r.data.hasHistory) {
        // سابقه‌ای نداره — بدون پیام، مستقیم حذف کن
        await api.delete(getDeleteUrl(item));
        toast.success('حذف شد');
        onDeleted();
      } else {
        const lines = Object.entries(r.data.counts)
          .filter(([, v]) => v > 0)
          .map(([k, v]) => `${v.toLocaleString('fa')} ${k}`)
          .join('، ');
        setConfirmTarget({
          item,
          message: `این مورد دارای سوابق ثبت‌شده است: ${lines}. حذف کامل این مورد، همه‌ی این سوابق را هم برای همیشه پاک می‌کند. آیا مطمئن هستید؟`,
        });
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'خطا در بررسی سوابق');
    } finally { setChecking(false); }
  };

  const confirmDelete = async () => {
    if (!confirmTarget) return;
    try {
      await api.delete(getDeleteUrl(confirmTarget.item));
      toast.success('حذف شد');
      setConfirmTarget(null);
      onDeleted();
    } catch (err) {
      toast.error(err.response?.data?.message || 'خطا در حذف');
    }
  };

  return {
    requestDelete,
    checking,
    confirmTarget,
    cancelDelete: () => setConfirmTarget(null),
    confirmDelete,
  };
}
