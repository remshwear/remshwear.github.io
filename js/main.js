/* ===== Remsh Wear — main script ===== */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const money = n => `${n.toLocaleString("en-US")} ${CURRENCY}`;

/* ---------- Icons ---------- */
const ICON = {
  bag:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 7h12l-1 13H7L6 7z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg>',
  heart:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/></svg>',
  search:'<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
  menu:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  truck:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 6h11v10H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg>',
  refresh:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 12a8 8 0 0 1 14-5l2 2M20 12a8 8 0 0 1-14 5l-2-2"/><path d="M20 4v5h-5M4 20v-5h5"/></svg>',
  shield:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/></svg>',
  cash:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/></svg>',
  phone:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
  mail:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>',
  pin:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>',
  ig:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
  fb:'<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M14 8h3V4h-3a4 4 0 0 0-4 4v2H8v4h2v8h4v-8h3l1-4h-4V8z"/></svg>',
  tt:'<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M16 3c.3 2.2 1.8 3.8 4 4v3.2c-1.5 0-2.9-.5-4-1.2V15a6 6 0 1 1-6-6v3.3a2.7 2.7 0 1 0 2.7 2.7V3z"/></svg>',
  wa:'<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.1-1.3A10 10 0 1 0 12 2zm5.3 14c-.2.6-1.3 1.2-1.8 1.2s-1 .3-3.5-.8-4-3.6-4.2-3.8-.9-1.3-.9-2.4.6-1.7.9-1.9.5-.3.6-.3h.5c.1 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6s.7 1.2 1.6 1.9c1.1.9 2 1.2 2.2 1.3s.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l2 .9c.2.1.4.2.4.3s0 .7-.2 1.3z"/></svg>'
};

/* ---------- Placeholder art (بيتبدّل بالصورة الحقيقية لو موجودة) ---------- */
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const c = v => Math.max(0, Math.min(255, v + amt));
  return "#" + [c(n >> 16), c((n >> 8) & 255), c(n & 255)].map(v => v.toString(16).padStart(2, "0")).join("");
}
function isLight(hex) {
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 150;
}
const SHAPES = {
  dress:'<path d="M88 70 Q100 82 112 70 L120 74 L114 110 Q140 170 150 238 L50 238 Q60 170 86 110 L80 74 Z"/><rect x="84" y="108" width="32" height="6" rx="3" opacity=".35" fill="#000"/>',
  abaya:'<path d="M86 66 Q100 80 114 66 L150 92 L144 112 L130 104 L138 240 L62 240 L70 104 L56 112 L50 92 Z"/><path d="M100 76 L100 240" stroke="#000" stroke-opacity=".2" stroke-width="2"/>',
  blouse:'<path d="M84 74 Q100 90 116 74 L152 96 L140 128 L126 120 L128 190 L72 190 L74 120 L60 128 L48 96 Z"/><path d="M92 82 L100 100 L108 82" fill="none" stroke="#000" stroke-opacity=".25" stroke-width="3"/>',
  set:'<path d="M84 62 Q100 76 116 62 L146 80 L138 104 L124 98 L126 140 L74 140 L76 98 L62 104 L54 80 Z"/><path d="M72 148 L128 148 L142 240 L58 240 Z" opacity=".85"/><path d="M80 152 L72 238 M92 152 L88 238 M108 152 L112 238 M120 152 L128 238" stroke="#000" stroke-opacity=".15" stroke-width="2"/>',
  scarf:'<path d="M60 90 Q100 50 140 90 Q150 140 124 230 L108 232 Q118 150 100 110 Q82 150 92 232 L76 230 Q50 140 60 90 Z"/>'
};
function art(p, variant = 0) {
  if (p.image) return `<img class="thumb" src="${p.image}" alt="${p.name}" style="object-fit:cover">`;
  const bg = variant ? shade(p.bg, variant * 18) : p.bg;
  const light = isLight(bg);
  const fill = light ? "#0F5B4A" : "#F3EAD8";
  const ring = light ? "rgba(15,91,74,.12)" : "rgba(243,234,216,.12)";
  return `<svg class="thumb" viewBox="0 0 200 250" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${p.name}">
    <rect width="200" height="250" fill="${bg}"/>
    <circle cx="100" cy="135" r="${88 + variant * 6}" fill="${ring}"/>
    <path d="M100 30 a8 8 0 1 1 8 8 L100 46 L60 64 h80 L100 46" fill="none" stroke="${fill}" stroke-width="3" stroke-linecap="round" opacity=".7"/>
    <g fill="${fill}">${SHAPES[p.shape] || SHAPES.dress}</g>
  </svg>`;
}

