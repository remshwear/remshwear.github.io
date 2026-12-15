/* ===== لوحة التحكم ===== */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const money = n => `${(+n || 0).toLocaleString("en-US")} ${CURRENCY}`;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmtDate = d => new Date(d).toLocaleString("ar-EG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const orderRef = o => `${CONFIG.ORDER_PREFIX}-${o.order_no}`;

const DB = (CONFIG.SUPABASE_URL && CONFIG.SUPABASE_ANON_KEY && window.supabase)
  ? window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY) : null;

const STATUS = {
  new: "جديد", confirmed: "مؤكد", ready: "جاهز للشحن", shipped: "اتشحن",
  delivered: "اتسلّم", returned: "مرتجع", cancelled: "ملغي",
};
const ZONES = { cairo: "القاهرة الكبرى", alex: "الإسكندرية", delta: "الدلتا والقناة", upper: "الصعيد والبحر الأحمر" };
let CATS = [];   // الأقسام من قاعدة البيانات
const PROD_CATS = {};
function setCats(rows) {
  CATS = rows || [];
  Object.keys(PROD_CATS).forEach(k => delete PROD_CATS[k]);
  if (CATS.length) CATS.forEach(c => PROD_CATS[c.key] = c.name + (c.active ? "" : " (مخفي)"));
  else Object.entries(CATEGORIES).filter(([k]) => k !== "all").forEach(([k, v]) => PROD_CATS[k] = v);
}
async function loadCats() {
  const { data } = await DB.from("categories").select("*").eq("brand", CONFIG.BRAND).order("sort");
  setCats(data);
}
let ACCESS = { role: "staff", perms: [] };
const can = p => ACCESS.role === "owner" || (p !== "owner" && ACCESS.perms.includes(p));
const PERMS = [
  ["orders", "الأوردرات", "يشوف الأوردرات ويأكدها ويغيّر حالتها ويطبع الفواتير"],
  ["bosta", "الشحن مع بوسطة", "يبعت الأوردرات الجاهزة لبوسطة"],
  ["products", "المنتجات والمخزون", "يضيف ويعدّل ويمسح المنتجات والصور والكميات والأسعار"],
  ["categories", "الأقسام", "يضيف ويعدّل ويرتّب الأقسام"],
  ["settings", "الإعدادات ومحتوى الموقع", "يغيّر أسعار الشحن وطرق الدفع والكوبونات ونصوص وصور الصفحة الرئيسية"],
  ["stats", "المبيعات والأرقام", "يشوف مبيعات اليوم والشهر"],
];

const CARRIERS = ["J&T Express", "أرامكس", "مندوب خاص", "استلام من المحل"];
const PAY_STATUS = { pending: "بانتظار الدفع", paid: "اتدفع", failed: "فشل الدفع", refunded: "اترد للعميل" };
const shipCell = o => {
  const c = o.carrier || (o.bosta_tracking ? "بوسطة" : ""), t = o.tracking_no || o.bosta_tracking;
  return c ? `<b>${esc(c)}</b>${t ? `<div dir="ltr" style="text-align:right">${esc(t)}</div>` : ""}${!o.carrier && o.bosta_state ? `<div class="muted">${esc(o.bosta_state)}</div>` : ""}` : "—";
};
const statusBadge = s => `<span class="badge b-${s}">${STATUS[s] || s}</span>`;
function payBadge(o) {
  if (o.payment_method === "cod") return o.payment_status === "paid" ? `<span class="badge b-paid">عند الاستلام · اتحصّل</span>` : `<span class="badge">عند الاستلام</span>`;
  const t = { paid: "مدفوع أونلاين", pending: "بانتظار الدفع", failed: "فشل الدفع", refunded: "مسترد" }[o.payment_status];
  return `<span class="badge b-${o.payment_status}">${t}</span>`;
}

function toast(msg, err = false) {
  const t = $("#toast"); t.textContent = msg; t.className = "toast show" + (err ? " err" : "");
  clearTimeout(t._h); t._h = setTimeout(() => t.className = "toast", 3200);
}
function confirmBox(text, okLabel = "تأكيد", danger = false) {
  return new Promise(res => {
    const w = document.createElement("div"); w.className = "modal-wrap";
    w.innerHTML = `<div class="modal sm"><p style="margin-bottom:1.2rem;font-weight:600">${text}</p>
      <div class="actions" style="justify-content:flex-end"><button class="btn btn-light" data-r="0">رجوع</button>
      <button class="btn ${danger ? "btn-danger" : "btn-main"}" data-r="1">${okLabel}</button></div></div>`;
    w.onclick = e => { const b = e.target.closest("[data-r]"); if (b || e.target === w) { w.remove(); res(b?.dataset.r === "1"); } };
    document.body.appendChild(w);
  });
}

/* ================= الدخول ================= */
let ME = null;
async function boot() {
  if (!DB) {
    $("#login").classList.remove("hidden");
    $("#loginErr").innerHTML = "لوحة التحكم لسه مش متوصّلة بقاعدة البيانات.<br>حط بيانات Supabase في ملف <b>js/config.js</b> (الخطوات في دليل التشغيل).";
    $("#loginForm button").disabled = true;
    return;
  }
  const { data: { session } } = await DB.auth.getSession();
  if (session) await enter(session.user); else $("#login").classList.remove("hidden");
}
$("#loginForm").onsubmit = async e => {
  e.preventDefault();
  const btn = e.target.querySelector("button"); btn.disabled = true; $("#loginErr").textContent = "";
  const { data, error } = await DB.auth.signInWithPassword({ email: e.target.email.value.trim(), password: e.target.password.value });
  btn.disabled = false;
  if (error) { $("#loginErr").textContent = "الإيميل أو الباسورد غلط"; return; }
  await enter(data.user);
};
async function enter(user) {
  const { data: adm } = await DB.from("admins").select("brand,role,perms").eq("user_id", user.id).eq("brand", CONFIG.BRAND).maybeSingle();
  if (!adm) {
    await DB.auth.signOut();
    $("#login").classList.remove("hidden");
    $("#loginErr").textContent = "الحساب ده مالوش صلاحية على لوحة تحكم " + CONFIG.BRAND_NAME;
    return;
  }
  ME = user; ACCESS = { role: adm.role || "staff", perms: adm.perms || [] };
  $("#login").classList.add("hidden"); $("#app").classList.remove("hidden");
  $("#meEmail").textContent = user.email + (ACCESS.role === "owner" ? " · صاحب البراند" : " · موظف");
  $$(".nav-item[data-perm]").forEach(a => a.classList.toggle("hidden", !a.dataset.perm.split(",").some(can)));
  await loadCats();
  const startView = (location.hash.slice(1) || "dashboard").split("?")[0];
  if (VIEW_PERM[startView] && !VIEW_PERM[startView].split(",").some(can)) history.replaceState(null, "", "#dashboard");
  if (can("orders")) listenNewOrders();
  route();
}
async function logout() { await DB.auth.signOut(); location.reload(); }

/* ================= التنقّل ================= */
const VIEWS = { dashboard: viewDashboard, orders: viewOrders, products: viewProducts, shipping: viewShipping, coupons: viewCoupons, categories: viewCategories, team: viewTeam, content: viewContent, rail: viewRail, offers: viewOffers, customers: viewCustomers };
const VIEW_PERM = { offers: "settings", customers: "orders,settings", content: "settings", rail: "settings", orders: "orders", products: "products", shipping: "settings", coupons: "settings", categories: "categories", team: "owner" };
function go(hash) { location.hash = hash; }
window.addEventListener("hashchange", () => ME && route());
function route() {
  const [name, qs] = (location.hash.slice(1) || "dashboard").split("?");
  const params = new URLSearchParams(qs || "");
  $$(".nav-item[data-go]").forEach(a => {
    const [n, q] = a.dataset.go.split("?");
    a.classList.toggle("active", n === name && (q ? (qs || "") === q : !(name === "orders" && params.get("status") === "ready")));
  });
  $(".side").classList.remove("open"); $("#main").onclick = null; $("#main").onchange = null;
  $$(".overlay, .modal-wrap").forEach(x => x.remove());
  if (VIEW_PERM[name] && !VIEW_PERM[name].split(",").some(can)) { toast("مالكش صلاحية على الصفحة دي", true); return go("dashboard"); }
  (VIEWS[name] || viewDashboard)(params);
  if (can("orders")) refreshBadges();
}
async function refreshBadges() {
  const { count: nNew } = await DB.from("orders").select("id", { count: "exact", head: true }).eq("brand", CONFIG.BRAND).eq("status", "new");
  const { count: nReady } = await DB.from("orders").select("id", { count: "exact", head: true }).eq("brand", CONFIG.BRAND).eq("status", "ready");
  $("#bNew").textContent = nNew || ""; $("#bNew").classList.toggle("hidden", !nNew);
  $("#bReady").textContent = nReady || ""; $("#bReady").classList.toggle("hidden", !nReady);
}
function listenNewOrders() {
  try {
    DB.channel("orders-" + CONFIG.BRAND)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "orders", filter: `brand=eq.${CONFIG.BRAND}` }, p => {
        toast(`🛍️ أوردر جديد #${orderRef(p.new)} — ${money(p.new.total)}`);
        try { new Audio("data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=").play(); } catch {}
        refreshBadges();
        const [name] = (location.hash.slice(1) || "dashboard").split("?");
        if (name === "dashboard" || name === "orders") route();
      }).subscribe();
  } catch (e) { console.warn("realtime off", e); }
}

/* ================= الرئيسية ================= */
async function viewDashboard() {
  const main = $("#main");
  const head = `<div class="page-title"><h1>أهلاً 👋</h1><a class="btn btn-light" href="../index.html" target="_blank">فتح المتجر ↗</a></div>`;
  main.innerHTML = head + `<div class="muted">جاري التحميل…</div>`;
  const [st, latest, prods, settings, counts] = await Promise.all([
    can("stats") ? DB.rpc("dashboard_stats", { p_brand: CONFIG.BRAND }).then(r => r.data) : null,
    can("orders") ? DB.from("orders").select("*").eq("brand", CONFIG.BRAND).order("created_at", { ascending: false }).limit(8).then(r => r.data) : null,
    can("products") ? DB.from("products").select("id,name,stock,images,active").eq("brand", CONFIG.BRAND).then(r => r.data) : null,
    DB.from("store_settings").select("low_stock_alert").eq("brand", CONFIG.BRAND).maybeSingle().then(r => r.data),
    can("orders") && !can("stats") ? DB.from("orders").select("status").eq("brand", CONFIG.BRAND).in("status", ["new", "ready", "shipped"]).then(r => r.data) : null,
  ]);
  const by = st?.by_status || (counts || []).reduce((m, o) => (m[o.status] = (m[o.status] || 0) + 1, m), {});
  const lim = settings?.low_stock_alert ?? 3;
  const low = [];
  (prods || []).filter(p => p.active).forEach(p => Object.entries(p.stock || {}).forEach(([s, q]) => { if (q <= lim) low.push({ p, s, q }); }));
  low.sort((a, b) => a.q - b.q);
  const cards = [];
  if (can("stats")) cards.push(`<div class="stat hl"><small>أوردرات النهارده</small><b>${st?.today_orders ?? 0}</b></div>
      <div class="stat"><small>مبيعات النهارده</small><b>${money(st?.today_sales)}</b></div>
      <div class="stat"><small>مبيعات الشهر</small><b>${money(st?.month_sales)}</b></div>`);
  if (can("orders")) cards.push(`<div class="stat ${can("stats") ? "" : "hl"}"><small>مستني التأكيد</small><b>${by.new || 0}</b></div>
      <div class="stat"><small>جاهز للشحن</small><b>${by.ready || 0}</b></div>
      <div class="stat"><small>مع بوسطة دلوقتي</small><b>${by.shipped || 0}</b></div>`);
  const ordersCard = can("orders") ? `<div class="card"><h3>آخر الأوردرات</h3>
        <div class="table-wrap" style="border:none"><table style="min-width:0"><tbody>
        ${(latest || []).map(o => `<tr data-open="${o.id}"><td><b>#${orderRef(o)}</b><div class="muted" style="font-size:.8rem">${fmtDate(o.created_at)}</div></td>
          <td>${esc(o.customer_name)}<div class="muted" style="font-size:.8rem">${esc(o.governorate)}</div></td><td>${money(o.total)}</td><td>${statusBadge(o.status)}</td></tr>`).join("")
          || `<tr><td class="empty-row">لسه مفيش أوردرات</td></tr>`}
        </tbody></table></div>
        <a class="btn btn-light btn-block" style="margin-top:.8rem" href="#orders">كل الأوردرات</a></div>` : "";
  const stockCard = can("products") ? `<div class="card"><h3>مخزون قرّب يخلص <span class="muted" style="font-weight:500;font-size:.85rem">(${lim} قطع أو أقل)</span></h3>
        ${low.length ? low.slice(0, 12).map(({ p, s, q }) => `<div class="it-line" style="cursor:pointer" data-prod="${p.id}">
          ${p.images?.[0] ? `<img src="${esc(p.images[0])}">` : `<div class="ph"></div>`}
          <div><b>${esc(p.name)}</b><div class="muted" style="font-size:.85rem">مقاس ${esc(s)}</div></div>
          <span class="badge ${q <= 0 ? "b-returned" : "b-pending"}">${q <= 0 ? "نفذ" : q + " قطع"}</span></div>`).join("")
          : `<p class="muted">المخزون كله تمام 👌</p>`}</div>` : "";
  main.innerHTML = head + (cards.length ? `<div class="stats">${cards.join("")}</div>` : "") +
    (ordersCard || stockCard ? `<div class="grid2" style="${ordersCard && stockCard ? "" : "grid-template-columns:1fr"}">${ordersCard}${stockCard}</div>`
      : `<div class="card"><p>اختار من القايمة اللي على الجنب.</p></div>`);
  main.onclick = e => {
    const r = e.target.closest("[data-open]"); if (r) openOrder(r.dataset.open);
    const p = e.target.closest("[data-prod]"); if (p) editProduct(+p.dataset.prod);
  };
}

