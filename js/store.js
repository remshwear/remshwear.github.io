/* ===== الربط بقاعدة البيانات + صفحة الدفع =====
   الملف ده واحد في الموقعين — الإعدادات الخاصة بكل براند في config.js */
const DB = (CONFIG.SUPABASE_URL && CONFIG.SUPABASE_ANON_KEY && window.supabase)
  ? window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY)
  : null;
let STORE = { codEnabled: true, onlineEnabled: false, zones: {}, governorates: [] };

/* ---------- تحميل المنتجات من قاعدة البيانات ---------- */
async function loadCatalog() {
  if (!DB) { window.CATALOG_READY = true; return; }
  try {
    const [{ data: rows, error }, { data: st }, { data: cats }] = await Promise.all([
      DB.from("products").select("*").eq("brand", CONFIG.BRAND).eq("active", true)
        .order("sort", { ascending: true }).order("created_at", { ascending: false }),
      DB.from("store_settings").select("*").eq("brand", CONFIG.BRAND).maybeSingle(),
      DB.from("categories").select("*").eq("brand", CONFIG.BRAND).eq("active", true).order("sort"),
    ]);
    if (error) throw error;
    if (cats && cats.length) {
      Object.keys(CATEGORIES).forEach(k => { if (k !== "all") delete CATEGORIES[k]; });
      const en = window.I18N && I18N.lang === "en";
      cats.forEach(c => { if (en && c.name_en) c.name = c.name_en; CATEGORIES[c.key] = c.name; });
      window.CATEGORY_META = cats;
    }
    const mapped = (rows || []).map((r, i) => ({
      id: r.id, name: (window.I18N && I18N.lang === "en" && r.name_en) || r.name, cat: r.category,
      shape: CONFIG.SHAPE_BY_CATEGORY[r.category] || Object.values(CONFIG.SHAPE_BY_CATEGORY)[0],
      price: +r.price, old: r.old_price ? +r.old_price : null, tag: r.tag || "",
      bg: CONFIG.PLACEHOLDER_COLORS[i % CONFIG.PLACEHOLDER_COLORS.length],
      colors: r.colors?.length ? r.colors : ["#888888"],
      sizes: Object.keys(r.stock || {}), stock: r.stock || {},
      image: r.images?.[0] || "", images: r.images || [],
      desc: (window.I18N && I18N.lang === "en" && r.description_en) || r.description || "",
    }));
    PRODUCTS.splice(0, PRODUCTS.length, ...mapped);
    if (st) {
      FREE_SHIPPING_FROM = st.free_shipping_from ? +st.free_shipping_from : Infinity;
      STORE.codEnabled = st.cod_enabled; STORE.onlineEnabled = st.online_enabled;
    }
  } catch (e) {
    console.error("catalog load failed, using local data.js", e);
  }
  window.CATALOG_READY = true;
}

/* ---------- رسائل الأخطاء ---------- */
function friendlyError(msg = "") {
  const m = String(msg);
  if (m.includes("OUT_OF_STOCK")) return "للأسف الكمية المطلوبة من " + (m.split("OUT_OF_STOCK:")[1] || "منتج") + " مش متاحة دلوقتي.";
  const map = {
    BAD_PHONE: "رقم الموبايل مش صحيح، اكتبه كده: 01xxxxxxxxx",
    BAD_NAME: "اكتب الاسم بالكامل", BAD_ADDRESS: "اكتب العنوان بالتفصيل", BAD_CITY: "اكتب المنطقة أو المدينة",
    BAD_GOVERNORATE: "اختار المحافظة", EMPTY_CART: "السلة فاضية", BAD_COUPON: "كود الخصم مش صحيح",
    PRODUCT_NOT_FOUND: "فيه منتج في السلة مبقاش متاح، شيله وكمّل", BAD_SIZE: "فيه مقاس مبقاش متاح، راجع السلة",
    PAYMENT_DISABLED: "طريقة الدفع دي مش متاحة دلوقتي",
  };
  for (const k in map) if (m.includes(k)) return map[k];
  return "حصلت مشكلة، جرّب تاني بعد شوية";
}