/* ---------- Header & Footer ---------- */
function annHTML() {
  if (window.SITE && SITE.announce && SITE.announce.show === false) return "";
  const AL = window.SITE && Array.isArray(SITE.announces) && typeof pickL === "function"
    ? SITE.announces.filter(a => a && a.show !== false && pickL(a)) : [];
  if (AL.length) return `<div class="announce ann-rot">${AL.map((a, i) => `<span class="${i ? "" : "on"}">${fmtContent(pickL(a), "<b>$1</b>")}</span>`).join("")}</div>`;
  const A = window.SITE && SITE.announce;
  if (A && A.show === false) return "";
  const custom = A && typeof pickL === "function" ? pickL(A) : "";
  return custom ? `<div class="announce">${escH(custom)}</div>` : `<div class="announce">شحن مجاني للطلبات فوق <b>${FREE_SHIPPING_FROM.toLocaleString("en-US")} ${CURRENCY}</b> لكل محافظات مصر</div>`;
}
function renderChrome() {
  const page = document.body.dataset.page;
  const C = (window.SITE && SITE.contact) || {};
  const WA = waNum();
  const params = new URLSearchParams(location.search), curCat = params.get("cat");
  const menuCats = window.CATEGORY_META ? CATEGORY_META.filter(c => c.show_in_menu).map(c => c.key)
                                        : Object.keys(CATEGORIES).filter(k => k !== "all").slice(0, 2);
  const links = [["index.html","الرئيسية", page === "home"], ["shop.html","المتجر", page === "shop" && !curCat],
    ...menuCats.map(k => [`shop.html?cat=${k}`, CATEGORIES[k], page === "shop" && curCat === k]),
    ["contact.html","تواصلي معانا", page === "contact"]];
  const header = `
  ${annHTML()}
  <header class="header"><div class="container nav">
    <a href="index.html" class="logo"><img src="images/logo-cream.png" alt="Remsh Wear"></a>
    <ul class="nav-links" id="navLinks">${links.map(([h,t,on]) => `<li><a href="${h}" class="${on?"active":""}">${t}</a></li>`).join("")}</ul>
    <div class="nav-actions">
      <button class="icon-btn lang-btn" id="langBtn" aria-label="Language" title="${window.I18N && I18N.lang === "en" ? "العربية" : "English"}">${window.I18N && I18N.lang === "en" ? "ع" : "EN"}</button>
      <a href="shop.html" class="icon-btn" aria-label="بحث">${ICON.search}</a>
      ${typeof STORE !== "undefined" && STORE.loyalty && STORE.loyalty.enabled ? `<a href="account.html" class="icon-btn" aria-label="حسابي"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg></a>` : ""}
      <a href="cart.html" class="icon-btn" aria-label="السلة">${ICON.bag}<span class="cart-count" id="cartCount">0</span></a>
      <button class="icon-btn menu-toggle" id="menuToggle" aria-label="القائمة">${ICON.menu}</button>
    </div>
  </div></header>`;
  const footer = `
  <footer class="footer"><div class="container">
    <div class="footer-grid">
      <div><a href="index.html" class="logo"><img src="images/logo-cream.png" alt="Remsh Wear"></a>
        <p style="margin-top:1rem;max-width:300px">براند مصري لِبس الستات، تصميمات هادية وخامات مريحة لكل يوم ولكل مناسبة.</p>
        <div class="socials">${[["instagram","Instagram",ICON.ig],["facebook","Facebook",ICON.fb],["tiktok","TikTok",ICON.tt]].filter(([k]) => C[k]).map(([k,l,i]) => `<a href="${escH(C[k])}" target="_blank" rel="noopener" aria-label="${l}">${i}</a>`).join("")}${WA ? `<a href="https://wa.me/${WA}" target="_blank" rel="noopener" aria-label="WhatsApp">${ICON.wa}</a>` : ""}</div>
      </div>
      <div><h4>تسوّقي</h4><ul>${Object.entries(CATEGORIES).filter(([k])=>k!=="all").map(([k,v])=>`<li><a href="shop.html?cat=${k}">${v}</a></li>`).join("")}</ul></div>
      <div><h4>مساعدة</h4><ul><li><a href="contact.html">تواصلي معانا</a></li><li><a href="policies.html#sizes">دليل المقاسات</a></li><li><a href="policies.html#shipping">الشحن والتوصيل</a></li><li><a href="policies.html#returns">الاستبدال والاسترجاع</a></li></ul></div>
      <div><h4>تواصل</h4><ul><li>${escH(pickL(C.address)) || "الجيزة، مصر"}</li>${C.phone ? `<li dir="ltr" style="text-align:right">${escH(C.phone)}</li>` : ""}${C.email ? `<li>${escH(C.email)}</li>` : ""}</ul></div>
    </div>
    <div class="copy">© ${new Date().getFullYear()} Remsh Wear. كل الحقوق محفوظة.</div>
  </div></footer>
  <div class="toast" id="toast"><i>✓</i><span></span></div>`;
  document.body.insertAdjacentHTML("afterbegin", header);
  document.body.insertAdjacentHTML("beforeend", footer);
  $("#menuToggle").onclick = () => $("#navLinks").classList.toggle("open");
  $("#langBtn").onclick = () => window.I18N && I18N.toggle();
}

