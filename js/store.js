/* ===== الربط بقاعدة البيانات + صفحة الدفع =====
   الملف ده واحد في الموقعين — الإعدادات الخاصة بكل براند في config.js */
const DB = (CONFIG.SUPABASE_URL && CONFIG.SUPABASE_ANON_KEY && window.supabase)
  ? window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY)
  : null;
let STORE = { codEnabled: true, onlineEnabled: false, zones: {}, governorates: [], tiers: [], lowStock: 5, loyalty: {} };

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
    try { const { data: sc } = await DB.from("site_content").select("data").eq("brand", CONFIG.BRAND).maybeSingle();
          if (sc && sc.data && Object.keys(sc.data).length) window.SITE = sc.data; } catch {}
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
      if (Array.isArray(st.discount_tiers)) STORE.tiers = st.discount_tiers;
      if (st.low_stock_badge != null) STORE.lowStock = +st.low_stock_badge;
      STORE.loyalty = { enabled: !!st.loyalty_enabled, perEgp: +st.points_per_egp || 0, value: +st.point_value || 0,
                        min: +st.min_redeem || 0, maxPct: +st.max_redeem_pct || 0 };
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
    POINTS_NOT_ENOUGH: "رصيد النقاط مش كفاية", POINTS_MIN: "عدد النقاط أقل من الحد الأدنى",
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

  let couponPct = 0, loy = null, usePts = false;
  const L = STORE.loyalty || {};
  if (L.enabled) {
    try {
      const { data: { session } } = await DB.auth.getSession();
      if (session) { const r = await DB.rpc("my_loyalty", { p_brand: CONFIG.BRAND }); loy = r.data || null; }
    } catch {}
  }
  // ملء البيانات من آخر طلب
  if (loy) {
    const fm = $("#checkoutForm"), pf = loy.profile || {}, la = loy.last_address || {};
    const fill = (n, v) => { const el = fm.elements[n]; if (el && !el.value && v) el.value = v; };
    fill("name", pf.name); fill("phone", pf.phone); fill("email", loy.email);
    fill("city", la.city); fill("address", la.address); fill("phone2", la.phone2);
    if (la.governorate && !$("#govSel").value) $("#govSel").value = la.governorate;
  }
  $("#sumDisc").closest(".sum-row").insertAdjacentHTML("afterend", `<div class="sum-row" id="rowPts" style="display:none"><span>خصم النقاط</span><span id="sumPts"></span></div>`);
  $(".summary .coupon").insertAdjacentHTML("beforebegin", `<div id="ptsBox"></div>`);
  const lines = items.map(it => ({ it, p: PRODUCTS.find(x => x.id === it.id) })).filter(x => x.p);
  $("#coItems").innerHTML = lines.map(({ it, p }) =>
    `<div class="co-line"><span>${p.name} <small>(${it.size}${colorName(it.color) ? " · " + colorName(it.color) : ""}) × ${it.qty}</small></span><span>${money(p.price * it.qty)}</span></div>`).join("");

  let ptsUse = 0, earn = 0;
  function totals() {
    const sub = lines.reduce((s, { it, p }) => s + p.price * it.qty, 0);
    const tier = window.G ? G.tierPct(sub) : 0, pct = Math.max(couponPct, tier);
    const disc = Math.round(sub * pct / 100);
    $("#sumDisc").previousElementSibling.textContent = !pct ? "الخصم" : couponPct && couponPct >= tier ? `الخصم (كود ${couponPct}%)` : `خصم الطلب (${pct}%)`;
    // النقاط (نفس حسبة السيرفر)
    let pd = 0; ptsUse = 0;
    if (loy && usePts && L.value > 0) {
      const maxp = Math.floor((sub - disc) * L.maxPct / 100 / L.value);
      ptsUse = Math.min(+loy.balance, maxp); pd = Math.floor(ptsUse * L.value); ptsUse = Math.ceil(pd / L.value);
      if (ptsUse < L.min || pd <= 0) { ptsUse = 0; pd = 0; }
    }
    $("#rowPts").style.display = pd ? "" : "none"; $("#sumPts").textContent = `- ${money(pd)}`;
    earn = L.enabled ? Math.floor((sub - disc - pd) * L.perEgp) : 0;
    const bal = loy ? +loy.balance : 0;
    $("#ptsBox").innerHTML = !L.enabled ? "" : loy
      ? (bal >= L.min ? `<label class="pts-use"><input type="checkbox" id="usePts" ${usePts ? "checked" : ""}><span>استخدام نقاطي <small>الرصيد ${bal.toLocaleString("en-US")} نقطة (= ${money(Math.floor(bal * L.value))})${usePts && ptsUse ? ` · هيتخصم ${ptsUse.toLocaleString("en-US")} نقطة` : ""}</small></span></label>`
                       : `<p class="pts-line">رصيدك ${bal.toLocaleString("en-US")} نقطة · النقط بتتخصم من ${L.min} نقطة</p>`)
        + (earn > 0 ? `<p class="pts-line">🎁 ${earn.toLocaleString("en-US")} نقطة هدية مع الطلب ده، بتتضاف لما يوصل</p>` : "")
      : (earn > 0 ? `<a class="pts-login" href="account.html?next=checkout.html">🎁 ${earn.toLocaleString("en-US")} نقطة هدية مع الطلب ده · الدخول بالإيميل</a>` : "");
    const u = $("#usePts"); if (u) u.onchange = () => { usePts = u.checked; totals(); };
    const fd = pd;
    const g = STORE.governorates.find(x => x.name === $("#govSel").value);
    let ship = g ? (STORE.zones[g.zone] ?? null) : null;
    if (ship !== null && sub - disc >= FREE_SHIPPING_FROM) ship = 0;
    $("#sumSub").textContent = money(sub);
    $("#sumDisc").textContent = disc ? `- ${money(disc)}` : money(0);
    $("#sumShip").textContent = ship === null ? "اختار المحافظة" : ship === 0 ? "مجاني" : money(ship);
    $("#sumTotal").textContent = money(sub - disc - fd + (ship || 0));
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
      p_points: ptsUse,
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
    location.href = `order-success.html?id=${data.id}${data.points_earned ? `&pts=${data.points_earned}` : ""}`;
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
  const pts = +new URLSearchParams(location.search).get("pts");
  if (pts > 0 && data.payment_status !== "failed") s.insertAdjacentHTML("afterend", `<p class="pts-line" style="margin-top:.6rem">🎁 ${pts.toLocaleString("en-US")} نقطة هدية هتتضاف لحسابك لما الأوردر يوصل</p>`);
}