/* ---------- صفحة الدفع ---------- */
async function initCheckout() {
  const items = Cart.get();
  if (!DB) { location.href = "cart.html"; return; }
  if (!items.length) {
    $("#checkoutWrap").innerHTML = `<div class="empty" style="grid-column:1/-1"><h3 style="margin-bottom:.6rem">السلة فاضية</h3><a href="shop.html" class="btn btn-primary">رجوع للمتجر</a></div>`;
    return;
  }
  const [{ data: govs }, { data: zones }] = await Promise.all([
    DB.from("governorates").select("*").order("sort"),
    DB.from("shipping_zones").select("*").eq("brand", CONFIG.BRAND),
  ]);
  STORE.governorates = govs || [];
  (zones || []).forEach(z => STORE.zones[z.zone] = +z.price);
  $("#govSel").innerHTML = `<option value="">اختار المحافظة</option>` +
    STORE.governorates.map(g => `<option value="${g.name}">${g.name}</option>`).join("");

  // طرق الدفع
  const pays = [];
  if (STORE.codEnabled) pays.push(["cod", "الدفع عند الاستلام", "ادفع كاش لمندوب الشحن لما الأوردر يوصلك"]);
  if (STORE.onlineEnabled) pays.push(["online", "الدفع أونلاين", "فيزا / ماستركارد / محافظ إلكترونية"]);
  $("#payOpts").innerHTML = pays.map(([v, t, d], i) =>
    `<label class="pay-opt"><input type="radio" name="pay" value="${v}" ${i === 0 ? "checked" : ""}><span><b>${t}</b><small>${d}</small></span></label>`).join("");

  let couponPct = 0;
  const lines = items.map(it => ({ it, p: PRODUCTS.find(x => x.id === it.id) })).filter(x => x.p);
  $("#coItems").innerHTML = lines.map(({ it, p }) =>
    `<div class="co-line"><span>${p.name} <small>(${it.size}${colorName(it.color) ? " · " + colorName(it.color) : ""}) × ${it.qty}</small></span><span>${money(p.price * it.qty)}</span></div>`).join("");

  function totals() {
    const sub = lines.reduce((s, { it, p }) => s + p.price * it.qty, 0);
    const disc = Math.round(sub * couponPct / 100);
    const g = STORE.governorates.find(x => x.name === $("#govSel").value);
    let ship = g ? (STORE.zones[g.zone] ?? null) : null;
    if (ship !== null && sub - disc >= FREE_SHIPPING_FROM) ship = 0;
    $("#sumSub").textContent = money(sub);
    $("#sumDisc").textContent = disc ? `- ${money(disc)}` : money(0);
    $("#sumShip").textContent = ship === null ? "اختار المحافظة" : ship === 0 ? "مجاني" : money(ship);
    $("#sumTotal").textContent = money(sub - disc + (ship || 0));
    const left = FREE_SHIPPING_FROM - (sub - disc);
    $("#shipNote").textContent = isFinite(left) && left > 0 ? `فاضل ${money(left)} على الشحن المجاني` : "";
  }
  $("#govSel").onchange = totals;
  $("#couponBtn").onclick = async () => {
    const code = $("#couponIn").value.trim();
    if (!code) return;
    const { data } = await DB.rpc("check_coupon", { p_brand: CONFIG.BRAND, p_code: code });
    couponPct = data || 0;
    toast(couponPct ? `كود الخصم اتفعّل: ${couponPct}%` : "كود الخصم مش صحيح");
    totals();
  };
  totals();

  $("#checkoutForm").onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const btn = $("#placeBtn"); btn.disabled = true; btn.textContent = "جاري تأكيد الطلب…";
    const payment = (document.querySelector('input[name="pay"]:checked') || {}).value || "cod";
    const { data, error } = await DB.rpc("place_order", {
      p_brand: CONFIG.BRAND,
      p_customer: Object.fromEntries(["name", "phone", "phone2", "email", "governorate", "city", "address", "notes"].map(k => [k, f.get(k) || ""])),
      p_items: lines.map(({ it }) => ({ id: it.id, size: it.size, color: it.color, qty: it.qty })),
      p_payment: payment,
      p_coupon: couponPct ? $("#couponIn").value.trim() : null,
    });
    if (error) {
      toast(friendlyError(error.message)); $("#formError").textContent = friendlyError(error.message);
      btn.disabled = false; btn.textContent = "تأكيد الطلب"; return;
    }
    Cart.save([]);
    if (payment === "online") {
      btn.textContent = "جاري تحويلك لصفحة الدفع…";
      const { data: pay, error: payErr } = await DB.functions.invoke("paymob-intention", { body: { orderId: data.id } });
      if (!payErr && pay?.url) { location.href = pay.url; return; }
    }
    location.href = `order-success.html?id=${data.id}`;
  };
}

/* ---------- صفحة نجاح الطلب ---------- */
async function initSuccess() {
  const id = new URLSearchParams(location.search).get("id");
  if (!DB || !id) return;
  const { data } = await DB.rpc("order_summary", { p_id: id });
  if (!data) return;
  $("#orderNo").textContent = `#${CONFIG.ORDER_PREFIX}-${data.order_no}`;
  $("#orderTotal").textContent = money(+data.total);
  const s = $("#payState");
  if (data.payment_method === "cod") s.textContent = "الدفع كاش عند الاستلام";
  else if (data.payment_status === "paid") s.textContent = "تم الدفع أونلاين بنجاح ✓";
  else if (data.payment_status === "failed") { s.textContent = "الدفع ما اكتملش، والأوردر اتلغى. تقدر تطلب تاني أو تختار الدفع عند الاستلام."; $("#successTitle").textContent = "الدفع ما تمّش"; }
  else s.textContent = "جاري تأكيد الدفع… حدّث الصفحة بعد دقيقة";
}