/* ---------- Cart (localStorage) ---------- */
const Cart = {
  get() { let l; try { l = JSON.parse(localStorage.getItem("remsh_cart")) || []; } catch { l = []; } return window.CATALOG_READY ? l.filter(i => PRODUCTS.some(p => p.id === i.id)) : l; },
  save(items) { try { localStorage.setItem("remsh_cart", JSON.stringify(items)); } catch {} updateCount(); },
  add(id, size, color, qty = 1) {
    const items = this.get();
    const ex = items.find(i => i.id === id && i.size === size && i.color === color);
    ex ? ex.qty += qty : items.push({ id, size, color, qty });
    this.save(items);
  },
  count() { return this.get().reduce((s, i) => s + i.qty, 0); }
};
function updateCount() { const el = $("#cartCount"); if (el) el.textContent = Cart.count(); }
function toast(msg) {
  const t = $("#toast"); $("span", t).textContent = msg; t.classList.add("show");
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 2200);
}
const favs = new Set((() => { try { return JSON.parse(localStorage.getItem("remsh_favs")) || []; } catch { return []; } })());
function toggleFav(id, btn) {
  favs.has(id) ? favs.delete(id) : favs.add(id);
  btn.classList.toggle("on", favs.has(id));
  try { localStorage.setItem("remsh_favs", JSON.stringify([...favs])); } catch {}
  toast(favs.has(id) ? "اتضاف للمفضلة" : "اتشال من المفضلة");
}