/* ================= الأوردرات ================= */
let ORDERS = [], SELECTED = new Set();
async function viewOrders(params) {
  const status = params.get("status") || "all";
  const main = $("#main");
  SELECTED.clear();
  const isReady = status === "ready";
  main.innerHTML = `
    <div class="page-title"><h1>${isReady ? "جاهز للشحن" : "الأوردرات"}</h1>
      <button class="btn btn-light" id="reload">↻ تحديث</button></div>
    ${isReady && can("bosta") ? `<div class="ready-hero"><div><b>الأوردرات دي جاهزة تتبعت لبوسطة</b><p>اختار الأوردرات (أو حدد الكل) ودوس "ابعت لبوسطة" — هيتعمل لكل أوردر شحنة ورقم تتبع.</p></div>
      <button class="btn btn-accent" id="sendAll">🚚 ابعت الكل لبوسطة</button></div>` : ""}
    <div class="tabs" id="tabs"></div>
    <div class="toolbar"><input class="search" id="q" placeholder="ابحث برقم الأوردر أو الاسم أو الموبايل…"></div>
    <div class="table-wrap"><table>
      <thead><tr><th style="width:36px"><input type="checkbox" id="selAll"></th><th>الأوردر</th><th>العميل</th><th>المحافظة</th><th>الإجمالي</th><th>الدفع</th><th>الحالة</th><th>الشحن</th></tr></thead>
      <tbody id="rows"><tr><td colspan="8" class="empty-row">جاري التحميل…</td></tr></tbody></table></div>
    <div class="bulk hidden" id="bulk"></div>`;

  const { data, error } = await DB.from("orders").select("*").eq("brand", CONFIG.BRAND).order("created_at", { ascending: false }).limit(1000);
  if (error) return toast("مشكلة في تحميل الأوردرات", true);
  ORDERS = data || [];
  const counts = ORDERS.reduce((m, o) => (m[o.status] = (m[o.status] || 0) + 1, m), {});
  $("#tabs").innerHTML = [["all", "الكل", ORDERS.length], ...Object.entries(STATUS).map(([k, v]) => [k, v, counts[k] || 0])]
    .map(([k, v, n]) => `<button class="tab ${k === status ? "active" : ""}" data-st="${k}">${v}<span class="n">${n}</span></button>`).join("");
  $("#tabs").onclick = e => { const t = e.target.closest("[data-st]"); if (t) go(t.dataset.st === "all" ? "orders" : `orders?status=${t.dataset.st}`); };
  $("#reload").onclick = () => route();

  const draw = () => {
    const q = $("#q").value.trim().toLowerCase();
    const list = ORDERS.filter(o => (status === "all" || o.status === status) &&
      (!q || orderRef(o).toLowerCase().includes(q) || String(o.order_no).includes(q) || o.customer_name.toLowerCase().includes(q) || o.phone.includes(q)));
    $("#rows").innerHTML = list.map(o => `<tr data-id="${o.id}" class="${SELECTED.has(o.id) ? "sel" : ""}">
      <td><input type="checkbox" data-chk="${o.id}" ${SELECTED.has(o.id) ? "checked" : ""}></td>
      <td><b>#${orderRef(o)}</b><div class="muted" style="font-size:.8rem">${fmtDate(o.created_at)}</div></td>
      <td>${esc(o.customer_name)}<div class="muted" style="font-size:.8rem" dir="ltr">${esc(o.phone)}</div></td>
      <td>${esc(o.governorate)}</td><td><b>${money(o.total)}</b></td><td>${payBadge(o)}</td><td>${statusBadge(o.status)}</td>
      <td style="font-size:.85rem">${shipCell(o)}</td></tr>`).join("")
      || `<tr><td colspan="8" class="empty-row">مفيش أوردرات هنا</td></tr>`;
    $("#selAll").checked = list.length > 0 && list.every(o => SELECTED.has(o.id));
    $("#selAll").onchange = e => { list.forEach(o => e.target.checked ? SELECTED.add(o.id) : SELECTED.delete(o.id)); draw(); };
    drawBulk();
  };
  $("#q").oninput = draw;
  $("#rows").onclick = e => {
    const c = e.target.closest("[data-chk]");
    if (c) { c.checked ? SELECTED.add(c.dataset.chk) : SELECTED.delete(c.dataset.chk); c.closest("tr").classList.toggle("sel", c.checked); drawBulk(); return; }
    const r = e.target.closest("tr[data-id]"); if (r) openOrder(r.dataset.id);
  };
  if (isReady && can("bosta")) $("#sendAll").onclick = () => sendToBosta(ORDERS.filter(o => o.status === "ready").map(o => o.id));
  draw();
}
function drawBulk() {
  const b = $("#bulk"); if (!b) return;
  const sel = ORDERS.filter(o => SELECTED.has(o.id));
  b.classList.toggle("hidden", !sel.length);
  if (!sel.length) return;
  const has = st => sel.some(o => st.includes(o.status));
  b.innerHTML = `<b>${sel.length} أوردر متحدد</b>
    ${has(["new"]) ? `<button class="btn btn-light btn-sm" data-bulk="confirmed">✓ تأكيد</button>` : ""}
    ${has(["new", "confirmed"]) ? `<button class="btn btn-accent btn-sm" data-bulk="ready">📦 نقل لجاهز للشحن</button>` : ""}
    ${has(["ready"]) && can("bosta") ? `<button class="btn btn-accent btn-sm" data-bulk="bosta">🚚 ابعت لبوسطة</button>` : ""}
    ${has(["new", "confirmed", "ready"]) ? `<button class="btn btn-light btn-sm" data-bulk="manual">📮 شحن مع شركة تانية</button>` : ""}
    <button class="btn btn-light btn-sm" data-bulk="print-a4">🖨️ فواتير A4</button>
    <button class="btn btn-light btn-sm" data-bulk="print-80">🧾 فواتير 80mm</button>
    ${has(["new", "confirmed", "ready"]) ? `<button class="btn btn-light btn-sm" data-bulk="cancelled">إلغاء</button>` : ""}`;
  b.onclick = async e => {
    const a = e.target.closest("[data-bulk]")?.dataset.bulk; if (!a) return;
    const ids = [...SELECTED];
    if (a === "print-a4" || a === "print-80") return printInvoices(ids, a.slice(6));
    if (a === "bosta") return sendToBosta(sel.filter(o => o.status === "ready").map(o => o.id));
    if (a === "manual") return manualShip(sel.filter(o => ["new", "confirmed", "ready"].includes(o.status)));
    const allowed = { confirmed: ["new"], ready: ["new", "confirmed"], cancelled: ["new", "confirmed", "ready"] }[a];
    const target = sel.filter(o => allowed.includes(o.status)).map(o => o.id);
    if (a === "cancelled" && !(await confirmBox(`إلغاء ${target.length} أوردر؟ المخزون هيرجع للمنتجات.`, "إلغاء الأوردرات", true))) return;
    await setStatus(target, a);
  };
}
async function setStatus(ids, status) {
  if (!ids.length) return;
  const { error } = await DB.from("orders").update({ status }).in("id", ids).eq("brand", CONFIG.BRAND);
  if (error) return toast("ما اتحدّثش: " + error.message, true);
  toast(`اتحدّث ${ids.length} أوردر → ${STATUS[status]}`);
  route();
}
async function sendToBosta(ids) {
  if (!ids.length) return toast("مفيش أوردرات جاهزة للشحن", true);
  if (!(await confirmBox(`هيتعمل ${ids.length} شحنة على بوسطة. متأكد؟`, "ابعت لبوسطة"))) return;
  toast("جاري الإرسال لبوسطة…");
  const { data, error } = await DB.functions.invoke("bosta-create", { body: { orderIds: ids, brand: CONFIG.BRAND } });
  if (error || data?.error) return toast("مشكلة في الربط مع بوسطة: " + (data?.error || error.message), true);
  const ok = data.results.filter(r => r.ok), bad = data.results.filter(r => !r.ok);
  if (bad.length) {
    const w = document.createElement("div"); w.className = "modal-wrap";
    w.innerHTML = `<div class="modal sm"><h3 style="margin-bottom:.8rem">اتبعت ${ok.length} من ${data.results.length}</h3>
      ${bad.map(r => `<p style="margin-bottom:.4rem"><b>#${CONFIG.ORDER_PREFIX}-${r.order_no}:</b> <span class="muted">${esc(r.error)}</span></p>`).join("")}
      <button class="btn btn-main btn-block" style="margin-top:1rem">تمام</button></div>`;
    w.querySelector("button").onclick = () => w.remove(); document.body.appendChild(w);
  } else toast(`✓ اتبعت ${ok.length} شحنة لبوسطة`);
  route();
}
function carrierPicker(current = "") {
  const known = CARRIERS.includes(current);
  return `<div class="field"><label>شركة الشحن</label>
    <select id="carrierSel">${CARRIERS.map(c => `<option ${c === current ? "selected" : ""}>${c}</option>`).join("")}
      <option value="__other" ${current && !known ? "selected" : ""}>شركة تانية…</option></select>
    <input id="carrierOther" placeholder="اكتب اسم الشركة" value="${current && !known ? esc(current) : ""}" style="margin-top:.4rem;${current && !known ? "" : "display:none"}"></div>`;
}
function readCarrier(w) {
  const v = $("#carrierSel", w).value;
  return v === "__other" ? $("#carrierOther", w).value.trim() : v;
}
function manualShip(orders) {
  if (!orders.length) return toast("اختار أوردرات لسه ما اتشحنتش", true);
  const one = orders.length === 1 ? orders[0] : null;
  const w = document.createElement("div"); w.className = "modal-wrap";
  w.innerHTML = `<div class="modal sm"><div class="dr-head"><h2>شحن مع شركة تانية</h2><button class="x" data-close>×</button></div>
    <p class="muted" style="margin-bottom:1rem;font-size:.9rem">${one ? `أوردر #${orderRef(one)}` : `${orders.length} أوردر`} — هيتعلّم "اتشحن" بالشركة اللي هتختارها.</p>
    <div class="form-grid">${carrierPicker(one?.carrier || "")}
      ${one ? `<div class="field"><label>رقم التتبع / البوليصة <span class="muted" style="font-weight:500">(اختياري)</span></label><input id="trackIn" dir="ltr" value="${esc(one.tracking_no || "")}"></div>` : `<p class="muted" style="font-size:.85rem">رقم التتبع لكل أوردر تقدر تكتبه بعدين من صفحة الأوردر.</p>`}
      <div class="actions" style="justify-content:flex-end"><button class="btn btn-light" data-close>رجوع</button><button class="btn btn-main" id="doShip">تم الشحن ✓</button></div></div></div>`;
  w.addEventListener("change", e => { if (e.target.id === "carrierSel") $("#carrierOther", w).style.display = e.target.value === "__other" ? "" : "none"; });
  w.addEventListener("click", async e => {
    if (e.target === w || e.target.closest("[data-close]")) return w.remove();
    if (e.target.id !== "doShip") return;
    const carrier = readCarrier(w);
    if (!carrier) return toast("اكتب اسم شركة الشحن", true);
    const upd = { status: "shipped", carrier };
    if (one) upd.tracking_no = $("#trackIn", w).value.trim() || null;
    const { error } = await DB.from("orders").update(upd).in("id", orders.map(o => o.id)).eq("brand", CONFIG.BRAND);
    if (error) return toast("ما اتحفظش: " + error.message, true);
    w.remove(); toast(`✓ ${orders.length} أوردر اتشحن مع ${carrier}`); route();
  });
  document.body.appendChild(w);
}
function printInvoices(ids, size) {
  if (!ids.length) return;
  sessionStorage.setItem("invoice_ids", JSON.stringify(ids));
  window.open(`invoice.html?size=${size}`, "_blank");
}

async function openOrder(id) {
  const { data: o } = await DB.from("orders").select("*").eq("id", id).maybeSingle();
  if (!o) return;
  const w = document.createElement("div"); w.className = "overlay";
  const waPhone = o.phone.replace(/^0/, "20");
  w.innerHTML = `<div class="drawer">
    <div class="dr-head"><div><h2>أوردر #${orderRef(o)}</h2><div class="muted" style="font-size:.85rem">${fmtDate(o.created_at)}</div></div><button class="x" data-close>×</button></div>
    <div style="display:flex;gap:.4rem;flex-wrap:wrap">${statusBadge(o.status)} ${payBadge(o)}</div>
    <div class="sec"><h4>العميل</h4><div class="kv">
      <span>الاسم</span><b>${esc(o.customer_name)}</b>
      <span>الموبايل</span><span dir="ltr" style="text-align:right">${esc(o.phone)}${o.phone2 ? " / " + esc(o.phone2) : ""}</span>
      ${o.email ? `<span>الإيميل</span><span>${esc(o.email)}</span>` : ""}
      ${o.customer_id ? `<span>النقاط</span><span>🎁 ${o.points_earned || 0} نقطة ${o.status === "delivered" ? "اتضافت للعميل" : "هتتضاف لما يتسلّم"}</span>` : ""}
      <span>العنوان</span><span>${esc(o.governorate)} — ${esc(o.city)}<br>${esc(o.address)}</span>
      ${o.notes ? `<span>ملاحظات</span><span>${esc(o.notes)}</span>` : ""}</div>
      <div class="actions"><a class="btn btn-light btn-sm" href="tel:${esc(o.phone)}">📞 اتصال</a>
      <a class="btn btn-light btn-sm" target="_blank" href="https://wa.me/${esc(waPhone)}?text=${encodeURIComponent(`أهلاً ${o.customer_name}، بخصوص طلبك رقم ${orderRef(o)} من ${CONFIG.BRAND_NAME}`)}">💬 واتساب</a></div></div>
    <div class="sec"><h4>المنتجات</h4>
      ${o.items.map(i => `<div class="it-line">${i.image ? `<img src="${esc(i.image)}">` : `<div class="ph"></div>`}
        <div><b>${esc(i.name)}</b><div class="muted" style="font-size:.85rem">مقاس ${esc(i.size)} ${i.color ? `· <span style="display:inline-block;width:11px;height:11px;border-radius:50%;background:${esc(colorHex(i.color))};vertical-align:middle;border:1px solid #ccc"></span> ${esc(colorName(i.color))}` : ""} · ${i.qty} × ${money(i.price)}</div></div>
        <b>${money(i.qty * i.price)}</b></div>`).join("")}
      <div class="tot"><span class="muted">المجموع</span><span>${money(o.subtotal)}</span></div>
      ${+o.discount - +(o.points_discount || 0) ? `<div class="tot"><span class="muted">خصم ${o.coupon ? esc(o.coupon) : o.tier_pct ? `الطلب ${o.tier_pct}%` : ""}</span><span>- ${money(+o.discount - +(o.points_discount || 0))}</span></div>` : ""}
      ${+o.points_discount ? `<div class="tot"><span class="muted">خصم نقاط (${o.points_used} نقطة)</span><span>- ${money(o.points_discount)}</span></div>` : ""}
      <div class="tot"><span class="muted">الشحن</span><span>${+o.shipping ? money(o.shipping) : "مجاني"}</span></div>
      <div class="tot big"><span>الإجمالي</span><span>${money(o.total)}</span></div>
      ${o.payment_method === "cod" ? `${+o.deposit ? `<div class="tot"><span class="muted">عربون انستاباي</span><span>${money(o.deposit)} ${o.deposit_paid ? "✓ وصل" : "— لسه ما وصلش"}</span></div>
      <label style="display:flex;gap:.5rem;align-items:center;font-size:.9rem;margin:.4rem 0;cursor:pointer"><input type="checkbox" id="depPaid" ${o.deposit_paid ? "checked" : ""}> العربون وصل</label>` : ""}
      <div class="muted" style="font-size:.85rem">شركة الشحن هتحصّل ${money(+o.total - (o.deposit_paid ? +o.deposit : 0))} من العميل</div>` : ""}</div>
    <div class="sec"><h4>الدفع</h4>
      <div class="kv" style="margin-bottom:.6rem"><span>الطريقة</span><span>${o.payment_method === "cod" ? "الدفع عند الاستلام" : "أونلاين"}</span></div>
      <div class="row"><div class="field"><select id="paySel">${Object.entries(PAY_STATUS).map(([k, v]) => `<option value="${k}" ${k === o.payment_status ? "selected" : ""}>${v}</option>`).join("")}</select></div>
      <button class="btn btn-light" id="paySave">حفظ حالة الدفع</button></div>
      <p class="muted" style="font-size:.8rem;margin-top:.4rem">غيّرها بإيدك لو العميل دفع بطريقة تانية (InstaPay، محفظة، كاش…).</p></div>
    ${o.bosta_tracking ? `<div class="sec"><h4>الشحن — بوسطة</h4><div class="kv"><span>رقم التتبع</span><b dir="ltr" style="text-align:right">${esc(o.bosta_tracking)}</b>
      <span>آخر حالة</span><span>${esc(o.bosta_state || "—")}</span></div>
      <a class="btn btn-light btn-sm" style="margin-top:.6rem" target="_blank" href="https://bosta.co/ar-eg/tracking-shipments?shipment-number=${encodeURIComponent(o.bosta_tracking)}">تتبّع الشحنة ↗</a></div>`
    : o.carrier ? `<div class="sec"><h4>الشحن</h4><div class="form-grid">${carrierPicker(o.carrier)}
      <div class="field"><label>رقم التتبع / البوليصة</label><input id="trackEdit" dir="ltr" value="${esc(o.tracking_no || "")}"></div>
      <button class="btn btn-light btn-sm" id="shipSave" style="justify-self:start">حفظ بيانات الشحن</button></div></div>` : ""}
    <div class="sec"><h4>تغيير الحالة</h4>
      <div class="row"><div class="field"><select id="stSel">${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${k === o.status ? "selected" : ""}>${v}</option>`).join("")}</select></div>
      <button class="btn btn-main" id="stSave">حفظ الحالة</button></div>
      <div class="field" style="margin-top:.8rem"><label>ملاحظات داخلية (مش بتظهر للعميل)</label><textarea id="adminNotes" rows="2">${esc(o.admin_notes || "")}</textarea></div>
      <button class="btn btn-light btn-sm" style="margin-top:.5rem" id="notesSave">حفظ الملاحظة</button></div>
    <div class="sec"><div class="actions" style="margin-top:0">
      ${o.status === "new" ? `<button class="btn btn-main" data-quick="confirmed">✓ تأكيد الأوردر</button>` : ""}
      ${["new", "confirmed"].includes(o.status) ? `<button class="btn btn-accent" data-quick="ready">📦 جاهز للشحن</button>` : ""}
      ${o.status === "ready" && can("bosta") ? `<button class="btn btn-accent" id="toBosta">🚚 ابعت لبوسطة</button>` : ""}
      ${["new", "confirmed", "ready"].includes(o.status) ? `<button class="btn btn-light" id="toManual">📮 شحن مع شركة تانية</button>` : ""}
      <button class="btn btn-light" data-print="a4">🖨️ فاتورة A4</button><button class="btn btn-light" data-print="80">🧾 فاتورة 80mm</button></div></div>
  </div>`;
  const close = () => w.remove();
  w.addEventListener("change", e => { if (e.target.id === "carrierSel") $("#carrierOther", w).style.display = e.target.value === "__other" ? "" : "none"; });
  w.onclick = async e => {
    if (e.target === w || e.target.closest("[data-close]")) return close();
    const q = e.target.closest("[data-quick]"); if (q) { close(); return setStatus([o.id], q.dataset.quick); }
    const p = e.target.closest("[data-print]"); if (p) return printInvoices([o.id], p.dataset.print);
    if (e.target.id === "toBosta") { close(); return sendToBosta([o.id]); }
    if (e.target.id === "toManual") { close(); return manualShip([o]); }
    if (e.target.id === "paySave") {
      const v = $("#paySel", w).value; if (v === o.payment_status) return;
      const { error } = await DB.from("orders").update({ payment_status: v }).eq("id", o.id);
      if (error) return toast("ما اتحفظش: " + error.message, true);
      toast(`حالة الدفع اتغيّرت: ${PAY_STATUS[v]}`); close(); return route();
    }
    if (e.target.id === "shipSave") {
      const carrier = readCarrier(w); if (!carrier) return toast("اكتب اسم شركة الشحن", true);
      const { error } = await DB.from("orders").update({ carrier, tracking_no: $("#trackEdit", w).value.trim() || null }).eq("id", o.id);
      toast(error ? "ما اتحفظش" : "بيانات الشحن اتحفظت ✓", !!error); if (!error) route();
    }
    if (e.target.id === "stSave") {
      const s = $("#stSel", w).value; if (s === o.status) return;
      if (["cancelled", "returned"].includes(s) && !(await confirmBox(`تغيير الحالة لـ "${STATUS[s]}"؟ المخزون هيرجع للمنتجات.`, "تأكيد", true))) return;
      close(); return setStatus([o.id], s);
    }
    if (e.target.id === "depPaid") {
      const v = e.target.checked;
      const { error } = await DB.from("orders").update({ deposit_paid: v }).eq("id", o.id);
      if (error) { e.target.checked = !v; return toast("ما اتحفظش", true); }
      toast(v ? "العربون اتسجّل إنه وصل" : "اتلغى تسجيل العربون"); close(); return openOrder(o.id);
    }
    if (e.target.id === "notesSave") {
      const { error } = await DB.from("orders").update({ admin_notes: $("#adminNotes", w).value }).eq("id", o.id);
      toast(error ? "ما اتحفظتش" : "الملاحظة اتحفظت", !!error);
    }
  };
  document.body.appendChild(w);
}

/* ================= المنتجات ================= */
let PRODS = [];
async function viewProducts() {
  const main = $("#main");
  main.innerHTML = `<div class="page-title"><h1>المنتجات</h1><div style="display:flex;gap:.5rem"><button class="btn btn-light" id="impProd">استيراد من Excel</button><button class="btn btn-main" id="addProd">+ منتج جديد</button></div></div>
    <div class="toolbar"><input class="search" id="q" placeholder="ابحث باسم المنتج…">
      <select class="search" id="catF" style="flex:0 0 180px"><option value="">كل الأقسام</option>${Object.entries(PROD_CATS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></div>
    <div class="table-wrap"><table><thead><tr><th></th><th>المنتج</th><th>القسم</th><th>السعر</th><th>المخزون</th><th>ظاهر في المتجر</th></tr></thead>
    <tbody id="rows"><tr><td colspan="6" class="empty-row">جاري التحميل…</td></tr></tbody></table></div>`;
  const { data } = await DB.from("products").select("*").eq("brand", CONFIG.BRAND).order("sort").order("created_at", { ascending: false });
  PRODS = data || [];
  const draw = () => {
    const q = $("#q").value.trim(), c = $("#catF").value;
    const list = PRODS.filter(p => (!q || p.name.includes(q)) && (!c || p.category === c));
    $("#rows").innerHTML = list.map(p => {
      const total = Object.values(p.stock || {}).reduce((s, n) => s + (+n || 0), 0);
      return `<tr data-id="${p.id}"><td style="width:60px">${p.images?.[0] ? `<img class="thumb-sm" src="${esc(p.images[0])}">` : `<div class="thumb-sm"></div>`}</td>
        <td><b>${esc(p.name)}</b>${p.tag ? ` <span class="badge">${esc(p.tag)}</span>` : ""}</td><td>${PROD_CATS[p.category] || esc(p.category)}</td>
        <td><b>${money(p.price)}</b>${p.old_price ? `<div class="muted" style="font-size:.8rem;text-decoration:line-through">${money(p.old_price)}</div>` : ""}</td>
        <td><span class="badge ${total === 0 ? "b-returned" : ""}">${total === 0 ? "نفذ" : total + " قطعة"}</span>
          <div class="muted" style="font-size:.78rem">${Object.entries(p.stock || {}).map(([s, n]) => `${esc(s)}: ${n}`).join(" · ")}</div></td>
        <td><label class="switch" data-noopen><input type="checkbox" data-active="${p.id}" ${p.active ? "checked" : ""}><span></span></label></td></tr>`;
    }).join("") || `<tr><td colspan="6" class="empty-row">مفيش منتجات — دوس "منتج جديد" وابدأ</td></tr>`;
  };
  $("#q").oninput = draw; $("#catF").onchange = draw;
  $("#addProd").onclick = () => editProduct(null);
  $("#impProd").onclick = () => importProducts();
  $("#rows").onclick = async e => {
    const a = e.target.closest("[data-active]");
    if (a) { const { error } = await DB.from("products").update({ active: a.checked }).eq("id", +a.dataset.active);
      toast(error ? "ما اتحفظش" : a.checked ? "المنتج ظاهر في المتجر" : "المنتج اتخفى من المتجر", !!error);
      const p = PRODS.find(x => x.id === +a.dataset.active); if (p) p.active = a.checked; return; }
    if (e.target.closest("[data-noopen]")) return;
    const r = e.target.closest("tr[data-id]"); if (r) editProduct(+r.dataset.id);
  };
  draw();
}

async function editProduct(id) {
  let p = id ? (PRODS.find(x => x.id === id) || (await DB.from("products").select("*").eq("id", id).maybeSingle()).data) : null;
  p = p ? JSON.parse(JSON.stringify(p)) : { name: "", name_en: "", description_en: "", category: Object.keys(PROD_CATS)[0], price: "", old_price: null, tag: "", description: "", colors: [], images: [], stock: {}, active: true, sort: 0 };
  let sizes = Object.entries(p.stock || {});
  if (!sizes.length) sizes = [["", ""]];
  const w = document.createElement("div"); w.className = "modal-wrap";
  w.innerHTML = `<div class="modal">
    <div class="dr-head"><h2>${id ? "تعديل منتج" : "منتج جديد"}</h2><button class="x" data-close>×</button></div>
    <form class="form-grid" id="pf">
      <div class="row">
        <div class="field"><label>اسم المنتج *</label><input name="name" required value="${esc(p.name)}"></div>
        <div class="field"><label>الاسم بالإنجليزي <span class="muted" style="font-weight:500">(للنسخة الإنجليزي)</span></label><input name="name_en" dir="ltr" value="${esc(p.name_en || "")}" placeholder="e.g. Satin evening dress"></div>
      </div>
      <div class="row3">
        <div class="field"><label>القسم *</label><select name="category">${Object.entries(PROD_CATS).map(([k, v]) => `<option value="${k}" ${k === p.category ? "selected" : ""}>${v}</option>`).join("")}</select></div>
        <div class="field"><label>السعر (${CURRENCY}) *</label><input name="price" type="number" min="0" step="1" required value="${esc(p.price)}"></div>
        <div class="field"><label>السعر قبل الخصم</label><input name="old_price" type="number" min="0" step="1" value="${esc(p.old_price ?? "")}" placeholder="اختياري"></div>
      </div>
      <div class="row">
        <div class="field"><label>شارة على المنتج</label><select name="tag">${["", "جديد", "خصم"].map(t => `<option value="${t}" ${t === (p.tag || "") ? "selected" : ""}>${t || "من غير"}</option>`).join("")}</select></div>
        <div class="field"><label>الترتيب في المتجر</label><input name="sort" type="number" value="${esc(p.sort ?? 0)}"><small class="muted">الرقم الأصغر يظهر الأول</small></div>
      </div>
      <div class="row">
        <div class="field"><label>الوصف</label><textarea name="description" rows="3">${esc(p.description)}</textarea></div>
        <div class="field"><label>الوصف بالإنجليزي</label><textarea name="description_en" rows="3" dir="ltr">${esc(p.description_en || "")}</textarea></div>
      </div>
      <p class="muted" style="font-size:.82rem;margin-top:-.4rem">لو سبت الإنجليزي فاضي، النسخة الإنجليزي من الموقع هتعرض الاسم العربي.</p>
      <div class="field"><label>الصور <span class="muted" style="font-weight:500">(أول صورة هي الأساسية)</span></label>
        <div class="imgs" id="imgs"></div><input type="file" id="fileIn" accept="image/*" multiple class="hidden"></div>
      <div class="field"><label>المقاسات والمخزون</label>
        <div class="size-rows" id="sizes"></div>
        <div class="actions" style="margin-top:.4rem"><button type="button" class="btn btn-light btn-sm" id="addSize">+ مقاس</button>
          <button type="button" class="btn btn-light btn-sm" data-preset="S,M,L,XL">S–XL</button>
          <button type="button" class="btn btn-light btn-sm" data-preset="S,M,L,XL,XXL">S–XXL</button>
          <button type="button" class="btn btn-light btn-sm" data-preset="30,32,34,36,38">30–38</button>
          <button type="button" class="btn btn-light btn-sm" data-preset="مقاس واحد">مقاس واحد</button></div></div>
      <div class="field"><label>الألوان المتاحة <span class="muted" style="font-weight:500">(دوس على اللون عشان تضيفه أو تشيله)</span></label>
        <div class="colors-picked" id="colors"></div>
        <div class="palette" id="palette"></div>
        <details class="custom-color"><summary>+ لون مش موجود في القايمة</summary>
          <div class="custom-row"><input id="ccName" placeholder="اسم اللون، مثلاً: زيتي فاتح"><input type="color" id="ccHex" value="#888888"><button type="button" class="btn btn-light btn-sm" id="ccAdd">إضافة</button></div>
        </details></div>
      <label style="display:flex;gap:.6rem;align-items:center;font-weight:700"><span class="switch"><input type="checkbox" name="active" ${p.active ? "checked" : ""}><span></span></span> ظاهر في المتجر</label>
      <div class="actions" style="justify-content:space-between;border-top:1px solid #F0F1F4;padding-top:1rem">
        ${id ? `<button type="button" class="btn btn-danger" id="delProd">حذف المنتج</button>` : "<span></span>"}
        <div style="display:flex;gap:.5rem"><button type="button" class="btn btn-light" data-close>إلغاء</button><button class="btn btn-main" id="saveProd">حفظ</button></div>
      </div>
    </form></div>`;
  document.body.appendChild(w);

  const drawImgs = () => {
    $("#imgs", w).innerHTML = p.images.map((u, i) => `<div class="img-box"><img src="${esc(u)}"><button type="button" data-rmimg="${i}">×</button>${i === 0 ? `<div class="first">الأساسية</div>` : `<button type="button" data-firstimg="${i}" style="top:auto;bottom:4px;width:auto;padding:0 .4rem;border-radius:6px;font-size:.65rem">خليها الأساسية</button>`}</div>`).join("")
      + `<label class="img-add" for="fileIn">+ صور<br><small>من الجهاز</small></label>`;
  };
  const drawSizes = () => {
    $("#sizes", w).innerHTML = `<div class="size-row muted" style="font-size:.8rem;font-weight:700"><span>المقاس</span><span>الكمية المتاحة</span><span></span></div>` +
      sizes.map(([s, q], i) => `<div class="size-row"><input data-sz="${i}" value="${esc(s)}" placeholder="مثلاً M"><input data-qty="${i}" type="number" min="0" value="${esc(q)}" placeholder="0">
      <button type="button" class="x" data-rmsize="${i}">×</button></div>`).join("");
  };
  // تحويل الألوان القديمة (hex بس) للشكل الجديد "الاسم|hex"
  p.colors = (p.colors || []).map(c => String(c).includes("|") ? c : `${colorName(c) || c}|${c}`);
  const has = hex => p.colors.some(c => colorHex(c).toLowerCase() === hex.toLowerCase());
  const drawColors = () => {
    $("#colors", w).innerHTML = p.colors.length ? p.colors.map((c, i) => `<span class="cpick"><i style="background:${esc(colorHex(c))}"></i>${esc(colorName(c))}<button type="button" data-rmcolor="${i}" aria-label="شيل">×</button></span>`).join("")
      : `<span class="muted" style="font-size:.9rem">لسه ما اخترتش ألوان</span>`;
    $("#palette", w).innerHTML = COLOR_PRESETS.map(([n, h]) => `<button type="button" class="sw ${has(h) ? "on" : ""}" data-preset-color="${n}|${h}" title="${n}"><i style="background:${h}"></i><span>${n}</span></button>`).join("");
  };
  drawImgs(); drawSizes(); drawColors();

  w.addEventListener("input", e => {
    if (e.target.dataset.sz !== undefined) sizes[+e.target.dataset.sz][0] = e.target.value;
    if (e.target.dataset.qty !== undefined) sizes[+e.target.dataset.qty][1] = e.target.value;
  });
  $("#fileIn", w).onchange = async e => {
    const files = [...e.target.files]; e.target.value = "";
    for (const f of files) {
      if (f.size > 5 * 1024 * 1024) { toast(`${f.name} أكبر من 5MB`, true); continue; }
      toast("جاري رفع الصورة…");
      const ext = (f.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
      const path = `${CONFIG.BRAND}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await DB.storage.from("products").upload(path, f, { cacheControl: "31536000", contentType: f.type });
      if (error) { toast("الصورة ما اترفعتش: " + error.message, true); continue; }
      p.images.push(DB.storage.from("products").getPublicUrl(path).data.publicUrl);
      drawImgs();
    }
    toast("الصور اترفعت ✓");
  };
  w.addEventListener("click", async e => {
    const t = e.target;
    if (t === w || t.closest("[data-close]")) return w.remove();
    if (t.dataset.rmimg !== undefined) { p.images.splice(+t.dataset.rmimg, 1); drawImgs(); }
    if (t.dataset.firstimg !== undefined) { const [x] = p.images.splice(+t.dataset.firstimg, 1); p.images.unshift(x); drawImgs(); }
    if (t.dataset.rmsize !== undefined) { sizes.splice(+t.dataset.rmsize, 1); if (!sizes.length) sizes.push(["", ""]); drawSizes(); }
    if (t.id === "addSize") { sizes.push(["", ""]); drawSizes(); }
    if (t.dataset.preset) { const cur = Object.fromEntries(sizes); sizes = t.dataset.preset.split(",").map(s => [s, cur[s] ?? ""]); drawSizes(); }
    const rc = t.closest("[data-rmcolor]"); if (rc) { p.colors.splice(+rc.dataset.rmcolor, 1); drawColors(); }
    const pc = t.closest("[data-preset-color]");
    if (pc) { const v = pc.dataset.presetColor, hx = colorHex(v);
      if (has(hx)) p.colors = p.colors.filter(c => colorHex(c).toLowerCase() !== hx.toLowerCase()); else p.colors.push(v);
      drawColors(); }
    if (t.id === "ccAdd") { const n = $("#ccName", w).value.trim(), hx = $("#ccHex", w).value;
      if (!n) return toast("اكتب اسم اللون", true);
      p.colors.push(`${n.replace(/\|/g, "")}|${hx}`); $("#ccName", w).value = ""; drawColors(); }
    if (t.id === "delProd") {
      if (!(await confirmBox(`حذف "${esc(p.name)}" نهائيًا؟ لو عايز تخفيه بس، اقفل "ظاهر في المتجر".`, "حذف", true))) return;
      const { error } = await DB.from("products").delete().eq("id", id);
      if (error) return toast("ما اتحذفش: " + error.message, true);
      w.remove(); toast("المنتج اتحذف"); if (location.hash.startsWith("#products")) route();
    }
  });
  $("#pf", w).onsubmit = async e => {
    e.preventDefault();
    const f = e.target;
    const stock = {};
    for (const [s, q] of sizes) { if (String(s).trim()) stock[String(s).trim()] = Math.max(0, parseInt(q) || 0); }
    if (!Object.keys(stock).length) return toast("ضيف مقاس واحد على الأقل (أو اختار مقاس واحد)", true);
    const row = {
      brand: CONFIG.BRAND, name: f.name.value.trim(), name_en: f.name_en.value.trim() || null, category: f.category.value, price: +f.price.value,
      old_price: f.old_price.value ? +f.old_price.value : null, tag: f.tag.value || null, description: f.description.value.trim(), description_en: f.description_en.value.trim() || null,
      sort: parseInt(f.sort.value) || 0, active: f.active.checked, colors: p.colors, images: p.images, stock,
    };
    const btn = $("#saveProd", w); btn.disabled = true;
    const { error } = id ? await DB.from("products").update(row).eq("id", id) : await DB.from("products").insert(row);
    btn.disabled = false;
    if (error) return toast("ما اتحفظش: " + error.message, true);
    w.remove(); toast(id ? "التعديلات اتحفظت ✓" : "المنتج اتضاف ✓");
    if (location.hash.startsWith("#products")) route(); else go("products");
  };
}

/* ================= الشحن والدفع ================= */
async function viewShipping() {
  const main = $("#main");
  const [{ data: zones }, { data: st }, { data: govs }] = await Promise.all([
    DB.from("shipping_zones").select("*").eq("brand", CONFIG.BRAND),
    DB.from("store_settings").select("*").eq("brand", CONFIG.BRAND).maybeSingle(),
    DB.from("governorates").select("*").order("sort"),
  ]);
  const z = Object.fromEntries((zones || []).map(r => [r.zone, r.price]));
  main.innerHTML = `<div class="page-title"><h1>الشحن والدفع</h1></div>
    <form id="sf" class="grid2" style="align-items:start">
      <div class="card"><h3>سعر الشحن لكل منطقة</h3>
        <p class="muted" style="margin-bottom:1rem;font-size:.9rem">العميل بيختار محافظته في صفحة الدفع، والسعر بيتحسب لوحده حسب المنطقة.</p>
        <div class="form-grid">${Object.entries(ZONES).map(([k, v]) => `<div class="field"><label>${v}</label><input type="number" min="0" name="z_${k}" value="${esc(z[k] ?? "")}"></div>`).join("")}</div>
        <div class="sec"><div class="field"><label>شحن مجاني للطلبات من (${CURRENCY})</label><input type="number" min="0" name="free" value="${esc(st?.free_shipping_from ?? "")}" placeholder="سيبه فاضي لو مفيش شحن مجاني"></div></div>
      </div>
      <div class="card"><h3>طرق الدفع</h3>
        <label style="display:flex;gap:.7rem;align-items:center;margin-bottom:.9rem"><span class="switch"><input type="checkbox" name="cod" ${st?.cod_enabled ? "checked" : ""}><span></span></span><b>الدفع عند الاستلام</b></label>
        <label style="display:flex;gap:.7rem;align-items:center"><span class="switch"><input type="checkbox" name="online" ${st?.online_enabled ? "checked" : ""}><span></span></span><b>الدفع أونلاين (Paymob)</b></label>
        <p class="muted" style="font-size:.85rem;margin-top:.5rem">شغّل الأونلاين بس بعد ما حساب Paymob يتفعّل ومفاتيحه تتحط في السيرفر.</p>
        <div class="sec"><div class="field"><label>رقم انستاباي (للعربون)</label><input name="ipay" dir="ltr" placeholder="01xxxxxxxxx أو name@instapay" value="${esc(st?.instapay ?? "")}">
          <small class="muted">العميل بيحوّل عليه العربون: قيمة الشحن، أو 50% لو الطلب فوق 2,000. رقم الواتساب بيتظبط من "محتوى الموقع".</small></div></div>
        <div class="sec"><div class="field"><label>تنبيه المخزون لما يوصل لـ</label><input type="number" min="0" name="low" value="${esc(st?.low_stock_alert ?? 3)}"></div></div>
        <button class="btn btn-main btn-block" style="margin-top:1.2rem">حفظ الإعدادات</button>
      </div>
    </form>
    <div class="card" style="margin-top:1.2rem"><h3>المحافظات ومناطقها</h3>
      <div class="grid2" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr))">${Object.entries(ZONES).map(([k, v]) => `<div><b>${v}</b> <span class="muted">(${money(z[k])})</span>
        <p class="muted" style="font-size:.9rem;margin-top:.3rem">${(govs || []).filter(g => g.zone === k).map(g => esc(g.name)).join("، ")}</p></div>`).join("")}</div></div>`;
  $("#sf").onsubmit = async e => {
    e.preventDefault(); const f = e.target;
    const zr = Object.keys(ZONES).map(k => DB.from("shipping_zones").update({ price: +f["z_" + k].value || 0 }).eq("brand", CONFIG.BRAND).eq("zone", k));
    const sr = DB.from("store_settings").update({
      free_shipping_from: f.free.value ? +f.free.value : null, cod_enabled: f.cod.checked, online_enabled: f.online.checked,
      low_stock_alert: parseInt(f.low.value) || 0, instapay: f.ipay.value.trim() || null,
    }).eq("brand", CONFIG.BRAND);
    const res = await Promise.all([...zr, sr]);
    const err = res.find(r => r.error);
    toast(err ? "ما اتحفظش: " + err.error.message : "الإعدادات اتحفظت ✓", !!err);
    if (!err) viewShipping();
  };
}

/* ================= الكوبونات ================= */
async function viewCoupons() {
  const main = $("#main");
  const { data } = await DB.from("coupons").select("*").eq("brand", CONFIG.BRAND).order("created_at", { ascending: false });
  main.innerHTML = `<div class="page-title"><h1>كوبونات الخصم</h1></div>
    <div class="grid2" style="align-items:start">
      <div class="table-wrap"><table style="min-width:0"><thead><tr><th>الكود</th><th>الخصم</th><th>شغّال</th><th></th></tr></thead><tbody>
      ${(data || []).map(c => `<tr style="cursor:default"><td><b dir="ltr">${esc(c.code)}</b></td><td>${c.percent}%</td>
        <td><label class="switch"><input type="checkbox" data-toggle="${esc(c.code)}" ${c.active ? "checked" : ""}><span></span></label></td>
        <td><button class="btn btn-danger btn-sm" data-del="${esc(c.code)}">حذف</button></td></tr>`).join("") || `<tr><td colspan="4" class="empty-row">مفيش كوبونات</td></tr>`}
      </tbody></table></div>
      <form class="card form-grid" id="cf"><h3 style="margin:0">كوبون جديد</h3>
        <div class="field"><label>الكود</label><input name="code" required placeholder="مثلاً SALE20" dir="ltr" style="text-transform:uppercase"></div>
        <div class="field"><label>نسبة الخصم %</label><input name="percent" type="number" min="1" max="90" required></div>
        <button class="btn btn-main">إضافة</button></form></div>`;
  $("#cf").onsubmit = async e => {
    e.preventDefault();
    const { error } = await DB.from("coupons").insert({ brand: CONFIG.BRAND, code: e.target.code.value.trim().toUpperCase(), percent: +e.target.percent.value });
    toast(error ? (error.code === "23505" ? "الكود ده موجود قبل كده" : "ما اتضافش: " + error.message) : "الكوبون اتضاف ✓", !!error);
    if (!error) viewCoupons();
  };
  main.onclick = async e => {
    const t = e.target.closest("[data-toggle]");
    if (t) { const { error } = await DB.from("coupons").update({ active: t.checked }).eq("brand", CONFIG.BRAND).eq("code", t.dataset.toggle); toast(error ? "ما اتحفظش" : "اتحفظ ✓", !!error); }
    const d = e.target.closest("[data-del]");
    if (d && await confirmBox(`حذف الكوبون ${esc(d.dataset.del)}؟`, "حذف", true)) {
      await DB.from("coupons").delete().eq("brand", CONFIG.BRAND).eq("code", d.dataset.del); viewCoupons();
    }
  };
}

/* ================= الأقسام ================= */
async function viewCategories() {
  const main = $("#main");
  await loadCats();
  const { data: prods } = await DB.from("products").select("id,category").eq("brand", CONFIG.BRAND);
  const count = k => (prods || []).filter(p => p.category === k).length;
  main.innerHTML = `<div class="page-title"><h1>الأقسام</h1></div>
    <form class="card" id="newCat" style="display:flex;gap:.6rem;align-items:flex-end;margin-bottom:1rem;flex-wrap:wrap">
      <div class="field" style="flex:1;min-width:200px"><label>قسم جديد</label><input name="name" required placeholder="مثلاً: جيبات"></div>
      <button class="btn btn-main">+ إضافة القسم</button></form>
    <p class="muted" style="font-size:.88rem;margin-bottom:.8rem">"في القايمة" = يظهر في قايمة الموقع اللي فوق · "في الرئيسية" = يظهر في "تسوّق حسب القسم" · رتّب بالأسهم.</p>
    <div class="table-wrap"><table><thead><tr><th style="width:64px"></th><th>القسم</th><th>المنتجات</th><th>في القايمة</th><th>في الرئيسية</th><th>ظاهر</th><th>ترتيب</th><th></th></tr></thead>
    <tbody>${CATS.map((c, i) => `<tr style="cursor:default" data-key="${esc(c.key)}">
      <td>${c.image ? `<img class="thumb-sm" src="${esc(c.image)}">` : `<div class="thumb-sm"></div>`}</td>
      <td><b>${esc(c.name)}</b>${c.name_en ? `<div class="muted" style="font-size:.8rem" dir="ltr">${esc(c.name_en)}</div>` : ""}</td><td>${count(c.key)}</td>
      <td><label class="switch"><input type="checkbox" data-flag="show_in_menu" ${c.show_in_menu ? "checked" : ""}><span></span></label></td>
      <td><label class="switch"><input type="checkbox" data-flag="show_on_home" ${c.show_on_home ? "checked" : ""}><span></span></label></td>
      <td><label class="switch"><input type="checkbox" data-flag="active" ${c.active ? "checked" : ""}><span></span></label></td>
      <td style="white-space:nowrap"><button class="btn btn-light btn-sm" data-move="-1" ${i === 0 ? "disabled" : ""}>↑</button> <button class="btn btn-light btn-sm" data-move="1" ${i === CATS.length - 1 ? "disabled" : ""}>↓</button></td>
      <td style="white-space:nowrap"><button class="btn btn-light btn-sm" data-sizes>📏 المقاسات${c.size_chart && c.size_chart.rows && c.size_chart.rows.length ? " ✓" : ""}</button> <button class="btn btn-light btn-sm" data-edit>تعديل</button> <button class="btn btn-danger btn-sm" data-del>حذف</button></td></tr>`).join("")
      || `<tr><td colspan="8" class="empty-row">مفيش أقسام</td></tr>`}</tbody></table></div>`;

  $("#newCat").onsubmit = async e => {
    e.preventDefault();
    const name = e.target.name.value.trim(); if (!name) return;
    const key = "c" + Date.now().toString(36);
    const sort = Math.max(0, ...CATS.map(c => c.sort || 0)) + 1;
    const { error } = await DB.from("categories").insert({ brand: CONFIG.BRAND, key, name, sort });
    toast(error ? "ما اتضافش: " + error.message : `القسم "${name}" اتضاف ✓`, !!error);
    if (!error) viewCategories();
  };
  main.onclick = async e => {
    const row = e.target.closest("tr[data-key]"); if (!row) return;
    const c = CATS.find(x => x.key === row.dataset.key);
    const flag = e.target.closest("[data-flag]");
    if (flag) {
      const { error } = await DB.from("categories").update({ [flag.dataset.flag]: flag.checked }).eq("brand", CONFIG.BRAND).eq("key", c.key);
      toast(error ? "ما اتحفظش" : "اتحفظ ✓", !!error); c[flag.dataset.flag] = flag.checked; return;
    }
    const mv = e.target.closest("[data-move]");
    if (mv) {
      const i = CATS.indexOf(c), j = i + +mv.dataset.move; if (j < 0 || j >= CATS.length) return;
      const order = CATS.slice(); [order[i], order[j]] = [order[j], order[i]];
      await Promise.all(order.map((x, n) => DB.from("categories").update({ sort: n + 1 }).eq("brand", CONFIG.BRAND).eq("key", x.key)));
      return viewCategories();
    }
    if (e.target.closest("[data-edit]")) return editCategory(c);
    if (e.target.closest("[data-sizes]")) return editSizeChart(c);
    if (e.target.closest("[data-del]")) {
      const n = count(c.key);
      if (!n) {
        if (!(await confirmBox(`حذف قسم "${esc(c.name)}"؟`, "حذف", true))) return;
      } else {
        const others = CATS.filter(x => x.key !== c.key);
        if (!others.length) return toast("لازم يفضل قسم واحد على الأقل تنقل له المنتجات", true);
        const target = await new Promise(res => {
          const w = document.createElement("div"); w.className = "modal-wrap";
          w.innerHTML = `<div class="modal sm"><p style="font-weight:700;margin-bottom:.6rem">قسم "${esc(c.name)}" فيه ${n} منتج</p>
            <div class="field"><label>انقل المنتجات دي لقسم:</label><select id="mvTo">${others.map(x => `<option value="${esc(x.key)}">${esc(x.name)}</option>`).join("")}</select></div>
            <div class="actions" style="justify-content:flex-end"><button class="btn btn-light" data-r="0">رجوع</button><button class="btn btn-danger" data-r="1">انقل واحذف القسم</button></div></div>`;
          w.onclick = ev => { const b = ev.target.closest("[data-r]"); if (b || ev.target === w) { const v = $("#mvTo", w).value; w.remove(); res(b?.dataset.r === "1" ? v : null); } };
          document.body.appendChild(w);
        });
        if (!target) return;
        const { error } = await DB.from("products").update({ category: target }).eq("brand", CONFIG.BRAND).eq("category", c.key);
        if (error) return toast("ما اتنقلوش: " + error.message, true);
      }
      const { error } = await DB.from("categories").delete().eq("brand", CONFIG.BRAND).eq("key", c.key);
      toast(error ? "ما اتحذفش: " + error.message : "القسم اتحذف", !!error);
      viewCategories();
    }
  };
}
function editCategory(c) {
  const w = document.createElement("div"); w.className = "modal-wrap";
  let image = c.image || "";
  const draw = () => {
    w.innerHTML = `<div class="modal sm"><div class="dr-head"><h2>تعديل القسم</h2><button class="x" data-close>×</button></div>
      <form class="form-grid" id="cf2">
        <div class="field"><label>اسم القسم</label><input name="name" required value="${esc(c.name)}"></div>
        <div class="field"><label>الاسم بالإنجليزي <span class="muted" style="font-weight:500">(للنسخة الإنجليزي)</span></label><input name="name_en" dir="ltr" value="${esc(c.name_en || "")}" placeholder="e.g. Dresses"></div>
        <div class="field"><label>صورة القسم <span class="muted" style="font-weight:500">(بتظهر في الصفحة الرئيسية — لو مفيش، بتظهر صورة أول منتج)</span></label>
          <div class="imgs">${image ? `<div class="img-box"><img src="${esc(image)}"><button type="button" data-rmimg>×</button></div>` : ""}
          <label class="img-add" for="catImg">${image ? "تغيير" : "+ صورة"}</label></div>
          <input type="file" id="catImg" accept="image/*" class="hidden"></div>
        <div class="actions" style="justify-content:flex-end"><button type="button" class="btn btn-light" data-close>إلغاء</button><button class="btn btn-main">حفظ</button></div>
      </form></div>`;
    $("#catImg", w).onchange = async ev => {
      const f = ev.target.files[0]; if (!f) return;
      if (f.size > 5 * 1024 * 1024) return toast("الصورة أكبر من 5MB", true);
      toast("جاري رفع الصورة…");
      const ext = (f.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
      const path = `${CONFIG.BRAND}/cat-${c.key}-${Date.now()}.${ext}`;
      const { error } = await DB.storage.from("products").upload(path, f, { cacheControl: "31536000", contentType: f.type });
      if (error) return toast("الصورة ما اترفعتش: " + error.message, true);
      image = DB.storage.from("products").getPublicUrl(path).data.publicUrl; draw();
    };
    $("#cf2", w).onsubmit = async ev => {
      ev.preventDefault();
      const { error } = await DB.from("categories").update({ name: ev.target.name.value.trim(), name_en: ev.target.name_en.value.trim() || null, image: image || null }).eq("brand", CONFIG.BRAND).eq("key", c.key);
      if (error) return toast("ما اتحفظش: " + error.message, true);
      w.remove(); toast("القسم اتحفظ ✓"); viewCategories();
    };
  };
  w.addEventListener("click", ev => {
    if (ev.target === w || ev.target.closest("[data-close]")) return w.remove();
    if (ev.target.closest("[data-rmimg]")) { image = ""; draw(); }
  });
  draw(); document.body.appendChild(w);
}

/* ================= الفريق ================= */
async function team(action, extra = {}) {
  const { data, error } = await DB.functions.invoke("team", { body: { brand: CONFIG.BRAND, action, ...extra } });
  if (error && !data) {
    let msg = error.message;
    try { const j = await error.context?.json?.(); if (j?.error) msg = j.error; } catch {}
    return { error: msg };
  }
  return data?.error ? { error: data.error } : data;
}
const permChips = m => m.role === "owner" ? `<span class="badge b-delivered">كل الصلاحيات</span>`
  : (m.perms || []).length ? m.perms.map(p => `<span class="badge">${PERMS.find(x => x[0] === p)?.[1] || p}</span>`).join(" ") : `<span class="muted">مفيش صلاحيات</span>`;
async function viewTeam() {
  const main = $("#main");
  main.innerHTML = `<div class="page-title"><h1>الفريق والصلاحيات</h1><button class="btn btn-main" id="addMember">+ إضافة موظف</button></div>
    <div class="table-wrap"><table><thead><tr><th>الإيميل</th><th>الدور</th><th>الصلاحيات</th><th>آخر دخول</th><th></th></tr></thead>
    <tbody id="rows"><tr><td colspan="5" class="empty-row">جاري التحميل…</td></tr></tbody></table></div>
    <p class="muted" style="font-size:.88rem;margin-top:.8rem">الموظف بيدخل من نفس صفحة لوحة التحكم بالإيميل والباسورد اللي هتعملهم له، وبيشوف بس الأجزاء اللي ليه صلاحية عليها.</p>`;
  $("#addMember").onclick = () => memberForm(null);
  const res = await team("list");
  if (res.error) {
    $("#rows").innerHTML = `<tr><td colspan="5" class="empty-row">${/Failed|fetch|404|not found|FunctionsFetchError|FunctionsRelayError/i.test(res.error)
      ? "صفحة الفريق لسه محتاجة تتفعّل على السيرفر (function اسمها team)." : esc(res.error)}</td></tr>`;
    return;
  }
  const members = res.members || [];
  $("#rows").innerHTML = members.map(m => `<tr style="cursor:default" data-uid="${esc(m.user_id)}">
    <td><b dir="ltr">${esc(m.email)}</b>${m.user_id === res.me ? ` <span class="badge">انت</span>` : ""}</td>
    <td>${m.role === "owner" ? "صاحب البراند" : "موظف"}</td><td style="max-width:360px">${permChips(m)}</td>
    <td class="muted" style="font-size:.85rem">${m.last_sign_in_at ? fmtDate(m.last_sign_in_at) : "لسه ما دخلش"}</td>
    <td style="white-space:nowrap">${m.user_id === res.me ? "" : `<button class="btn btn-light btn-sm" data-edit>الصلاحيات</button>
      <button class="btn btn-light btn-sm" data-pass>باسورد جديد</button> <button class="btn btn-danger btn-sm" data-rm>شيل</button>`}</td></tr>`).join("");
  main.onclick = async e => {
    const row = e.target.closest("tr[data-uid]"); if (!row) return;
    const m = members.find(x => x.user_id === row.dataset.uid);
    if (e.target.closest("[data-edit]")) return memberForm(m);
    if (e.target.closest("[data-pass]")) {
      const pw = await new Promise(res2 => {
        const w = document.createElement("div"); w.className = "modal-wrap";
        w.innerHTML = `<div class="modal sm"><p style="font-weight:700;margin-bottom:.6rem">باسورد جديد لـ <span dir="ltr">${esc(m.email)}</span></p>
          <div class="field"><input id="np" type="text" minlength="8" placeholder="8 حروف أو أكتر" dir="ltr"></div>
          <div class="actions" style="justify-content:flex-end"><button class="btn btn-light" data-r="0">رجوع</button><button class="btn btn-main" data-r="1">حفظ</button></div></div>`;
        w.onclick = ev => { const b = ev.target.closest("[data-r]"); if (b || ev.target === w) { const v = $("#np", w).value; w.remove(); res2(b?.dataset.r === "1" ? v : null); } };
        document.body.appendChild(w);
      });
      if (!pw) return;
      const r = await team("password", { user_id: m.user_id, password: pw });
      return toast(r.error ? r.error : "الباسورد اتغيّر ✓ — ابعته للموظف", !!r.error);
    }
    if (e.target.closest("[data-rm]")) {
      if (!(await confirmBox(`شيل <span dir="ltr">${esc(m.email)}</span> من فريق ${CONFIG.BRAND_NAME}؟ مش هيقدر يدخل لوحة التحكم تاني.`, "شيل", true))) return;
      const r = await team("remove", { user_id: m.user_id });
      toast(r.error ? r.error : "اتشال من الفريق", !!r.error); viewTeam();
    }
  };
}
function memberForm(m) {
  const w = document.createElement("div"); w.className = "modal-wrap";
  const has = p => (m?.perms || []).includes(p);
  w.innerHTML = `<div class="modal"><div class="dr-head"><h2>${m ? "صلاحيات " + `<span dir="ltr">${esc(m.email)}</span>` : "إضافة موظف"}</h2><button class="x" data-close>×</button></div>
    <form class="form-grid" id="mf">
      ${m ? "" : `<div class="row"><div class="field"><label>الإيميل</label><input name="email" type="email" required dir="ltr"></div>
        <div class="field"><label>باسورد</label><input name="password" type="text" minlength="8" dir="ltr" placeholder="8 حروف أو أكتر"><small class="muted">لو الإيميل ده عنده حساب قبل كده، سيب الباسورد فاضي.</small></div></div>`}
      <div class="field"><label>الدور</label><select name="role">
        <option value="staff" ${m?.role !== "owner" ? "selected" : ""}>موظف — بالصلاحيات اللي هتختارها</option>
        <option value="owner" ${m?.role === "owner" ? "selected" : ""}>صاحب البراند — كل حاجة + إدارة الفريق</option></select></div>
      <div class="field" id="permBox"><label>الصلاحيات</label>
        <div style="display:grid;gap:.5rem">${PERMS.map(([k, t, d]) => `<label style="display:flex;gap:.7rem;align-items:flex-start;padding:.7rem .8rem;border:1px solid #E6E8EC;border-radius:10px;cursor:pointer">
          <input type="checkbox" name="perm" value="${k}" ${has(k) ? "checked" : ""} style="margin-top:.3rem;width:17px;height:17px;accent-color:var(--main)">
          <span><b>${t}</b><br><small class="muted">${d}</small></span></label>`).join("")}</div></div>
      <div class="actions" style="justify-content:flex-end"><button type="button" class="btn btn-light" data-close>إلغاء</button><button class="btn btn-main" id="mfSave">${m ? "حفظ" : "إضافة"}</button></div>
    </form></div>`;
  const syncRole = () => $("#permBox", w).style.display = $("[name=role]", w).value === "owner" ? "none" : "";
  $("[name=role]", w).onchange = syncRole; syncRole();
  w.addEventListener("click", ev => { if (ev.target === w || ev.target.closest("[data-close]")) w.remove(); });
  $("#mf", w).onsubmit = async ev => {
    ev.preventDefault(); const f = ev.target;
    const perms = $$("[name=perm]:checked", w).map(x => x.value);
    const role = f.role.value;
    if (role === "staff" && !perms.length) return toast("اختار صلاحية واحدة على الأقل", true);
    const btn = $("#mfSave", w); btn.disabled = true;
    const r = m ? await team("update", { user_id: m.user_id, role, perms })
                : await team("add", { email: f.email.value.trim(), password: f.password.value, role, perms });
    btn.disabled = false;
    if (r.error) return toast(r.error, true);
    w.remove(); toast(m ? "الصلاحيات اتحفظت ✓" : "الموظف اتضاف ✓ — ابعتله الإيميل والباسورد ورابط لوحة التحكم"); viewTeam();
  };
  document.body.appendChild(w);
}

/* ================= محتوى الموقع ================= */
async function viewContent() {
  const main = $("#main");
  main.innerHTML = `<div class="page-title"><h1>محتوى الموقع</h1></div><div class="muted">جاري التحميل…</div>`;
  const { data: row } = await DB.from("site_content").select("data").eq("brand", CONFIG.BRAND).maybeSingle();
  const D = JSON.parse(JSON.stringify(CONFIG.CONTENT_DEFAULTS || {}));
  const saved = (row && row.data) || {};
  if (saved.banners) delete D.banner;
  const S = deepMerge(D, saved);
  if (!Array.isArray(S.banners)) S.banners = S.banner ? [S.banner] : [];
  S.announce = S.announce || {};
  if (!Array.isArray(S.announces)) S.announces = (S.announce.ar || S.announce.en) ? [{ ar: S.announce.ar || "", en: S.announce.en || "", show: true }] : [];
  delete S.banner;
  const pair = (path, label, opts = {}) => {
    const v = getPath(S, path) || {};
    const tag = opts.area ? "textarea" : "input";
    const val = k => esc(v[k] || "");
    return `<div class="field"><label>${label}</label><div class="row">
      ${opts.area ? `<textarea data-p="${path}.ar" rows="${opts.rows || 2}" placeholder="عربي">${val("ar")}</textarea>` : `<input data-p="${path}.ar" value="${val("ar")}" placeholder="عربي">`}
      ${opts.area ? `<textarea data-p="${path}.en" rows="${opts.rows || 2}" dir="ltr" placeholder="English">${val("en")}</textarea>` : `<input data-p="${path}.en" dir="ltr" value="${val("en")}" placeholder="English">`}
    </div>${opts.hint ? `<small class="muted">${opts.hint}</small>` : ""}</div>`;
  };
  const one = (path, label, opts = {}) => `<div class="field"><label>${label}</label><input data-p="${path}" value="${esc(getPath(S, path) || "")}" ${opts.ltr ? 'dir="ltr"' : ""} placeholder="${opts.ph || ""}">${opts.hint ? `<small class="muted">${opts.hint}</small>` : ""}</div>`;
  const toggle = (path, label) => `<label style="display:flex;gap:.6rem;align-items:center;font-weight:700"><span class="switch"><input type="checkbox" data-p="${path}" ${getPath(S, path) !== false ? "checked" : ""}><span></span></span>${label}</label>`;
  const img = (path, label) => { const u = getPath(S, path) || ""; return `<div class="field"><label>${label}</label>
    <div class="imgs" data-img="${path}">${u ? `<div class="img-box" style="width:160px"><img src="${esc(u)}"><button type="button" data-rmimg="${path}">×</button></div>` : ""}
    <label class="img-add" style="width:160px">${u ? "تغيير" : "+ صورة"}<input type="file" accept="image/*" data-upimg="${path}" class="hidden"></label></div>
    <small class="muted">لو مفيش صورة، بيظهر الرسم الافتراضي أو صورة منتج.</small></div>`; };
  const banners = () => S.banners.map((b, i) => `<div class="card" style="padding:1rem;margin-bottom:.8rem;background:#FAFBFC">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:.5rem;margin-bottom:.6rem;flex-wrap:wrap">
        <b>إعلان ${i + 1}</b>
        <div style="display:flex;gap:.4rem;align-items:center">${toggle(`banners.${i}.show`, "ظاهر")}
          <button type="button" class="btn btn-light btn-sm" data-mvban="${i}:-1" ${i === 0 ? "disabled" : ""}>↑</button>
          <button type="button" class="btn btn-light btn-sm" data-mvban="${i}:1" ${i === S.banners.length - 1 ? "disabled" : ""}>↓</button>
          <button type="button" class="btn btn-danger btn-sm" data-rmban="${i}">حذف</button></div></div>
      ${pair(`banners.${i}.eyebrow`, "السطر الصغير")}
      ${pair(`banners.${i}.title`, "العنوان", { area: true, rows: 2 })}
      ${pair(`banners.${i}.text`, "النص", { area: true, rows: 2, hint: "اكتب <b dir=\"ltr\">{code}</b> في المكان اللي عايز كود الخصم يظهر فيه." })}
      ${one(`banners.${i}.code`, "كود الخصم (اختياري)", { ltr: true, hint: "اعمل الكود نفسه من صفحة الكوبونات." })}
      ${pair(`banners.${i}.btn`, "الزرار", { hint: "سيبه فاضي عشان الزرار يختفي." })}${one(`banners.${i}.btn.link`, "لينك الزرار", { ltr: true, ph: "shop.html?cat=..." })}
      ${img(`banners.${i}.image`, "صورة الإعلان")}</div>`).join("") || `<p class="muted">مفيش إعلانات — دوس "إعلان جديد".</p>`;
  const testi = () => (S.testimonials.items || []).map((t, i) => `<div class="card" style="padding:1rem;margin-bottom:.6rem;background:#FAFBFC">
      ${pair(`testimonials.items.${i}.text`, `رأي ${i + 1}`, { area: true })}
      ${pair(`testimonials.items.${i}.name`, "اسم العميل")}
      <button type="button" class="btn btn-danger btn-sm" data-rmtesti="${i}">حذف الرأي ده</button></div>`).join("");

  const draw = () => {
    main.innerHTML = `<div class="page-title"><h1>محتوى الموقع</h1><div style="display:flex;gap:.5rem"><a class="btn btn-light" href="../index.html" target="_blank">فتح المتجر ↗</a><button class="btn btn-main" id="saveContent">حفظ التعديلات</button></div></div>
    <p class="muted" style="margin-bottom:1rem;font-size:.9rem">كل نص ليه خانة <b>عربي</b> وخانة <b>English</b>. حط الكلمة بين نجمتين <b dir="ltr">*كده*</b> عشان تظهر بلون مميّز، واعمل سطر جديد في العنوان عشان ينزل سطر.</p>
    <div class="form-grid">
      <div class="card"><h3>الشريط اللي فوق <span class="muted" style="font-weight:500;font-size:.85rem">— لو أكتر من رسالة، بيتبدّلوا كل 4 ثواني</span></h3>${toggle("announce.show", "الشريط ظاهر")}
        <div style="margin-top:.8rem">${S.announces.map((a, i) => `<div class="card" style="padding:.8rem 1rem;margin-bottom:.6rem;background:#FAFBFC">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:.5rem;flex-wrap:wrap"><b>رسالة ${i + 1}</b>
            <div style="display:flex;gap:.4rem;align-items:center">${toggle(`announces.${i}.show`, "ظاهرة")}<button type="button" class="btn btn-danger btn-sm" data-rmann="${i}">حذف</button></div></div>
          ${pair(`announces.${i}`, "")}</div>`).join("") || `<p class="muted" style="font-size:.88rem">مفيش رسايل — بيظهر نص الشحن المجاني أوتوماتيك.</p>`}</div>
        <button type="button" class="btn btn-light btn-sm" id="addAnn">+ رسالة جديدة</button></div>
      <div class="card"><h3>أول الصفحة الرئيسية</h3>
        ${pair("hero.eyebrow", "السطر الصغير اللي فوق العنوان")}
        ${pair("hero.title", "العنوان الكبير", { area: true, rows: 2 })}
        ${pair("hero.subtitle", "الوصف", { area: true, rows: 3 })}
        ${pair("hero.btn1", "الزرار الأول")}${one("hero.btn1.link", "لينك الزرار الأول", { ltr: true, ph: "shop.html" })}
        ${pair("hero.btn2", "الزرار التاني", { hint: "سيبه فاضي عشان الزرار يختفي." })}${one("hero.btn2.link", "لينك الزرار التاني", { ltr: true, ph: "shop.html?cat=..." })}
        ${img("hero.image", "صورة أول الصفحة")}</div>
      <div class="card"><h3>الإعلانات (البانرات) <span class="muted" style="font-weight:500;font-size:.85rem">— لو أكتر من واحد، بيلفّوا كل 6 ثواني</span></h3>
        ${banners()}
        <button type="button" class="btn btn-light btn-sm" id="addBanner">+ إعلان جديد</button></div>
      <div class="card"><h3>آراء العملاء</h3>${toggle("testimonials.show", "ظاهرة")}
        <div style="margin-top:.8rem">${testi()}</div>
        <button type="button" class="btn btn-light btn-sm" id="addTesti">+ رأي جديد</button></div>
      <div class="card"><h3>بيانات التواصل والسوشيال</h3>
        <div class="row">${one("contact.phone", "التليفون", { ltr: true })}${one("contact.whatsapp", "رقم الواتساب (بالكود الدولي)", { ltr: true, ph: "2010xxxxxxxx" })}</div>
        ${one("contact.email", "الإيميل", { ltr: true })}
        ${pair("contact.address", "العنوان")}
        ${pair("contact.hours", "مواعيد الرد")}
        <div class="row3">${one("contact.instagram", "Instagram", { ltr: true, ph: "https://instagram.com/..." })}${one("contact.facebook", "Facebook", { ltr: true, ph: "https://facebook.com/..." })}${one("contact.tiktok", "TikTok", { ltr: true, ph: "https://tiktok.com/@..." })}</div></div>
      <button class="btn btn-main" id="saveContent2" style="justify-self:start">حفظ التعديلات</button>
    </div>`;
  };
  const collect = () => {
    $$("[data-p]", main).forEach(el => setPath(S, el.dataset.p, el.type === "checkbox" ? el.checked : el.value.trim()));
  };
  draw();
  main.oninput = null;
  main.onclick = async e => {
    const t = e.target;
    if (t.id === "saveContent" || t.id === "saveContent2") {
      collect();
      S.announces = S.announces.filter(a => a.ar || a.en);
      t.disabled = true;
      const { error } = await DB.from("site_content").update({ data: S, updated_at: new Date().toISOString() }).eq("brand", CONFIG.BRAND);
      t.disabled = false;
      return toast(error ? "ما اتحفظش: " + error.message : "المحتوى اتحفظ ✓ — هيظهر في الموقع على طول", !!error);
    }
    if (t.id === "addAnn") { collect(); S.announces.push({ ar: "", en: "", show: true }); return draw(); }
    const ra = t.closest("[data-rmann]"); if (ra) { collect(); S.announces.splice(+ra.dataset.rmann, 1); return draw(); }
    if (t.id === "addBanner") { collect(); S.banners.push({ show: true, eyebrow: { ar: "", en: "" }, title: { ar: "", en: "" }, text: { ar: "", en: "" }, code: "", btn: { ar: "", en: "", link: "shop.html" }, image: "" }); return draw(); }
    const rb = t.closest("[data-rmban]"); if (rb) { if (!(await confirmBox("حذف الإعلان ده؟", "حذف", true))) return; collect(); S.banners.splice(+rb.dataset.rmban, 1); return draw(); }
    const mb = t.closest("[data-mvban]"); if (mb) { collect(); const [i, d] = mb.dataset.mvban.split(":").map(Number); const j = i + d; [S.banners[i], S.banners[j]] = [S.banners[j], S.banners[i]]; return draw(); }
    if (t.id === "addTesti") { collect(); S.testimonials.items = S.testimonials.items || []; S.testimonials.items.push({ text: { ar: "", en: "" }, name: { ar: "", en: "" } }); return draw(); }
    const rt = t.closest("[data-rmtesti]"); if (rt) { collect(); S.testimonials.items.splice(+rt.dataset.rmtesti, 1); return draw(); }
    const ri = t.closest("[data-rmimg]"); if (ri) { collect(); setPath(S, ri.dataset.rmimg, ""); return draw(); }
  };
  main.onchange = async e => {
    const up = e.target.closest("[data-upimg]"); if (!up) return;
    const f = up.files[0]; if (!f) return;
    if (f.size > 5 * 1024 * 1024) return toast("الصورة أكبر من 5MB", true);
    collect(); toast("جاري رفع الصورة…");
    const ext = (f.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
    const path = `${CONFIG.BRAND}/content-${Date.now()}.${ext}`;
    const { error } = await DB.storage.from("products").upload(path, f, { cacheControl: "31536000", contentType: f.type });
    if (error) return toast("الصورة ما اترفعتش: " + error.message, true);
    setPath(S, up.dataset.upimg, DB.storage.from("products").getPublicUrl(path).data.publicUrl);
    draw(); toast("الصورة اترفعت — دوس حفظ التعديلات");
  };
}
/* ================= الشمّاعة (أول الصفحة الرئيسية) ================= */
// بتشيل الخلفية السادة من الصورة: بتبدأ من حواف الصورة وتمسح أي لون قريب من لون الخلفية لحد ما توصل للقطعة
async function railCutout(file) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1100 / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * k), h = Math.round(bmp.height * k);
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(bmp, 0, 0, w, h);
  const im = x.getImageData(0, 0, w, h), d = im.data, n = w * h;
  const border = [];
  for (let i = 0; i < w; i += 2) border.push(i, (h - 1) * w + i);
  for (let j = 0; j < h; j += 2) border.push(j * w, j * w + w - 1);
  const med = ch => { const v = border.map(p => d[p * 4 + ch]).sort((a, b) => a - b); return v[v.length >> 1]; };
  const bg = [med(0), med(1), med(2)];
  const dist = new Float32Array(n);
  for (let p = 0; p < n; p++) { const r = d[p * 4] - bg[0], g = d[p * 4 + 1] - bg[1], b = d[p * 4 + 2] - bg[2]; dist[p] = Math.sqrt(r * r + g * g + b * b); }
  const T = 24, isBg = new Uint8Array(n), q = new Int32Array(n); let qh = 0, qt = 0;
  for (const p of border) if (!isBg[p] && dist[p] < T) { isBg[p] = 1; q[qt++] = p; }
  while (qh < qt) { const p = q[qh++], px = p % w;
    for (const nb of [p - 1, p + 1, p - w, p + w]) { if (nb < 0 || nb >= n) continue; if ((nb === p - 1 && px === 0) || (nb === p + 1 && px === w - 1)) continue;
      if (!isBg[nb] && dist[nb] < T) { isBg[nb] = 1; q[qt++] = nb; } } }
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let p = 0; p < n; p++) {
    const a = isBg[p] ? Math.max(0, Math.min(1, (dist[p] - 6) / 16)) : 1;
    d[p * 4 + 3] = Math.round(a * 255);
    if (a > .1) { const px = p % w, py = (p / w) | 0; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; }
  }
  if (x1 <= x0) throw new Error("مفيش قطعة واضحة في الصورة");
  x.putImageData(im, 0, 0);
  const pad = Math.round(Math.max(w, h) * .01);
  x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(w - 1, x1 + pad); y1 = Math.min(h - 1, y1 + pad);
  const o = document.createElement("canvas"); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1;
  o.getContext("2d").drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
  return await new Promise(res => o.toBlob(b => res(b), "image/webp", .9));
}

async function viewRail() {
  const main = $("#main");
  main.innerHTML = `<div class="page-title"><h1>الشمّاعة</h1></div><div class="muted">جاري التحميل…</div>`;
  const [{ data: row }, { data: prods }] = await Promise.all([
    DB.from("site_content").select("data").eq("brand", CONFIG.BRAND).maybeSingle(),
    DB.from("products").select("id,name,colors,images,active,price,stock").eq("brand", CONFIG.BRAND).order("sort"),
  ]);
  const P = prods || [];
  const R = JSON.parse(JSON.stringify((row && row.data && row.data.rail) || {}));
  const def = { enabled: true, title: { ar: "الشمّاعة", en: "The Rail" }, meta: { ar: "الكوليكشن الجديدة", en: "New collection" }, sub: { ar: "", en: "" },
    hint: { ar: "دوسي على أي قطعة\nعشان تشوفيها من قريب", en: "Tap any piece\nto see it up close" }, text: { ar: "", en: "" }, items: [] };
  for (const k in def) if (R[k] === undefined) R[k] = def[k];
  let autoCut = true;
  const pair = (key, label, area) => `<div class="field"><label>${label}</label><div class="row">
      ${area ? `<textarea data-rp="${key}.ar" rows="2" placeholder="عربي">${esc(R[key].ar || "")}</textarea><textarea data-rp="${key}.en" rows="2" dir="ltr" placeholder="English">${esc(R[key].en || "")}</textarea>`
             : `<input data-rp="${key}.ar" value="${esc(R[key].ar || "")}" placeholder="عربي"><input data-rp="${key}.en" dir="ltr" value="${esc(R[key].en || "")}" placeholder="English">`}</div></div>`;
  const imgSlot = (i, key, label, req) => { const u = R.items[i][key] || "";
    return `<div style="text-align:center"><div class="imgs">${u ? `<div class="img-box" style="width:110px;height:120px;background:#F4F1EA"><img src="${esc(u)}" style="object-fit:contain"><button type="button" data-rrm="${i}:${key}">×</button></div>` : ""}
      <label class="img-add" style="width:110px;height:120px">${u ? "تغيير" : "+ " + label}<input type="file" accept="image/*" class="hidden" data-rup="${i}:${key}"></label></div>
      <small class="muted">${label}${req ? " *" : " (اختياري)"}</small></div>`; };
  const colorsOf = id => { const p = P.find(x => String(x.id) === String(id)); return (p && p.colors) || []; };
  const itemCard = (it, i) => {
    const p = P.find(x => String(x.id) === String(it.product)); const cols = colorsOf(it.product);
    const warn = !p ? "اختار المنتج" : !it.front ? "ارفع صورة القدام" : p.active === false ? "المنتج مقفول في المتجر، مش هيظهر" : "";
    return `<div class="card" style="padding:1rem;margin-bottom:.8rem;background:#FAFBFC">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:.5rem;flex-wrap:wrap;margin-bottom:.7rem">
        <b>قطعة ${i + 1}${warn ? ` <span style="color:#B45309;font-weight:600;font-size:.85rem">— ${warn}</span>` : ""}</b>
        <div style="display:flex;gap:.4rem;align-items:center">
          <label style="display:flex;gap:.4rem;align-items:center;font-weight:700;font-size:.9rem"><span class="switch"><input type="checkbox" data-rshow="${i}" ${it.show !== false ? "checked" : ""}><span></span></span>ظاهرة</label>
          <button type="button" class="btn btn-light btn-sm" data-rmv="${i}:-1" ${i === 0 ? "disabled" : ""}>↑</button>
          <button type="button" class="btn btn-light btn-sm" data-rmv="${i}:1" ${i === R.items.length - 1 ? "disabled" : ""}>↓</button>
          <button type="button" class="btn btn-danger btn-sm" data-rdel="${i}">حذف</button></div></div>
      <div style="display:flex;gap:1rem;flex-wrap:wrap;align-items:flex-start">
        ${imgSlot(i, "front", "صورة القدام", true)}${imgSlot(i, "back", "صورة الضهر")}
        <div style="flex:1;min-width:220px;display:grid;gap:.6rem">
          <div class="field"><label>المنتج</label><select data-rprod="${i}"><option value="">— اختار المنتج —</option>${P.map(x => `<option value="${x.id}" ${String(x.id) === String(it.product) ? "selected" : ""}>${esc(x.name)}${x.active === false ? " (مقفول)" : ""}</option>`).join("")}</select>
            <small class="muted">السعر والمقاسات والمخزون بتيجي من صفحة المنتج.</small></div>
          <div class="field"><label>اللون اللي في الصورة</label><select data-rcol="${i}"><option value="">${cols.length ? "— اختار اللون —" : "المنتج ملوش ألوان"}</option>${cols.map(c => `<option value="${esc(c)}" ${c === it.color ? "selected" : ""}>${esc(colorName(c) || c)}</option>`).join("")}</select></div>
        </div></div></div>`; };
  const draw = () => {
    main.innerHTML = `<div class="page-title"><h1>الشمّاعة</h1><div style="display:flex;gap:.5rem"><a class="btn btn-light" href="../index.html" target="_blank">فتح المتجر ↗</a><button class="btn btn-light" id="railImp">استيراد من Excel</button><button class="btn btn-main" id="railSave">حفظ</button></div></div>
    <p class="muted" style="margin-bottom:1rem;font-size:.9rem">الشمّاعة بتظهر في أول الصفحة الرئيسية بدل الواجهة القديمة. كل قطعة = منتج بلون معيّن وصورته على شماعة. لو مفيش ولا قطعة جاهزة، الواجهة القديمة بتفضل ظاهرة.</p>
    <div class="form-grid">
      <div class="card"><h3>الإعدادات</h3>
        <label style="display:flex;gap:.6rem;align-items:center;font-weight:700;margin-bottom:.8rem"><span class="switch"><input type="checkbox" id="railOn" ${R.enabled !== false ? "checked" : ""}><span></span></span>الشمّاعة ظاهرة في أول الصفحة الرئيسية</label>
        ${pair("meta", "السطر العريض اللي فوق على اليمين")}${pair("sub", "السطر اللي تحته")}${pair("hint", "الجملة اللي فوق على الشمال", true)}
        ${pair("title", "الكلمة الكبيرة اللي تحت")}${pair("text", "الوصف جنبها", true)}</div>
      <div class="card"><h3>القطع على الشمّاعة <span class="muted" style="font-weight:500;font-size:.85rem">— بالترتيب من اليمين</span></h3>
        <label style="display:flex;gap:.6rem;align-items:center;font-weight:700;margin-bottom:.4rem"><span class="switch"><input type="checkbox" id="railCut" ${autoCut ? "checked" : ""}><span></span></span>شيل خلفية الصورة أوتوماتيك وأنا برفعها</label>
        <p class="muted" style="font-size:.85rem;margin:0 0 1rem">صوّر القطعة على شماعة قدام حيطة سادة فاتحة، والشماعة في نص الصورة من فوق. لو الصورة خلفيتها شفافة أصلاً (PNG)، اقفل الاختيار ده.</p>
        ${R.items.map(itemCard).join("") || `<p class="muted">لسه مفيش قطع — دوس "قطعة جديدة".</p>`}
        <button type="button" class="btn btn-light btn-sm" id="railAddItem">+ قطعة جديدة</button></div>
      <button class="btn btn-main" id="railSave2" style="justify-self:start">حفظ</button>
    </div>`;
  };
  const collect = () => {
    const on = $("#railOn", main); if (on) R.enabled = on.checked;
    $$("[data-rp]", main).forEach(el => { const [k, l] = el.dataset.rp.split("."); R[k] = R[k] || {}; R[k][l] = el.value.trim(); });
    $$("[data-rshow]", main).forEach(el => { R.items[+el.dataset.rshow].show = el.checked; });
    const c = $("#railCut", main); if (c) autoCut = c.checked;
  };
  draw();
  main.onclick = async e => {
    const t = e.target;
    if (t.id === "railSave" || t.id === "railSave2") {
      collect(); t.disabled = true;
      const { data: fresh } = await DB.from("site_content").select("data").eq("brand", CONFIG.BRAND).maybeSingle();
      const data = (fresh && fresh.data) || {}; data.rail = R;
      const { error } = fresh ? await DB.from("site_content").update({ data, updated_at: new Date().toISOString() }).eq("brand", CONFIG.BRAND)
                              : await DB.from("site_content").insert({ brand: CONFIG.BRAND, data });
      t.disabled = false;
      const ready = R.items.filter(it => it.show !== false && it.front && P.some(p => String(p.id) === String(it.product) && p.active !== false)).length;
      return toast(error ? "ما اتحفظش: " + error.message : `اتحفظ ✓ — ${ready} قطعة ظاهرة على الشمّاعة`, !!error);
    }
    if (t.id === "railImp") return importRail(() => viewRail());
    if (t.id === "railAddItem") { collect(); R.items.push({ product: "", color: "", front: "", back: "", show: true }); return draw(); }
    const del = t.closest("[data-rdel]"); if (del) { if (!(await confirmBox("تشيل القطعة دي من الشمّاعة؟ (المنتج نفسه مش هيتمسح)", "شيل", true))) return; collect(); R.items.splice(+del.dataset.rdel, 1); return draw(); }
    const mv = t.closest("[data-rmv]"); if (mv) { collect(); const [i, d] = mv.dataset.rmv.split(":").map(Number); [R.items[i], R.items[i + d]] = [R.items[i + d], R.items[i]]; return draw(); }
    const rm = t.closest("[data-rrm]"); if (rm) { collect(); const [i, k] = rm.dataset.rrm.split(":"); R.items[+i][k] = ""; return draw(); }
  };
  main.onchange = async e => {
    const t = e.target;
    if (t.dataset.rprod !== undefined) { collect(); const it = R.items[+t.dataset.rprod]; it.product = t.value; const cols = colorsOf(t.value); if (!cols.includes(it.color)) it.color = cols.length === 1 ? cols[0] : ""; return draw(); }
    if (t.dataset.rcol !== undefined) { R.items[+t.dataset.rcol].color = t.value; return; }
    if (t.id === "railCut") { autoCut = t.checked; return; }
    const up = t.dataset.rup; if (!up) return;
    const f = t.files[0]; if (!f) return;
    if (f.size > 12 * 1024 * 1024) return toast("الصورة أكبر من 12MB", true);
    collect(); const [i, key] = up.split(":");
    let blob = f, ext = (f.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
    try {
      if (autoCut) { toast("بشيل الخلفية…"); blob = await railCutout(f); if (blob !== f) ext = blob.type === "image/webp" ? "webp" : "png"; }
    } catch (err) { return toast("ما عرفتش أشيل الخلفية: " + err.message + " — جرّب صورة خلفيتها سادة أكتر، أو اقفل الشيل الأوتوماتيك", true); }
    toast("جاري رفع الصورة…");
    const path = `${CONFIG.BRAND}/rail-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
    const { error } = await DB.storage.from("products").upload(path, blob, { cacheControl: "31536000", contentType: blob.type || f.type });
    if (error) return toast("الصورة ما اترفعتش: " + error.message, true);
    R.items[+i][key] = DB.storage.from("products").getPublicUrl(path).data.publicUrl;
    draw(); toast("الصورة اترفعت — دوس حفظ");
  };
}

/* ================= العروض والنقاط ================= */
async function viewOffers() {
  const main = $("#main");
  const { data: st } = await DB.from("store_settings").select("*").eq("brand", CONFIG.BRAND).maybeSingle();
  let tiers = Array.isArray(st?.discount_tiers) ? st.discount_tiers.map(t => ({ min: t.min, pct: t.pct })) : [];
  const draw = () => {
    main.innerHTML = `<div class="page-title"><h1>العروض والنقاط</h1></div>
    <form id="of" class="grid2" style="align-items:start">
      <div class="card"><h3>خصم حسب قيمة الطلب</h3>
        <p class="muted" style="font-size:.88rem;margin-bottom:.8rem">بيظهر للعميل بار "فاضل كام على الخصم" في صفحة المنتج والسلة، ومعاه منتجات مقترحة. لو العميل معاه كوبون، بياخد الخصم الأكبر بس (مش الاتنين).</p>
        <div id="tiers">${tiers.map((t, i) => `<div class="row" style="align-items:flex-end;margin-bottom:.5rem;grid-template-columns:1fr 1fr auto">
          <div class="field"><label>من (${CURRENCY})</label><input type="number" min="1" data-tmin="${i}" value="${esc(t.min)}"></div>
          <div class="field"><label>الخصم %</label><input type="number" min="1" max="90" data-tpct="${i}" value="${esc(t.pct)}"></div>
          <button type="button" class="btn btn-danger btn-sm" data-trm="${i}" style="margin-bottom:.2rem">حذف</button></div>`).join("") || `<p class="muted">مفيش مراحل — البار مش هيظهر.</p>`}</div>
        <button type="button" class="btn btn-light btn-sm" id="addTier">+ مرحلة</button>
        <div class="sec"><div class="field"><label>"الكمية قليلة" تظهر لما المقاس يوصل لـ</label><input type="number" min="0" name="lowb" value="${esc(st?.low_stock_badge ?? 5)}"><small class="muted">بيظهر للعميل "فاضل X قطع بس" من الكمية الحقيقية. اكتب 0 عشان يختفي.</small></div></div>
      </div>
      <div class="card"><h3>نقاط الولاء</h3>
        <label style="display:flex;gap:.7rem;align-items:center;margin-bottom:1rem"><span class="switch"><input type="checkbox" name="loy" ${st?.loyalty_enabled ? "checked" : ""}><span></span></span><b>برنامج النقاط شغّال</b></label>
        <div class="form-grid">
          <div class="row"><div class="field"><label>نقط لكل 1 ${CURRENCY}</label><input type="number" step="0.1" min="0" name="per" value="${esc(st?.points_per_egp ?? 1)}"></div>
          <div class="field"><label>قيمة 100 نقطة (${CURRENCY})</label><input type="number" step="0.5" min="0" name="val100" value="${esc(+(((st?.point_value ?? 0.05) * 100).toFixed(2)))}"></div></div>
          <div class="row"><div class="field"><label>أقل عدد نقط يتستخدم</label><input type="number" min="0" name="minr" value="${esc(st?.min_redeem ?? 100)}"></div>
          <div class="field"><label>أقصى خصم بالنقط (% من الطلب)</label><input type="number" min="1" max="100" name="maxp" value="${esc(st?.max_redeem_pct ?? 30)}"></div></div>
        </div>
        <p class="muted" id="loyEx" style="font-size:.88rem;margin-top:.6rem"></p>
        <p class="muted" style="font-size:.82rem;margin-top:.4rem">النقط بتتضاف للعميل لما الأوردر يبقى "اتسلّم". لو اتلغى أو رجع، النقط المستخدمة بترجعله والمكتسبة بتتشال. العميل لازم يكون داخل بإيميله من صفحة "حسابي".</p>
        <button class="btn btn-main btn-block" style="margin-top:1.2rem">حفظ</button>
      </div>
    </form>`;
    const ex = () => { const f = $("#of"); const per = +f.per.value || 0, v = (+f.val100.value || 0) / 100;
      $("#loyEx").textContent = `مثال: أوردر بـ 1000 ${CURRENCY} = ${Math.floor(1000 * per)} نقطة = ${Math.floor(1000 * per * v)} ${CURRENCY} خصم على الأوردر الجاي (يعني ${(per * v * 100).toFixed(1)}% كاش باك).`; };
    ex(); $("#of").oninput = ex;
  };
  const readTiers = () => { tiers = tiers.map((t, i) => ({ min: +$(`[data-tmin="${i}"]`).value || 0, pct: +$(`[data-tpct="${i}"]`).value || 0 })); };
  draw();
  main.onclick = e => {
    if (e.target.id === "addTier") { readTiers(); const last = tiers[tiers.length - 1]; tiers.push({ min: last ? last.min * 2 : 1500, pct: last ? Math.min(90, last.pct + 5) : 5 }); return draw(); }
    const rm = e.target.closest("[data-trm]"); if (rm) { readTiers(); tiers.splice(+rm.dataset.trm, 1); return draw(); }
  };
  main.onsubmit = async e => {
    e.preventDefault(); readTiers(); const f = e.target;
    const clean = tiers.filter(t => t.min > 0 && t.pct >= 1 && t.pct <= 90).sort((a, b) => a.min - b.min);
    const { error } = await DB.from("store_settings").update({
      discount_tiers: clean, low_stock_badge: parseInt(f.lowb.value) || 0, loyalty_enabled: f.loy.checked,
      points_per_egp: +f.per.value || 0, point_value: (+f.val100.value || 0) / 100,
      min_redeem: parseInt(f.minr.value) || 0, max_redeem_pct: Math.min(100, Math.max(1, parseInt(f.maxp.value) || 30)),
    }).eq("brand", CONFIG.BRAND);
    toast(error ? "ما اتحفظش: " + error.message : "اتحفظ ✓ — هيظهر في الموقع على طول", !!error);
    if (!error) viewOffers();
  };
}

/* ================= العملاء ================= */
async function viewCustomers() {
  const main = $("#main");
  main.innerHTML = `<div class="page-title"><h1>العملاء</h1></div><div class="muted">جاري التحميل…</div>`;
  const { data, error } = await DB.rpc("admin_customers", { p_brand: CONFIG.BRAND });
  const list = data || [];
  let q = "";
  const draw = () => {
    const rows = list.filter(c => !q || [c.email, c.name, c.phone].some(v => (v || "").toLowerCase().includes(q)));
    main.innerHTML = `<div class="page-title"><h1>العملاء <span class="muted" style="font-size:1rem">(${list.length})</span></h1>
      <input id="cq" placeholder="بحث بالإيميل أو الاسم أو الموبايل" value="${esc(q)}" style="max-width:280px"></div>
      <p class="muted" style="font-size:.88rem;margin-bottom:.8rem">دول العملاء اللي عملوا حساب بإيميلهم من صفحة "حسابي" في الموقع.</p>
      <div class="table-wrap"><table><thead><tr><th>العميل</th><th>الموبايل</th><th>الطلبات</th><th>اشترى بـ</th><th>رصيد النقاط</th><th>من</th></tr></thead>
      <tbody>${rows.map(c => `<tr data-u="${esc(c.user_id)}"><td><b>${esc(c.name || "—")}</b><div class="muted" style="font-size:.8rem" dir="ltr">${esc(c.email || "")}</div></td>
        <td dir="ltr" style="text-align:right">${esc(c.phone || "—")}</td><td>${c.orders}</td><td>${money(c.spent)}</td><td><b>${(+c.balance).toLocaleString("en-US")}</b></td><td class="muted">${fmtDate(c.created_at)}</td></tr>`).join("")
        || `<tr><td colspan="6" class="empty-row">${error ? "حصلت مشكلة: " + esc(error.message) : "لسه مفيش عملاء مسجلين"}</td></tr>`}</tbody></table></div>`;
    const inp = $("#cq"); inp.oninput = () => { q = inp.value.trim().toLowerCase(); const p = inp.selectionStart; draw(); const n = $("#cq"); n.focus(); n.setSelectionRange(p, p); };
  };
  draw();
  main.onclick = e => { const r = e.target.closest("tr[data-u]"); if (r) openCustomer(list.find(c => c.user_id === r.dataset.u), viewCustomers); };
}
async function openCustomer(c, after) {
  const { data: hist } = await DB.rpc("admin_customer_history", { p_brand: CONFIG.BRAND, p_user: c.user_id });
  const KIND = { earn: "نقط أوردر", redeem: "استخدام نقط", refund: "رجوع نقط (إلغاء)", reverse: "خصم نقط (مرتجع)", adjust: "تعديل يدوي" };
  const w = document.createElement("div"); w.className = "overlay";
  w.innerHTML = `<div class="drawer"><div class="dr-head"><div><h2>${esc(c.name || c.email)}</h2><div class="muted" dir="ltr" style="font-size:.85rem;text-align:right">${esc(c.email || "")}</div></div><button class="x" data-close>×</button></div>
    <div class="kv"><span>الموبايل</span><span dir="ltr" style="text-align:right">${esc(c.phone || "—")}</span><span>الطلبات</span><span>${c.orders}</span><span>اشترى بـ</span><span>${money(c.spent)}</span>
      <span>رصيد النقاط</span><b>${(+c.balance).toLocaleString("en-US")}</b></div>
    ${can("settings") ? `<div class="sec"><h4>إضافة أو خصم نقط</h4><div class="row" style="align-items:flex-end">
      <div class="field"><label>عدد النقط (بالسالب للخصم)</label><input type="number" id="adjN" placeholder="مثلاً 200 أو -100"></div>
      <div class="field"><label>السبب</label><input id="adjNote" placeholder="مثلاً: هدية عيد ميلاد"></div></div>
      <button class="btn btn-main btn-sm" id="adjGo" style="margin-top:.5rem">حفظ</button></div>` : ""}
    <div class="sec"><h4>حركة النقاط</h4>${(hist || []).map(h => `<div class="tot"><span>${KIND[h.kind] || h.kind}<div class="muted" style="font-size:.8rem">${esc(h.note || "")} · ${fmtDate(h.created_at)}</div></span><b style="color:${h.delta < 0 ? "#C0392B" : "#0F8F5F"}" dir="ltr">${h.delta > 0 ? "+" : ""}${h.delta}</b></div>`).join("") || `<p class="muted">مفيش حركة لسه</p>`}</div></div>`;
  w.onclick = async e => {
    if (e.target === w || e.target.closest("[data-close]")) return w.remove();
    if (e.target.id === "adjGo") {
      const n = parseInt($("#adjN", w).value); if (!n) return toast("اكتب عدد النقط", true);
      const { error } = await DB.rpc("admin_adjust_points", { p_brand: CONFIG.BRAND, p_user: c.user_id, p_delta: n, p_note: $("#adjNote", w).value });
      if (error) return toast("ما اتحفظش: " + error.message, true);
      toast("النقط اتحدّثت ✓"); w.remove(); after && after();
    }
  };
  document.body.appendChild(w);
}

/* ================= دليل المقاسات (لكل قسم) ================= */
function editSizeChart(c) {
  const base = c.size_chart && c.size_chart.rows && c.size_chart.rows.length ? c.size_chart : (CONFIG.SIZE_CHART || { cols: [], rows: [] });
  const ch = JSON.parse(JSON.stringify(base));
  ch.cols = ch.cols || []; ch.rows = ch.rows || [];
  const w = document.createElement("div"); w.className = "modal-wrap";
  const draw = () => {
    w.innerHTML = `<div class="modal" style="width:min(980px,100%)"><div class="dr-head"><h2>دليل المقاسات — ${esc(c.name)}</h2><button class="x" data-close>×</button></div>
      <p class="muted" style="font-size:.88rem;margin-bottom:.8rem">الجدول بيظهر للعميل في صفحة أي منتج في القسم ده. خانات <b>الطول</b> و<b>الوزن</b> هي اللي بيتحسب منها "المقاس المناسب" (اكتب أقل وأكبر رقم لكل مقاس). ${c.size_chart ? "" : "<b>دي أرقام مبدئية — عدّلها على مقاساتك.</b>"}</p>
      <div class="field" style="margin-bottom:.8rem"><label>ملحوظة فوق الجدول</label><div class="row"><input data-note="ar" value="${esc((ch.note || {}).ar || "")}" placeholder="مثلاً: مقاسات الجسم بالسنتيمتر"><input data-note="en" dir="ltr" value="${esc((ch.note || {}).en || "")}" placeholder="English"></div></div>
      <div class="table-wrap"><table class="sc-table"><thead><tr><th>المقاس</th>
        ${ch.cols.map((col, j) => `<th><input data-col="${j}:ar" value="${esc(col.ar || "")}" placeholder="مثلاً الصدر" style="min-width:90px"><input data-col="${j}:en" dir="ltr" value="${esc(col.en || "")}" placeholder="Chest" style="min-width:90px;margin-top:.25rem"><button type="button" class="btn btn-danger btn-sm" data-rmcol="${j}" style="margin-top:.25rem">حذف العمود</button></th>`).join("")}
        <th>الطول سم (من–لحد)</th><th>الوزن كجم (من–لحد)</th><th></th></tr></thead>
      <tbody>${ch.rows.map((r, i) => `<tr style="cursor:default"><td><input data-r="${i}:size" value="${esc(r.size || "")}" style="width:70px" dir="ltr"></td>
        ${ch.cols.map((_, j) => `<td><input data-r="${i}:v${j}" value="${esc((r.vals || [])[j] ?? "")}" style="width:90px" dir="ltr"></td>`).join("")}
        <td style="white-space:nowrap"><input data-r="${i}:h0" type="number" value="${esc((r.h || [])[0] ?? "")}" style="width:64px"> – <input data-r="${i}:h1" type="number" value="${esc((r.h || [])[1] ?? "")}" style="width:64px"></td>
        <td style="white-space:nowrap"><input data-r="${i}:w0" type="number" value="${esc((r.w || [])[0] ?? "")}" style="width:64px"> – <input data-r="${i}:w1" type="number" value="${esc((r.w || [])[1] ?? "")}" style="width:64px"></td>
        <td><button type="button" class="btn btn-danger btn-sm" data-rmrow="${i}">×</button></td></tr>`).join("")}</tbody></table></div>
      <div class="actions"><button type="button" class="btn btn-light btn-sm" id="scRow">+ مقاس</button><button type="button" class="btn btn-light btn-sm" id="scCol">+ عمود قياس</button></div>
      <div class="actions" style="justify-content:space-between"><button type="button" class="btn btn-light" id="scReset">${c.size_chart ? "مسح دليل القسم (يرجع للافتراضي)" : ""}</button>
        <div style="display:flex;gap:.5rem"><button type="button" class="btn btn-light" data-close>إلغاء</button><button type="button" class="btn btn-main" id="scSave">حفظ</button></div></div></div>`;
    if (!c.size_chart) $("#scReset", w).style.visibility = "hidden";
  };
  const read = () => {
    ch.note = { ar: $('[data-note="ar"]', w).value.trim(), en: $('[data-note="en"]', w).value.trim() };
    $$("[data-col]", w).forEach(el => { const [j, k] = el.dataset.col.split(":"); ch.cols[+j][k] = el.value.trim(); });
    $$("[data-r]", w).forEach(el => {
      const [i, k] = el.dataset.r.split(":"); const r = ch.rows[+i]; const v = el.value.trim();
      if (k === "size") r.size = v;
      else if (k[0] === "v") { r.vals = r.vals || []; r.vals[+k.slice(1)] = v; }
      else { const key = k[0]; r[key] = r[key] || ["", ""]; r[key][+k[1]] = v === "" ? "" : +v; }
    });
  };
  w.addEventListener("click", async e => {
    if (e.target === w || e.target.closest("[data-close]")) return w.remove();
    if (e.target.id === "scRow") { read(); ch.rows.push({ size: "", vals: [], h: ["", ""], w: ["", ""] }); return draw(); }
    if (e.target.id === "scCol") { read(); ch.cols.push({ ar: "", en: "" }); return draw(); }
    const rr = e.target.closest("[data-rmrow]"); if (rr) { read(); ch.rows.splice(+rr.dataset.rmrow, 1); return draw(); }
    const rc = e.target.closest("[data-rmcol]"); if (rc) { read(); const j = +rc.dataset.rmcol; ch.cols.splice(j, 1); ch.rows.forEach(r => (r.vals || []).splice(j, 1)); return draw(); }
    if (e.target.id === "scReset") {
      if (!(await confirmBox("مسح دليل المقاسات الخاص بالقسم ده؟ هيظهر الدليل الافتراضي.", "مسح", true))) return;
      const { error } = await DB.from("categories").update({ size_chart: null }).eq("brand", CONFIG.BRAND).eq("key", c.key);
      if (error) return toast("ما اتمسحش: " + error.message, true);
      w.remove(); toast("اتمسح ✓"); return viewCategories();
    }
    if (e.target.id === "scSave") {
      read();
      ch.rows = ch.rows.filter(r => r.size);
      if (!ch.rows.length) return toast("ضيف مقاس واحد على الأقل", true);
      const { error } = await DB.from("categories").update({ size_chart: ch }).eq("brand", CONFIG.BRAND).eq("key", c.key);
      if (error) return toast("ما اتحفظش: " + error.message, true);
      w.remove(); toast("دليل المقاسات اتحفظ ✓"); viewCategories();
    }
  });
  draw(); document.body.appendChild(w);
}
function getPath(o, p) { return p.split(".").reduce((a, k) => (a == null ? a : a[k]), o); }
function setPath(o, p, v) {
  const ks = p.split("."); let a = o;
  ks.slice(0, -1).forEach((k, i) => { if (a[k] == null || typeof a[k] !== "object") a[k] = /^\d+$/.test(ks[i + 1]) ? [] : {}; a = a[k]; });
  a[ks[ks.length - 1]] = v;
}
function deepMerge(base, over) {
  if (Array.isArray(over)) return over;
  if (over && typeof over === "object") { const out = base && typeof base === "object" && !Array.isArray(base) ? base : {}; for (const k in over) out[k] = deepMerge(out[k], over[k]); return out; }
  return over === undefined ? base : over;
}

/* ================= Boot ================= */
document.addEventListener("keydown", e => { if (e.key === "Escape") { const l = [...document.querySelectorAll(".overlay, .modal-wrap")].pop(); if (l) l.remove(); } });
$("#menuBtn").onclick = () => $(".side").classList.toggle("open");
$("#logoutBtn").onclick = logout;
boot();

/* ================= الاستيراد من Excel ================= */
const XLSX_SRC = "../js/vendor/xlsx.full.min.js";
function loadXLSX() {
  if (window.XLSX) return Promise.resolve(window.XLSX);
  return new Promise((ok, no) => { const s = document.createElement("script"); s.src = XLSX_SRC;
    s.onload = () => ok(window.XLSX); s.onerror = () => no(new Error("مكتبة Excel ما اتحملتش — اتأكد من النت")); document.head.appendChild(s); });
}
const arNorm = s => String(s ?? "").replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي")
  .replace(/\(.*?\)|\*/g, "").replace(/[ً-ْ]/g, "").replace(/[\s_\-]+/g, " ").trim().toLowerCase();
const splitList = s => String(s ?? "").split(/[,،;\n]+/).map(x => x.trim()).filter(Boolean);
const yesNo = (v, def = true) => { const s = arNorm(v); if (!s) return def; return !["لا", "no", "false", "0", "مخفي", "مقفول", "x"].includes(s); };
function sheetRows(XLSX, wb, prefer) {
  const name = wb.SheetNames.find(n => prefer.some(p => arNorm(n).includes(arNorm(p)))) || wb.SheetNames[0];
  return XLSX.utils.sheet_to_json(wb.Sheets[name], { defval: "", raw: false });
}
function mapCols(row, spec) {   // spec: {field: [aliases]}
  const out = {};
  for (const [h, v] of Object.entries(row)) { const n = arNorm(h);
    for (const [f, al] of Object.entries(spec)) if (al.some(a => arNorm(a) === n)) { out[f] = String(v ?? "").trim(); break; } }
  return out;
}
const COLOR_ALIAS = { "بينك": "وردي", "pink": "وردي", "روز": "وردي", "black": "أسود", "white": "أبيض", "offwhite": "أوف وايت", "off white": "أوف وايت",
  "olive": "زيتي", "navy": "كحلي", "red": "أحمر", "beige": "بيج", "اسود": "أسود", "ابيض": "أبيض" };
function parseColor(tok) {   // "اسم" أو "اسم|#hex" أو "اسم #hex"
  let [n, h] = tok.includes("|") ? tok.split("|") : [tok.replace(/#[0-9a-f]{3,6}\b/i, "").trim(), (tok.match(/#[0-9a-f]{3,6}\b/i) || [])[0]];
  n = (n || "").trim();
  if (h) return { val: `${n || h}|${h}` };
  const key = COLOR_ALIAS[arNorm(n)] || n;
  const p = COLOR_PRESETS.find(([pn]) => arNorm(pn) === arNorm(key));
  return p ? { val: `${p[0]}|${p[1]}` } : { val: `${n}|#999999`, warn: `اللون "${n}" مش في القايمة — حطيته رمادي، تقدر تكتب الكود كدا: ${n}|#AABBCC` };
}
function parseStock(s) {
  const st = {};
  for (const tok of splitList(s)) { const m = tok.match(/^(.+?)\s*[:=]\s*([\d٠-٩]+)\s*$/);
    if (m) st[m[1].trim()] = parseInt(arNorm(m[2])) || 0; else st[tok] = 0; }
  return st;
}
const isUrl = s => /^https?:\/\//i.test(s);
const baseName = s => String(s).split(/[\\/]/).pop().toLowerCase();

/* مودال عام: ملف الشيت + الصور + معاينة + تنفيذ */
function importModal({ title, help, extra = "", template, parse, run }) {
  const w = document.createElement("div"); w.className = "modal-wrap";
  w.innerHTML = `<div class="modal" style="width:min(980px,100%)">
    <div class="dr-head"><h2>${title}</h2><button class="x" data-close>×</button></div>
    <div class="form-grid">
      <div class="card" style="background:#FAFBFC"><b>1. نزّل القالب واملاه</b>
        <p class="muted" style="font-size:.88rem;margin:.3rem 0 .6rem">${help}</p>
        <button type="button" class="btn btn-light btn-sm" id="imTpl">⬇ تنزيل القالب (Excel)</button></div>
      <div class="card" style="background:#FAFBFC"><b>2. ارفع الشيت</b>
        <div style="margin-top:.5rem"><input type="file" id="imFile" accept=".xlsx,.xls,.csv"></div>${extra}</div>
      <div class="card" style="background:#FAFBFC"><b>3. الصور <span class="muted" style="font-weight:500">(لو كاتب أسامي ملفات في الشيت)</span></b>
        <p class="muted" style="font-size:.85rem;margin:.3rem 0 .5rem">اختار الصور من جهازك — تقدر تختار من أكتر من فولدر، كل مرة بتتضاف على اللي قبلها. الروابط (https) مش محتاجة رفع.</p>
        <input type="file" id="imImgs" accept="image/*" multiple> <span class="muted" id="imImgN" style="font-size:.85rem"></span></div>
      <div id="imPrev"></div>
      <div class="actions" style="justify-content:flex-end;border-top:1px solid #F0F1F4;padding-top:1rem">
        <button type="button" class="btn btn-light" data-close>إلغاء</button><button type="button" class="btn btn-main" id="imGo" disabled>استيراد</button></div>
    </div></div>`;
  document.body.appendChild(w);
  const files = new Map(); let items = null;
  const refresh = () => {
    $("#imImgN", w).textContent = files.size ? `${new Set(files.values()).size} صورة متختارة` : "";
    if (!items) return;
    const need = new Set(items.flatMap(it => it.files || []));
    const missing = [...need].filter(n => !files.has(n) && !files.has(n.replace(/\.[^.]+$/, "")));
    items.forEach(it => { it.miss = (it.files || []).filter(n => missing.includes(n)); });
    const bad = items.filter(it => it.errs.length || it.miss.length).length;
    $("#imPrev", w).innerHTML = `<div class="card"><b>المعاينة</b> <span class="muted">— ${items.length} صف${bad ? ` · <span style="color:#B91C1C">${bad} فيهم مشكلة ومش هيتستوردوا</span>` : " · كله تمام ✓"}${missing.length ? ` · ناقص ${missing.length} صورة` : ""}</span>
      <div class="table-wrap" style="margin-top:.6rem;max-height:340px;overflow:auto"><table><thead><tr><th>#</th><th>الحالة</th><th>التفاصيل</th><th>ملاحظات</th></tr></thead><tbody>
      ${items.map((it, i) => { const errs = [...it.errs, ...it.miss.map(n => `الصورة "${n}" مش متختارة`)];
        return `<tr><td>${it.row || i + 2}</td><td><span class="badge ${errs.length ? "b-returned" : ""}">${errs.length ? "مش هيتستورد" : esc(it.status)}</span></td><td>${it.label}</td>
        <td style="font-size:.8rem">${errs.map(e => `<div style="color:#B91C1C">${esc(e)}</div>`).join("")}${(it.warns || []).map(e => `<div style="color:#B45309">${esc(e)}</div>`).join("")}</td></tr>`; }).join("")}
      </tbody></table></div></div>`;
    $("#imGo", w).disabled = !items.some(it => !it.errs.length && !it.miss.length);
    $("#imGo", w).textContent = `استيراد ${items.filter(it => !it.errs.length && !it.miss.length).length}`;
  };
  w.addEventListener("click", async e => {
    const t = e.target;
    if (t === w || t.closest("[data-close]")) return w.remove();
    if (t.id === "imTpl") { try { const X = await loadXLSX(); template(X); } catch (err) { toast(err.message, true); } }
    if (t.id === "imGo") {
      t.disabled = true; const ok = items.filter(it => !it.errs.length && !it.miss.length);
      try {
        const urls = new Map(); const need = [...new Set(ok.flatMap(it => it.files || []))];
        for (let i = 0; i < need.length; i++) {
          t.textContent = `برفع الصور ${i + 1}/${need.length}…`;
          const n = need[i]; let f = files.get(n) || files.get(n.replace(/\.[^.]+$/, ""));
          if (w._prep) f = await w._prep(f);
          urls.set(n, await w._upload(f));
        }
        t.textContent = "بحفظ…";
        const msg = await run(ok, n => isUrl(n) ? n : urls.get(baseName(n)), w);
        w.remove(); toast(msg);
      } catch (err) { t.disabled = false; t.textContent = "حاول تاني"; toast("حصلت مشكلة: " + err.message, true); }
    }
  });
  w.addEventListener("change", async e => {
    const t = e.target;
    if (t.id === "imImgs") { [...t.files].forEach(f => { files.set(baseName(f.name), f); files.set(baseName(f.name).replace(/\.[^.]+$/, ""), f); }); t.value = "";
      files.size; refresh(); $("#imImgN", w).textContent = `${new Set(files.values()).size} صورة متختارة`; }
    if (t.id === "imFile" || t.dataset.reparse !== undefined) {
      const f = $("#imFile", w).files[0]; if (!f) return;
      try { const X = await loadXLSX(); const wb = X.read(await f.arrayBuffer(), { type: "array" });
        items = await parse(X, wb, w);
        if (!items.length) { $("#imPrev", w).innerHTML = `<p style="color:#B91C1C">الشيت فاضي أو أسامي الأعمدة مش زي القالب.</p>`; return; }
        refresh(); $("#imImgN", w).textContent = files.size ? `${new Set(files.values()).size} صورة متختارة` : "";
      } catch (err) { toast("ما عرفتش أقرا الملف: " + err.message, true); }
    }
  });
  w._upload = async (f, prefix = "") => {
    const ext = (f.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
    const path = `${CONFIG.BRAND}/${prefix}${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await DB.storage.from("products").upload(path, f, { cacheControl: "31536000", contentType: f.type || "image/" + ext });
    if (error) throw new Error(`الصورة ${f.name}: ${error.message}`);
    return DB.storage.from("products").getPublicUrl(path).data.publicUrl;
  };
  return w;
}
function saveTemplate(X, name, sheets) {   // sheets: [[sheetName, aoa, colWidths]]
  const wb = X.utils.book_new();
  for (const [n, aoa, cw] of sheets) { const ws = X.utils.aoa_to_sheet(aoa); if (cw) ws["!cols"] = cw.map(wch => ({ wch })); X.utils.book_append_sheet(wb, ws, n); }
  wb.Workbook = { Views: [{ RTL: true }] };
  X.writeFile(wb, name);
}

const PROD_SPEC = {
  name: ["الاسم", "اسم المنتج", "name"], name_en: ["الاسم بالانجليزي", "name_en", "name en", "english name"], category: ["القسم", "category"],
  price: ["السعر", "price"], old_price: ["السعر قبل الخصم", "old_price", "old price"], tag: ["الشاره", "tag"], sort: ["الترتيب", "sort"],
  description: ["الوصف", "description"], description_en: ["الوصف بالانجليزي", "description_en"], stock: ["المقاسات والكميات", "المقاسات", "stock", "sizes"],
  colors: ["الالوان", "colors"], images: ["الصور", "images"], active: ["ظاهر", "ظاهر في المتجر", "active"],
};
function importProducts() {
  importModal({
    title: "استيراد منتجات من Excel",
    help: "كل صف = منتج. لو اسم المنتج موجود قبل كدا، بيتعدّل بدل ما يتكرر (والخانات الفاضية بتفضل زي ما هي). المقاسات بتتكتب كدا: <b dir=ltr>S:10, M:12, L:8</b> — الألوان: <b>أسود, أوف وايت, زيتي</b> — الصور: أسامي الملفات أو روابط، مفصولة بفاصلة (أول صورة هي الأساسية).",
    template: X => saveTemplate(X, `products-template-${CONFIG.BRAND}.xlsx`, [
      ["المنتجات", [["الاسم *", "الاسم بالإنجليزي", "القسم", "السعر *", "السعر قبل الخصم", "الشارة", "الترتيب", "الوصف", "الوصف بالإنجليزي", "المقاسات والكميات *", "الألوان", "الصور", "ظاهر"],
        ["تيشيرت أوفر سايز", "Oversized tee", Object.values(PROD_CATS)[0] || "", 650, 800, "جديد", 1, "قطن 100%", "100% cotton", "S:10, M:15, L:12, XL:8", "أسود, أوف وايت", "tee_black_front.png, tee_black_back.png", "نعم"]],
        [22, 18, 14, 10, 14, 8, 8, 24, 20, 26, 24, 40, 8]],
      ["شرح", [["الخانة", "إزاي تكتبها"], ["الاسم *", "لازم. لو موجود قبل كدا المنتج بيتعدّل"], ["القسم", "اسم القسم زي ما هو في الموقع: " + Object.values(PROD_CATS).join(" / ")],
        ["السعر *", "رقم بس"], ["الشارة", "جديد / خصم / فاضي"], ["الترتيب", "الرقم الأصغر يظهر الأول"], ["المقاسات والكميات *", "S:10, M:15 — أو: مقاس واحد:20"],
        ["الألوان", "أسماء من القايمة مفصولة بفاصلة، أو لون جديد كدا: زيتي فاتح|#8A9A5B"], ["الصور", "أسامي ملفات الصور (هتختارها وانت بتستورد) أو روابط https، مفصولة بفاصلة"],
        ["ظاهر", "نعم / لا (لو فاضي = نعم)"], [], ["الألوان المتاحة", COLOR_PRESETS.map(c => c[0]).join("، ")]], [22, 90]],
    ]),
    parse: async (X, wb) => {
      const { data: ex } = await DB.from("products").select("id,name,stock").eq("brand", CONFIG.BRAND);
      const rows = sheetRows(X, wb, ["المنتجات", "products"]);
      return rows.map((r, i) => {
        const c = mapCols(r, PROD_SPEC); const errs = [], warns = [];
        if (!Object.values(c).some(Boolean)) return null;
        const old = (ex || []).find(p => p.name.trim() === (c.name || "").trim());
        if (!c.name) errs.push("الاسم فاضي");
        const price = c.price ? +arNorm(c.price).replace(/[^\d.]/g, "") : NaN;
        if (!old && !(price >= 0)) errs.push("السعر فاضي أو مش رقم");
        let cat = null;
        if (c.category) { const n = arNorm(c.category); cat = Object.keys(PROD_CATS).find(k => arNorm(k) === n || arNorm(PROD_CATS[k]).replace(" (مخفي)", "") === n.replace(" مخفي", "") || arNorm(PROD_CATS[k]) === n);
          if (!cat) { errs.push(`القسم "${c.category}" مش موجود`); } }
        else if (!old) { cat = Object.keys(PROD_CATS)[0]; warns.push(`القسم فاضي — هيتحط في "${PROD_CATS[cat]}"`); }
        const stock = c.stock ? parseStock(c.stock) : null;
        if (!old && (!stock || !Object.keys(stock).length)) errs.push("المقاسات فاضية");
        const colors = c.colors ? splitList(c.colors).map(parseColor) : null;
        (colors || []).forEach(x => x.warn && warns.push(x.warn));
        const imgs = c.images ? splitList(c.images) : null;
        const it = { row: i + 2, c, old, cat, price, stock, colors: colors && colors.map(x => x.val), imgs, errs, warns,
          files: (imgs || []).filter(s => !isUrl(s)).map(baseName), status: old ? "تحديث" : "جديد" };
        it.label = `<b>${esc(c.name || "—")}</b> <span class="muted">${c.price ? money(price) : ""}${stock ? ` · <span dir="ltr">${Object.entries(stock).map(([s, q]) => `${esc(s)}:${q}`).join(" ")}</span>` : ""}${colors ? " · " + colors.length + " لون" : ""}${imgs ? " · " + imgs.length + " صورة" : ""}</span>`;
        return it;
      }).filter(Boolean);
    },
    run: async (ok, urlOf) => {
      let n = 0, u = 0;
      for (const it of ok) {
        const c = it.c, row = {};
        if (!it.old) Object.assign(row, { brand: CONFIG.BRAND, active: true, sort: 0, colors: [], images: [], description: "", tag: null });
        row.name = c.name.trim();
        if (c.name_en) row.name_en = c.name_en; if (it.cat) row.category = it.cat; if (c.price) row.price = it.price;
        if (c.old_price) row.old_price = +arNorm(c.old_price).replace(/[^\d.]/g, "") || null;
        if (c.tag) row.tag = ["جديد", "خصم"].find(t => arNorm(t) === arNorm(c.tag)) || null;
        if (c.sort) row.sort = parseInt(arNorm(c.sort)) || 0;
        if (c.description) row.description = c.description; if (c.description_en) row.description_en = c.description_en;
        if (it.stock) row.stock = it.stock; if (it.colors) row.colors = it.colors;
        if (it.imgs) row.images = it.imgs.map(urlOf).filter(Boolean);
        if (c.active) row.active = yesNo(c.active);
        const { error } = it.old ? await DB.from("products").update(row).eq("id", it.old.id) : await DB.from("products").insert(row);
        if (error) throw new Error(`"${c.name}": ${error.message}`);
        it.old ? u++ : n++;
      }
      if (location.hash.startsWith("#products")) route();
      return `اتستورد ✓ — ${n} منتج جديد${u ? ` و ${u} اتعدّل` : ""}`;
    },
  });
}

const RAIL_SPEC = { product: ["المنتج", "اسم المنتج", "product"], color: ["اللون", "color"], front: ["صوره القدام", "القدام", "front"],
  back: ["صوره الضهر", "الضهر", "back"], show: ["ظاهره", "ظاهر", "show"] };
function importRail(onDone) {
  const w = importModal({
    title: "استيراد قطع الشمّاعة من Excel",
    help: "كل صف = قطعة على الشمّاعة بالترتيب من اليمين. المنتج لازم يكون موجود في المنتجات (اكتب اسمه زي ما هو)، واللون لازم يكون من ألوان المنتج. الصور: اسم الملف أو رابط.",
    extra: `<div style="margin-top:.7rem;display:grid;gap:.4rem">
      <label style="display:flex;gap:.5rem;align-items:center"><input type="radio" name="imMode" value="add" checked> ضيفهم بعد القطع الموجودة</label>
      <label style="display:flex;gap:.5rem;align-items:center"><input type="radio" name="imMode" value="replace"> امسح القطع الموجودة وحط دول مكانها</label>
      <label style="display:flex;gap:.5rem;align-items:center"><input type="checkbox" id="imCut" checked> شيل خلفية الصور أوتوماتيك (الصور الشفافة PNG بتفضل زي ما هي)</label></div>`,
    template: X => saveTemplate(X, `rail-template-${CONFIG.BRAND}.xlsx`, [
      ["الشماعة", [["المنتج *", "اللون", "صورة القدام *", "صورة الضهر", "ظاهرة"], ["تيشيرت أوفر سايز", "أسود", "tee_black_front.png", "tee_black_back.png", "نعم"]], [28, 14, 30, 30, 8]],
      ["شرح", [["الخانة", "إزاي تكتبها"], ["المنتج *", "اسم المنتج زي ما هو في صفحة المنتجات"], ["اللون", "واحد من ألوان المنتج (لو المنتج ليه لون واحد ممكن تسيبه فاضي)"],
        ["صورة القدام *", "اسم ملف الصورة أو رابط https"], ["صورة الضهر", "اختياري"], ["ظاهرة", "نعم / لا"]], [18, 70]],
    ]),
    parse: async (X, wb) => {
      const { data: P } = await DB.from("products").select("id,name,colors,active").eq("brand", CONFIG.BRAND);
      return sheetRows(X, wb, ["الشماعه", "rail"]).map((r, i) => {
        const c = mapCols(r, RAIL_SPEC); const errs = [], warns = [];
        if (!Object.values(c).some(Boolean)) return null;
        const p = (P || []).find(x => x.name.trim() === (c.product || "").trim() || String(x.id) === c.product);
        if (!c.product) errs.push("اسم المنتج فاضي"); else if (!p) errs.push(`المنتج "${c.product}" مش موجود — استورد المنتجات الأول`);
        let color = "";
        if (p) { const cols = p.colors || [];
          if (c.color) { const want = parseColor(c.color).val, wn = arNorm(colorName(want)), wh = colorHex(want).toLowerCase();
            color = cols.find(x => arNorm(colorName(x) || x) === wn || (!c.color.match(/^[^|#]+$/) && colorHex(x).toLowerCase() === wh)) || "";
            if (!color) errs.push(`اللون "${c.color}" مش من ألوان المنتج (${cols.map(colorName).join("، ") || "ملوش ألوان"})`); }
          else if (cols.length === 1) color = cols[0]; else if (cols.length) warns.push("اللون فاضي");
          if (p.active === false) warns.push("المنتج مقفول في المتجر، القطعة مش هتظهر"); }
        if (!c.front) errs.push("صورة القدام فاضية");
        const files = [c.front, c.back].filter(s => s && !isUrl(s)).map(baseName);
        return { row: i + 2, c, p, color, errs, warns, files, status: "قطعة جديدة",
          label: `<b>${esc(c.product || "—")}</b> <span class="muted">${color ? esc(colorName(color)) : ""} · ${esc(c.front || "")}${c.back ? " + " + esc(c.back) : ""}</span>` };
      }).filter(Boolean);
    },
    run: async (ok, urlOf, w) => {
      const mode = $("[name=imMode]:checked", w).value;
      const img = n => !n ? "" : urlOf(n);
      const items = [];
      for (const it of ok) items.push({ product: String(it.p.id), color: it.color, front: img(it.c.front), back: img(it.c.back), show: yesNo(it.c.show) });
      const { data: fresh } = await DB.from("site_content").select("data").eq("brand", CONFIG.BRAND).maybeSingle();
      const data = (fresh && fresh.data) || {}; data.rail = data.rail || {};
      data.rail.items = mode === "replace" ? items : [...(data.rail.items || []), ...items];
      if (data.rail.enabled === undefined) data.rail.enabled = true;
      const { error } = fresh ? await DB.from("site_content").update({ data, updated_at: new Date().toISOString() }).eq("brand", CONFIG.BRAND)
                              : await DB.from("site_content").insert({ brand: CONFIG.BRAND, data });
      if (error) throw new Error(error.message);
      if (onDone) onDone();
      return `اتستورد ✓ — ${items.length} قطعة ${mode === "replace" ? "(بدل القديمة)" : "اتضافت للشمّاعة"}`;
    },
  });
  w._prep = async f => { if (!$("#imCut", w).checked) return f; const out = await railCutout(f);
    return out === f ? f : new File([out], f.name.replace(/\.[^.]+$/, "") + (out.type === "image/webp" ? ".webp" : ".png"), { type: out.type }); };
}
