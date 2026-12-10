/* ===== طباعة الفواتير — A4 أو 80mm ===== */
const DB = window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const money = n => `${(+n || 0).toLocaleString("en-US")} ${CURRENCY}`;
const size = new URLSearchParams(location.search).get("size") === "80" ? "80" : "a4";
document.body.classList.add("s-" + size);

/* Code 128 (B) barcode → SVG */
function barcode(text, h = 46) {
  const P = ["212222","222122","222221","121223","121322","131222","122213","122312","132212","221213","221312","231212","112232","122132","122231","113222","123122","123221","223211","221132","221231","213212","223112","312131","311222","321122","321221","312212","322112","322211","212123","212321","232121","111323","131123","131321","112313","132113","132311","211313","231113","231311","112133","112331","132131","113123","113321","133121","313121","211331","231131","213113","213311","213131","311123","311321","331121","312113","312311","332111","314111","221411","431111","111224","111422","121124","121421","141122","141221","112214","112412","122114","122411","142112","142211","241211","221114","413111","241112","134111","111242","121142","121241","114212","124112","124211","411212","421112","421211","212141","214121","412121","111143","111341","131141","114113","114311","411113","411311","113141","114131","311141","411131","211412","211214","211232","2331112"];
  const codes = [104, ...[...text].map(c => c.charCodeAt(0) - 32)];
  const check = codes.reduce((s, c, i) => s + c * (i || 1), 0) % 103;
  const seq = [...codes, check, 106].map(c => P[c]).join("");
  let x = 10, bars = "";
  [...seq].forEach((w, i) => { const n = +w; if (i % 2 === 0) bars += `<rect x="${x}" y="0" width="${n}" height="${h}"/>`; x += n; });
  return `<svg class="bc" viewBox="0 0 ${x + 10} ${h}" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#fff"/><g fill="#000">${bars}</g></svg>`;
}

function invoice(o) {
  const ref = `${CONFIG.ORDER_PREFIX}-${o.order_no}`;
  const date = new Date(o.created_at).toLocaleDateString("ar-EG", { year: "numeric", month: "long", day: "numeric" });
  const pay = o.payment_method === "cod" ? "الدفع عند الاستلام" : (o.payment_status === "paid" ? "مدفوع أونلاين" : "أونلاين — لم يتم الدفع");
  const due = o.payment_status === "paid" ? 0 : +o.total - (o.deposit_paid ? +o.deposit : 0);
  const rows = o.items.map(i => `<tr><td>${esc(i.name)}<small>مقاس ${esc(i.size)}${i.color && colorName(i.color) ? " · " + esc(colorName(i.color)) : ""}</small></td><td>${i.qty}</td><td>${money(i.price)}</td><td>${money(i.qty * i.price)}</td></tr>`).join("");
  return `<section class="inv">
    <header>
      <div class="brand"><img src="${INVOICE_LOGO}" alt=""><div><b>${CONFIG.BRAND_NAME}</b><small>فاتورة بيع</small></div></div>
      <div class="meta"><div class="no">#${ref}</div><div>${date}</div>${barcode(ref)}</div>
    </header>
    <div class="cust">
      <div><h4>العميل</h4><b>${esc(o.customer_name)}</b><div dir="ltr" class="ltr">${esc(o.phone)}${o.phone2 ? " / " + esc(o.phone2) : ""}</div></div>
      <div><h4>عنوان التوصيل</h4><div>${esc(o.governorate)} — ${esc(o.city)}</div><div>${esc(o.address)}</div></div>
      ${o.carrier || o.bosta_tracking ? `<div><h4>الشحن: ${esc(o.carrier || "بوسطة")}</h4><div dir="ltr" class="ltr">${esc(o.tracking_no || o.bosta_tracking || "")}</div></div>` : ""}
    </div>
    <table><thead><tr><th>المنتج</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr></thead><tbody>${rows}</tbody></table>
    <div class="totals">
      <div><span>المجموع</span><span>${money(o.subtotal)}</span></div>
      ${+o.discount ? `<div><span>خصم ${esc(o.coupon || "")}</span><span>- ${money(o.discount)}</span></div>` : ""}
      <div><span>الشحن</span><span>${+o.shipping ? money(o.shipping) : "مجاني"}</span></div>
      <div class="grand"><span>الإجمالي</span><span>${money(o.total)}</span></div>
      <div><span>طريقة الدفع</span><span>${pay}</span></div>
      <div class="due"><span>المطلوب تحصيله</span><span>${money(due)}</span></div>
    </div>
    ${o.notes ? `<p class="note"><b>ملاحظات العميل:</b> ${esc(o.notes)}</p>` : ""}
    <footer>شكرًا لاختيارك ${CONFIG.BRAND_NAME} 🤍 — الاستبدال خلال 14 يوم من الاستلام بشرط المنتج بحالته</footer>
  </section>`;
}

(async () => {
  const ids = JSON.parse(sessionStorage.getItem("invoice_ids") || "[]");
  const root = document.getElementById("root");
  if (!ids.length) { root.innerHTML = "<p style='padding:2rem'>مفيش أوردرات متحددة للطباعة.</p>"; return; }
  const { data, error } = await DB.from("orders").select("*").in("id", ids).order("order_no");
  if (error || !data?.length) { root.innerHTML = "<p style='padding:2rem'>لازم تكون مسجّل دخول في لوحة التحكم.</p>"; return; }
  root.innerHTML = data.map(invoice).join("");
  document.title = `فواتير (${data.length})`;
  await Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
  setTimeout(() => window.print(), 300);
})();
