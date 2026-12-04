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
  if (VIEW_PERM[startView] && !can(VIEW_PERM[startView])) history.replaceState(null, "", "#dashboard");
  if (can("orders")) listenNewOrders();
  route();
}
async function logout() { await DB.auth.signOut(); location.reload(); }

/* ================= التنقّل ================= */
const VIEWS = { dashboard: viewDashboard, orders: viewOrders, products: viewProducts, shipping: viewShipping, coupons: viewCoupons, categories: viewCategories, team: viewTeam, content: viewContent };
const VIEW_PERM = { content: "settings", orders: "orders", products: "products", shipping: "settings", coupons: "settings", categories: "categories", team: "owner" };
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
  if (VIEW_PERM[name] && !can(VIEW_PERM[name])) { toast("مالكش صلاحية على الصفحة دي", true); return go("dashboard"); }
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
      <span>العنوان</span><span>${esc(o.governorate)} — ${esc(o.city)}<br>${esc(o.address)}</span>
      ${o.notes ? `<span>ملاحظات</span><span>${esc(o.notes)}</span>` : ""}</div>
      <div class="actions"><a class="btn btn-light btn-sm" href="tel:${esc(o.phone)}">📞 اتصال</a>
      <a class="btn btn-light btn-sm" target="_blank" href="https://wa.me/${esc(waPhone)}?text=${encodeURIComponent(`أهلاً ${o.customer_name}، بخصوص طلبك رقم ${orderRef(o)} من ${CONFIG.BRAND_NAME}`)}">💬 واتساب</a></div></div>
    <div class="sec"><h4>المنتجات</h4>
      ${o.items.map(i => `<div class="it-line">${i.image ? `<img src="${esc(i.image)}">` : `<div class="ph"></div>`}
        <div><b>${esc(i.name)}</b><div class="muted" style="font-size:.85rem">مقاس ${esc(i.size)} ${i.color ? `· <span style="display:inline-block;width:11px;height:11px;border-radius:50%;background:${esc(colorHex(i.color))};vertical-align:middle;border:1px solid #ccc"></span> ${esc(colorName(i.color))}` : ""} · ${i.qty} × ${money(i.price)}</div></div>
        <b>${money(i.qty * i.price)}</b></div>`).join("")}
      <div class="tot"><span class="muted">المجموع</span><span>${money(o.subtotal)}</span></div>
      ${+o.discount ? `<div class="tot"><span class="muted">خصم ${esc(o.coupon || "")}</span><span>- ${money(o.discount)}</span></div>` : ""}
      <div class="tot"><span class="muted">الشحن</span><span>${+o.shipping ? money(o.shipping) : "مجاني"}</span></div>
      <div class="tot big"><span>الإجمالي</span><span>${money(o.total)}</span></div>
      ${o.payment_method === "cod" ? `<div class="muted" style="font-size:.85rem">شركة الشحن هتحصّل ${money(o.total)} من العميل</div>` : ""}</div>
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
  main.innerHTML = `<div class="page-title"><h1>المنتجات</h1><button class="btn btn-main" id="addProd">+ منتج جديد</button></div>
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
      low_stock_alert: parseInt(f.low.value) || 0,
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
      <td style="white-space:nowrap"><button class="btn btn-light btn-sm" data-edit>تعديل</button> <button class="btn btn-danger btn-sm" data-del>حذف</button></td></tr>`).join("")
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
      <div class="card"><h3>الشريط اللي فوق</h3>${toggle("announce.show", "ظاهر")}
        ${pair("announce", "النص", { hint: "سيبه فاضي عشان يظهر نص الشحن المجاني أوتوماتيك." })}</div>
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
      t.disabled = true;
      const { error } = await DB.from("site_content").update({ data: S, updated_at: new Date().toISOString() }).eq("brand", CONFIG.BRAND);
      t.disabled = false;
      return toast(error ? "ما اتحفظش: " + error.message : "المحتوى اتحفظ ✓ — هيظهر في الموقع على طول", !!error);
    }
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