/* ---------- Product card ---------- */
function card(p) {
  return `<article class="card">
    <div class="card-media">
      <a href="product.html?id=${p.id}">${art(p)}</a>
      ${p.tag ? `<span class="tag ${p.tag==="جديد"?"new":""}">${p.tag==="خصم"&&p.old?`-${Math.round((1-p.price/p.old)*100)}%`:p.tag}</span>` : ""}
      <button class="fav ${favs.has(p.id)?"on":""}" data-fav="${p.id}" aria-label="مفضلة">${ICON.heart}</button>
      <div class="quick-add"><button class="btn btn-accent btn-block" data-add="${p.id}">أضيفي للسلة</button></div>
    </div>
    <div class="card-body">
      <div class="card-cat">${CATEGORIES[p.cat]}</div>
      <a href="product.html?id=${p.id}" class="card-title">${p.name}</a>
      <div class="price">${money(p.price)} ${p.old ? `<del>${money(p.old)}</del>` : ""}</div>
      <div class="swatches">${p.colors.map(c => `<i style="background:${colorHex(c)}" title="${colorName(c)}"></i>`).join("")}</div>
    </div>
  </article>`;
}
function bindCards(root) {
  root.addEventListener("click", e => {
    const add = e.target.closest("[data-add]"), fav = e.target.closest("[data-fav]");
    if (add) { const p = PRODUCTS.find(x => x.id == add.dataset.add); const sz = p.sizes.find(s => !p.stock || p.stock[s] === undefined || p.stock[s] > 0); if (!sz) return toast("المنتج ده نفذ"); Cart.add(p.id, sz, p.colors[0]); toast(`${p.name} اتضاف للسلة`); }
    if (fav) toggleFav(+fav.dataset.fav, fav);
  });
}

/* رقم الواتساب بصيغة wa.me (01xxxxxxxxx → 201xxxxxxxxx) */
function waNum() { const C = (window.SITE && SITE.contact) || {}; return String(C.whatsapp || WHATSAPP_NUMBER || "").replace(/\D/g, "").replace(/^0/, "20"); }

/* ---------- Pages ---------- */
function initHome() {
  const ph = i => PRODUCTS[i] || PRODUCTS[0] || { name: CONFIG.BRAND_NAME, image: "", shape: Object.values(CONFIG.SHAPE_BY_CATEGORY)[0], bg: CONFIG.PLACEHOLDER_COLORS[i % CONFIG.PLACEHOLDER_COLORS.length] };
  $("#heroArt1").innerHTML = art(ph(0));
  $("#heroArt2").innerHTML = art(ph(2));
  $("#bannerArt").innerHTML = art(ph(1), 1);
  const homeCats = (window.CATEGORY_META ? CATEGORY_META.filter(c => c.show_on_home)
    : Object.keys(CATEGORIES).filter(k => k !== "all").slice(0, 4).map(k => ({ key: k, name: CATEGORIES[k] }))).slice(0, 8);
  $("#cats").innerHTML = homeCats.map((c, i) => {
    const prod = PRODUCTS.find(x => x.cat === c.key);
    const base = prod || { name: c.name, image: "", shape: CONFIG.SHAPE_BY_CATEGORY[c.key] || Object.values(CONFIG.SHAPE_BY_CATEGORY)[0], bg: CONFIG.PLACEHOLDER_COLORS[i % CONFIG.PLACEHOLDER_COLORS.length] };
    const pic = c.image ? { ...base, image: c.image, name: c.name } : base;
    return `<a class="cat" href="shop.html?cat=${c.key}">${art(pic)}<div class="cat-label">${c.name}<small>${PRODUCTS.filter(x=>x.cat===c.key).length} قطع</small></div></a>`;
  }).join("");
  if (!homeCats.length) $("#cats").closest(".section").style.display = "none";
  const g = $("#featured"); g.innerHTML = PRODUCTS.slice(0, 8).map(card).join(""); bindCards(g);
  if (!PRODUCTS.length) g.closest(".section").style.display = "none";
  $("#nlForm").onsubmit = async e => {
    e.preventDefault();
    const email = e.target.querySelector("input").value.trim();
    if (DB) { const { error } = await DB.rpc("subscribe", { p_brand: CONFIG.BRAND, p_email: email }); if (error) return toast(I18N.lang === "en" ? "Please check your email" : "راجع الإيميل كده", true); }
    e.target.reset(); toast("اشتركتي بنجاح، استني عروضنا!");
  };
}