/* ---------- محتوى الموقع من لوحة التحكم ---------- */
function pickL(o) {
  if (!o) return "";
  if (typeof o === "string") return o;
  const en = window.I18N && I18N.lang === "en";
  return (en && o.en) || o.ar || "";
}
function escH(t) { return String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
function fmtContent(text, hl) { return escH(text).replace(/\*(.+?)\*/g, hl || "$1").replace(/\n/g, "<br>"); }
function safeLink(u, fallback) { u = String(u || "").trim(); return /^(https?:\/\/|[a-z0-9_-]+\.html|#|\/)/i.test(u) ? u : fallback; }

function applyContent() {
  const S = window.SITE; if (!S) return;
  const H = CONFIG.HIGHLIGHT || {};
  // الهيرو
  const hero = document.querySelector(".hero");
  if (hero && S.hero) {
    const h = S.hero, eb = hero.querySelector(".eyebrow"), h1 = hero.querySelector("h1"), sub = hero.querySelector("h1 + p, p");
    if (eb && pickL(h.eyebrow)) eb.textContent = pickL(h.eyebrow);
    if (h1 && pickL(h.title)) h1.innerHTML = fmtContent(pickL(h.title), H.hero);
    if (sub && pickL(h.subtitle)) sub.textContent = pickL(h.subtitle);
    const btns = hero.querySelectorAll(".hero-actions a");
    [h.btn1, h.btn2].forEach((b, i) => { if (b && btns[i]) {
      if (pickL(b)) btns[i].textContent = pickL(b); else btns[i].style.display = "none";
      btns[i].href = safeLink(b.link, btns[i].getAttribute("href")); } });
    if (h.image) {
      const bull = hero.querySelector(".hero-bull"), a1 = document.getElementById("heroArt1");
      if (bull) bull.src = h.image;
      else if (a1) a1.innerHTML = `<img class="thumb" src="${escH(h.image)}" alt="" style="width:100%;height:100%;object-fit:cover">`;
    }
  }
  // الإعلانات (بانر واحد أو أكتر بيلفّوا)
  const banner = document.querySelector(".banner");
  const list = Array.isArray(S.banners) ? S.banners : (S.banner ? [S.banner] : null);
  if (banner && list) {
    const sec = banner.closest(".section");
    const shown = list.filter(b => b && b.show !== false);
    if (!shown.length) { if (sec) sec.style.display = "none"; }
    else {
      const tpl = banner.cloneNode(true), holder = banner.parentNode;
      const slides = shown.map(b => {
        const el = tpl.cloneNode(true);
        const eb = el.querySelector(".eyebrow"), h2 = el.querySelector("h2"), p = el.querySelector(".banner-text p"), a = el.querySelector(".banner-text a");
        if (eb) { eb.textContent = pickL(b.eyebrow); eb.style.display = pickL(b.eyebrow) ? "" : "none"; }
        if (h2) h2.innerHTML = fmtContent(pickL(b.title), H.banner);
        if (p) { p.innerHTML = fmtContent(pickL(b.text)).replace("{code}", b.code ? (H.code || "<b>$1</b>").replace("$1", escH(b.code)) : ""); p.style.display = pickL(b.text) ? "" : "none"; }
        if (a) { if (pickL(b.btn)) { a.textContent = pickL(b.btn); a.href = safeLink(b.btn && b.btn.link, a.getAttribute("href")); } else a.style.display = "none"; }
        const v = el.querySelector("#bannerArt"); if (v) v.removeAttribute("id");
        if (b.image && v) v.innerHTML = `<img class="thumb" src="${escH(b.image)}" alt="" style="width:100%;height:100%;object-fit:cover;position:absolute;inset:0">`;
        return el;
      });
      banner.replaceWith(...slides);
      if (slides.length > 1) {
        let i = 0; const dots = document.createElement("div"); dots.className = "ad-dots";
        dots.innerHTML = slides.map((_, k) => `<button aria-label="${k + 1}"></button>`).join("");
        holder.appendChild(dots);
        const show = k => { i = k; slides.forEach((el, n) => el.style.display = n === k ? "" : "none"); [...dots.children].forEach((d, n) => d.classList.toggle("on", n === k)); };
        dots.onclick = e => { const b = e.target.closest("button"); if (b) { show([...dots.children].indexOf(b)); clearInterval(timer); } };
        show(0); var timer = setInterval(() => show((i + 1) % slides.length), 6000);
      }
    }
  }
  // آراء العملاء
  const tg = document.querySelector(".testi-grid");
  if (tg && S.testimonials) {
    const t = S.testimonials, sec = tg.closest("section");
    const items = (t.items || []).filter(x => pickL(x.text));
    if (t.show === false || !items.length) { if (sec) sec.style.display = "none"; }
    else tg.innerHTML = items.map(x => `<div class="testi-card"><div class="stars">★★★★★</div><p>"${escH(pickL(x.text))}"</p><b>— ${escH(pickL(x.name))}</b></div>`).join("");
  }
  // صفحة التواصل
  const c = S.contact; if (!c) return;
  const set = (id, v) => { const el = document.getElementById(id); if (el && v) el.textContent = v; };
  set("ciPhone", c.phone); set("ciEmail", c.email); set("ciAddress", pickL(c.address)); set("ciHours", pickL(c.hours));
}
