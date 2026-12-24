// چاپ یک بخش از صفحه (مثل فاکتور) بدون کتابخانهٔ جانبی:
// محتوا در یک iframe نامرئی کپی می‌شود و پنجرهٔ چاپ مرورگر باز می‌شود.
// فاکتور همهٔ استایل‌هایش را داخل خودش دارد، پس به CSS برنامه وابسته نیست.
export function printElement(el, title = 'فاکتور') {
  return new Promise((resolve, reject) => {
    if (!el) { reject(new Error('چیزی برای چاپ پیدا نشد')); return; }

    const iframe = document.createElement('iframe');
    iframe.setAttribute('aria-hidden', 'true');
    Object.assign(iframe.style, { position: 'fixed', right: '0', bottom: '0', width: '0', height: '0', border: '0', opacity: '0' });
    document.body.appendChild(iframe);

    const cleanup = () => setTimeout(() => { try { iframe.remove(); } catch (e) { /* مهم نیست */ } }, 500);

    try {
      // crossorigin برای چاپ لازم نیست و ممکن است باعث نیامدن لوگو شود
      const html = el.outerHTML.replace(/\scrossorigin(="[^"]*")?/gi, '');
      const fonts = Array.from(document.querySelectorAll('link[rel="stylesheet"][href*="fonts.googleapis"]'))
        .map(l => l.outerHTML).join('');

      const doc = iframe.contentWindow.document;
      doc.open();
      doc.write(
        `<!DOCTYPE html><html dir="rtl" lang="fa"><head><meta charset="utf-8"><title>${title}</title>${fonts}` +
        `<style>@page { size: auto; margin: 8mm; } * { -webkit-print-color-adjust: exact; print-color-adjust: exact; } ` +
        `html, body { margin: 0; padding: 0; background: #fff; }</style></head><body>${html}</body></html>`
      );
      doc.close();

      const imgs = Array.from(doc.images || []);
      const loaded = Promise.all(imgs.map(im => (im.complete ? 1 : new Promise(r => { im.onload = im.onerror = r; }))));
      // اگر عکسی دیر آمد، بیش از ۳ ثانیه منتظر نمی‌مانیم
      Promise.race([loaded, new Promise(r => setTimeout(r, 3000))]).then(() => {
        try {
          const w = iframe.contentWindow;
          w.onafterprint = cleanup;
          w.focus();
          w.print();
          setTimeout(cleanup, 60000); // اگر onafterprint نیامد
          resolve();
        } catch (err) { cleanup(); reject(err); }
      });
    } catch (err) { cleanup(); reject(err); }
  });
}