function initShop() {
  const params = new URLSearchParams(location.search);
  const state = { cat: CATEGORIES[params.get("cat")] ? params.get("cat") : "all", max: 2500, sort: "default", q: "" };
  const maxPrice = Math.max(...PRODUCTS.map(p => p.price));
  const range = $("#priceRange"); range.max = maxPrice; range.value = state.max = maxPrice;
  $("#catChips").innerHTML = Object.entries(CATEGORIES).map(([k, v]) => `<button class="chip" data-cat="${k}">${v}</button>`).join("");
  const grid = $("#shopGrid"); bindCards(grid);
  function render() {
    $$("#catChips .chip").forEach(c => c.classList.toggle("active", c.dataset.cat === state.cat));
    $("#rangeVal").textContent = `لحد ${money(+state.max)}`;
    $("#pageTitle").textContent = state.cat === "all" ? "المتجر" : CATEGORIES[state.cat];
    let list = PRODUCTS.filter(p => (state.cat === "all" || p.cat === state.cat) && p.price <= state.max && p.name.includes(state.q));
    if (state.sort === "low") list.sort((a, b) => a.price - b.price);
    if (state.sort === "high") list.sort((a, b) => b.price - a.price);
    if (state.sort === "sale") list = list.filter(p => p.old);
    $("#resultCount").textContent = `${list.length} منتج`;
    grid.innerHTML = list.length ? list.map(card).join("") : `<div class="empty" style="grid-column:1/-1">مفيش منتجات بالمواصفات دي، جرّبي تغيّري الفلاتر.</div>`;
  }
  $("#catChips").onclick = e => { const c = e.target.closest("[data-cat]"); if (c) { state.cat = c.dataset.cat; render(); } };
  range.oninput = () => { state.max = +range.value; render(); };
  $("#sortSel").onchange = e => { state.sort = e.target.value; render(); };
  $("#searchInput").oninput = e => { state.q = e.target.value.trim(); render(); };
  render();
}

function initProduct() {
  const id = +new URLSearchParams(location.search).get("id") || 1;
  const p = PRODUCTS.find(x => x.id === id) || PRODUCTS[0];
  document.title = `${p.name} | Remsh Wear`;
  const inStock = s => !p.stock || p.stock[s] === undefined || p.stock[s] > 0;
  let size = p.sizes.find(inStock) || p.sizes[0], color = p.colors[0], qty = 1;
  $("#crumbName").textContent = p.name;
  const pics = p.images && p.images.length ? p.images.map(src => ({ ...p, image: src })) : null;
  const view = v => pics ? art(pics[v]) : art(p, v);
  $("#galleryMain").innerHTML = view(0);
  $("#galleryThumbs").innerHTML = (pics ? pics.map((_, i) => i) : [0, 1, 2, 3]).map(v => `<button class="${v===0?"active":""}" data-v="${v}">${view(v)}</button>`).join("");
  $("#galleryThumbs").onclick = e => { const b = e.target.closest("button"); if (!b) return;
    $$("#galleryThumbs button").forEach(x => x.classList.remove("active")); b.classList.add("active"); $("#galleryMain").innerHTML = view(+b.dataset.v); };
  $("#pCat").textContent = CATEGORIES[p.cat];
  $("#pName").textContent = p.name;
  $("#pPrice").innerHTML = `${money(p.price)} ${p.old ? `<del>${money(p.old)}</del>` : ""}`;
  $("#pDesc").textContent = p.desc;
  $("#sizes").innerHTML = p.sizes.map(s => `<button class="size-btn ${s===size?"active":""}" data-s="${s}" ${inStock(s)?"":"disabled style=\"opacity:.35;text-decoration:line-through\" title=\"نفذ\""}>${s}</button>`).join("");
  $("#colors").innerHTML = p.colors.map(c => `<button class="color-btn ${c===color?"active":""}" data-c="${c}" style="background:${colorHex(c)}" title="${colorName(c)}" aria-label="${colorName(c) || c}"></button>`).join("");
  $("#sizes").onclick = e => { const b = e.target.closest("[data-s]"); if (!b || b.disabled) return; size = b.dataset.s; $$("#sizes button").forEach(x => x.classList.toggle("active", x === b)); };
  $("#colors").onclick = e => { const b = e.target.closest("[data-c]"); if (!b) return; color = b.dataset.c; $$("#colors button").forEach(x => x.classList.toggle("active", x === b)); showColor(); };
  const showColor = () => { const l = $("#colorName"); if (l) l.textContent = colorName(color) ? `: ${colorName(color)}` : ""; };
  showColor();
  $("#qMinus").onclick = () => { qty = Math.max(1, qty - 1); $("#qVal").textContent = qty; };
  $("#qPlus").onclick = () => { qty++; $("#qVal").textContent = qty; };
  $("#addBtn").onclick = () => { if (!inStock(size)) return toast("المقاس ده نفذ"); Cart.add(p.id, size, color, qty); toast(`${p.name} اتضاف للسلة`); };
  $("#buyNow").onclick = () => { Cart.add(p.id, size, color, qty); location.href = "cart.html"; };
  const favBtn = $("#pFav"); favBtn.innerHTML = ICON.heart; favBtn.classList.toggle("on", favs.has(p.id)); favBtn.onclick = () => toggleFav(p.id, favBtn);
  const rel = $("#related"); rel.innerHTML = PRODUCTS.filter(x => x.id !== p.id && x.cat === p.cat).concat(PRODUCTS.filter(x => x.cat !== p.cat)).slice(0, 4).map(card).join(""); bindCards(rel);
}

function initCart() {
  let discount = 0;
  function render() {
    const items = Cart.get();
    const box = $("#cartItems");
    if (!items.length) {
      box.innerHTML = `<div class="empty"><h3 style="margin-bottom:.6rem">السلة فاضية</h3><p style="margin-bottom:1.4rem">لسه ما اخترتيش حاجة، اتفرّجي على أحدث الموديلات.</p><a href="shop.html" class="btn btn-primary">ابدأي التسوّق</a></div>`;
    } else {
      box.innerHTML = items.map((it, i) => { const p = PRODUCTS.find(x => x.id === it.id); return `
        <div class="cart-item">
          <a href="product.html?id=${p.id}" class="thumb">${art(p)}</a>
          <div><h4>${p.name}</h4><small>المقاس: ${it.size} · اللون: <span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${colorHex(it.color)};vertical-align:middle;border:1px solid #ccc"></span> ${colorName(it.color)}</small>
            <div class="qty"><button data-dec="${i}">−</button><span>${it.qty}</span><button data-inc="${i}">+</button></div></div>
          <div style="text-align:left"><div class="price">${money(p.price * it.qty)}</div><button class="remove" data-rm="${i}">حذف</button></div>
        </div>`; }).join("");
    }
    const sub = items.reduce((s, it) => s + PRODUCTS.find(x => x.id === it.id).price * it.qty, 0);
    const disc = Math.round(sub * discount);
    const ship = !items.length || sub - disc >= FREE_SHIPPING_FROM ? 0 : SHIPPING_FEE;
    if (DB) {
      $("#sumSub").textContent = money(sub); $("#sumDisc").closest(".sum-row").style.display = "none";
      $(".coupon").style.display = "none"; $("#sumShip").textContent = "حسب المحافظة";
      $("#sumTotal").textContent = money(sub); $("#shipNote").textContent = "";
      $("#checkout").textContent = "كمّل الطلب"; $("#checkout").disabled = !items.length; $("#checkout").style.opacity = items.length ? 1 : .5;
      if (window.G) G.cart(sub);
      return { items, sub, disc: 0, ship: 0 };
    }
    $("#sumSub").textContent = money(sub);
    $("#sumDisc").textContent = disc ? `- ${money(disc)}` : money(0);
    $("#sumShip").textContent = ship ? money(ship) : "مجاني";
    $("#sumTotal").textContent = money(sub - disc + ship);
    const left = FREE_SHIPPING_FROM - (sub - disc);
    $("#shipNote").textContent = items.length && left > 0 ? `فاضلك ${money(left)} وتاخدي شحن مجاني` : "";
    $("#checkout").disabled = !items.length;
    $("#checkout").style.opacity = items.length ? 1 : .5;
    return { items, sub, disc, ship };
  }
  $("#cartItems").onclick = e => {
    const items = Cart.get(), t = e.target;
    if (t.dataset.inc) items[t.dataset.inc].qty++;
    else if (t.dataset.dec) { const i = t.dataset.dec; items[i].qty > 1 ? items[i].qty-- : items.splice(i, 1); }
    else if (t.dataset.rm) items.splice(t.dataset.rm, 1);
    else return;
    Cart.save(items); render();
  };
  $("#couponBtn").onclick = () => {
    if (false) { discount = .1; toast("كود الخصم اتفعّل: 10%"); }
    else { discount = 0; toast("الكود ده مش صحيح"); }
    render();
  };
  $("#checkout").onclick = () => {
    const { items, sub, disc, ship } = render(); if (!items.length) return;
    if (DB) { location.href = "checkout.html"; return; }
    const lines = items.map(it => { const p = PRODUCTS.find(x => x.id === it.id); return `- ${p.name} | مقاس ${it.size}${colorName(it.color) ? " | " + colorName(it.color) : ""} | عدد ${it.qty} | ${money(p.price * it.qty)}`; });
    const msg = `طلب جديد من موقع Remsh Wear:\n${lines.join("\n")}\n\nالإجمالي: ${money(sub - disc + ship)}`;
    if (!waNum()) return toast("الطلب مش متاح دلوقتي، جرّب كمان شوية", true);
    window.open(`https://wa.me/${waNum()}?text=${encodeURIComponent(msg)}`, "_blank");
  };
  render();
}

function initContact() {
  const C = Object.assign({}, CONFIG.CONTENT_DEFAULTS && CONFIG.CONTENT_DEFAULTS.contact, (window.SITE && SITE.contact) || {});
  const show = (id, v) => { const el = document.getElementById(id); if (!el) return; const card = el.closest(".ci"); if (v) el.textContent = v; else if (card) card.style.display = "none"; };
  show("ciPhone", C.phone); show("ciEmail", C.email); show("ciAddress", pickL(C.address) || "الجيزة، مصر");
  const wa = waNum();
  const links = [wa && ["https://wa.me/" + wa, "واتساب"], C.facebook && [C.facebook, "فيسبوك"], C.instagram && [C.instagram, "إنستجرام"], C.tiktok && [C.tiktok, "تيك توك"]].filter(Boolean);
  const box = document.getElementById("contactLinks");
  if (box) box.innerHTML = links.length ? links.map(([h, t], i) => `<a class="btn ${i ? "btn-outline" : "btn-primary"}" href="${escH(h)}" target="_blank" rel="noopener">${t}</a>`).join("")
                                        : `<p style="opacity:.75">قنوات التواصل هتتضاف هنا قريب.</p>`;
}

/* ---------- Boot ---------- */
document.addEventListener("DOMContentLoaded", async () => {
  renderChrome(); updateCount();
  await loadCatalog();
  if (window.CATEGORY_META || window.SITE) { $$(".announce, .header, .footer, #toast").forEach(el => el.remove()); renderChrome(); }
  updateCount();
  const page = document.body.dataset.page;
  ({ home: initHome, shop: initShop, product: initProduct, cart: initCart, contact: initContact, checkout: initCheckout, success: initSuccess }[page] || (() => {}))();
  if (typeof applyContent === "function") applyContent();
  if (window.Rail) try { Rail.boot(); } catch (e) { console.error("rail", e); }
  if (window.G) G.boot();
});
