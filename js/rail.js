/* ===== الشمّاعة: أول الصفحة الرئيسية =====
   البيانات من لوحة التحكم: SITE.rail = { enabled, title, text, meta, hint, items:[{product, color, front, back, cut, show}] }
   السعر والمقاسات والمخزون بتيجي من المنتج نفسه. */
window.Rail = (() => {
  const en = () => window.I18N && I18N.lang === "en";
  const L = (o, ar, enDef) => { const v = o && (en() ? o.en || o.ar : o.ar || o.en); return v || (en() ? enDef : ar); };
  const esc = t => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = t => esc(t).replace(/\*(.+?)\*/g, "<em>$1</em>").replace(/\n/g, "<br>");
  const money = n => `${(+n || 0).toLocaleString("en-US")} ${en() ? "EGP" : "ج.م"}`;
  const okUrl = u => /^https:\/\//i.test(String(u || ""));
  const HANGER = `<svg class="rail-hanger" viewBox="0 0 577 598" aria-hidden="true"><defs><linearGradient id="rwd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9BE8E"/><stop offset="1" stop-color="#C08A58"/></linearGradient><linearGradient id="rmt" x1="0" x2="1"><stop offset="0" stop-color="#8d8a84"/><stop offset=".5" stop-color="#e4e2dd"/><stop offset="1" stop-color="#8d8a84"/></linearGradient></defs><path d="M288 60V34c0-16 11-28 25-28s23 10 23 21-7 18-16 19" fill="none" stroke="url(#rmt)" stroke-width="5" stroke-linecap="round"/><path d="M92 150C150 112 218 80 272 58h32c54 22 122 54 180 92 6 4 3 12-4 11C420 128 352 96 300 78h-24c-52 18-120 50-180 83-7 1-10-7-4-11z" fill="url(#rwd)" stroke="#A9744A" stroke-width="1.5"/></svg>`;
  const BAG_BACK = `<svg class="backp" viewBox="0 0 150 176"><path d="M48 46C48 14 102 14 102 46" fill="none" stroke="#1C1C1A" stroke-width="3"/><rect x="8" y="34" width="134" height="140" fill="#E7E2D8"/></svg>`;
  const BAG_FRONT = `<svg class="front" viewBox="0 0 150 176"><path d="M8 40h134v134H8z" fill="#FBFAF6"/><path d="M8 40h134v6H8z" fill="#EDE8DD"/><path d="M8 174h134" stroke="#D9D2C3"/><path d="M38 52C38 24 66 22 66 46M84 46c0-24 28-22 28 6" fill="none" stroke="#1C1C1A" stroke-width="2.6" stroke-linecap="round"/><text x="75" y="124" font-family="El Messiri,serif" font-size="25" font-weight="700" fill="#0F5B4A" text-anchor="middle" letter-spacing="2">REMSH</text><text x="75" y="140" font-family="Cairo,sans-serif" font-size="8.5" fill="#0F5B4A" text-anchor="middle" letter-spacing="4">WEAR</text></svg>`;

  function boot() {
    const R = window.SITE && SITE.rail;
    if (!R || R.enabled === false || document.body.dataset.page !== "home") return;
    const items = (R.items || []).filter(it => it.show !== false && okUrl(it.front))
      .map(it => ({ ...it, p: PRODUCTS.find(p => String(p.id) === String(it.product)) })).filter(it => it.p);
    if (!items.length) return;   // مفيش قطع جاهزة: الواجهة القديمة تفضل زي ما هي
    const hero = document.querySelector(".hero"); if (!hero) return;
    hero.style.display = "none";
    const sec = document.createElement("section"); sec.className = "rail-sec"; sec.setAttribute("aria-label", L(R.title, "الشمّاعة", "The Rail"));
    sec.innerHTML = `<div class="rail-meta"><div><strong>${esc(L(R.meta, "الكوليكشن الجديدة", "New collection"))}</strong>${esc(L(R.sub, "", ""))}</div>
        <div style="text-align:end">${fmt(L(R.hint, "دوسي على أي قطعة\nعشان تشوفيها من قريب", "Tap any piece\nto see it up close"))}</div></div>
      <div class="rail-wrap"><div class="rail-bar"></div><div class="rail" id="rail">${items.map((it, i) => {
        const cn = colorName(it.color) || ""; return `<button class="rail-item" data-i="${i}" aria-label="${esc(it.p.name + (cn ? " – " + cn : ""))}" style="animation-delay:${Math.min(i, 8) * .08}s">
          <span class="rail-hang"><img src="${esc(it.front)}" alt="${esc(it.p.name)}" draggable="false" loading="${i < 6 ? "eager" : "lazy"}">${HANGER}</span>
          <span class="rail-tag"><span>${esc(cn || it.p.name)}</span><i class="rail-dot" style="--c:${esc(colorHex(it.color) || "#ccc")}"></i></span></button>`; }).join("")}</div></div>
      <div class="rail-foot"><h1>${fmt(L(R.title, "الشمّاعة", "The Rail"))}</h1>
        <div><p>${fmt(L(R.text, "", ""))}</p><a href="shop.html" class="btn btn-outline" style="color:#1C1C1A;border-color:#1C1C1A">${esc(en() ? "Shop all" : "كل المنتجات")}</a></div></div>`;
    hero.after(sec);
    document.body.insertAdjacentHTML("beforeend", `<div class="rail-shade" id="railShade"></div>
      <aside class="rail-panel" id="railPanel" aria-label="${en() ? "Item details" : "تفاصيل القطعة"}">
        <button class="rail-x" id="railClose" aria-label="close">×</button>
        <div><small id="railCol"></small><h2 id="railName"></h2><div class="rail-price" id="railPrice"></div></div>
        <div class="rail-view"><img id="railImg" alt=""><button class="rail-turn" id="railTurn"></button></div>
        <div id="railColorsBox"><small>${en() ? "Color" : "اللون"}</small><div class="rail-row" id="railColors"></div></div>
        <div><small>${en() ? "Size" : "المقاس"}</small><div class="rail-row" id="railSizes"></div></div>
        <button class="rail-add" id="railAdd" disabled></button>
        <a class="rail-more" id="railMore" href="#">${en() ? "Full details" : "كل تفاصيل المنتج"}</a>
        <div class="rail-msg" id="railMsg" role="status"></div></aside><div class="rail-fx" id="railFx"></div>`);

    const $r = s => document.querySelector(s);
    const rail = $r("#rail"), panel = $r("#railPanel"), shade = $r("#railShade"), pimg = $r("#railImg"), fx = $r("#railFx"), addB = $r("#railAdd");
    let cur = -1, side = "front", size = null, bag = null, adding = false, bagCount = 0;
    const mobile = () => matchMedia("(max-width:760px)").matches;
    const T = { pick: en() ? "Choose a size first" : "اختاري المقاس الأول", add: en() ? "Add to bag" : "أضيفي للسلة", busy: en() ? "Adding…" : "بتتضاف…", done: en() ? "Added ✓" : "اتضافت ✓",
      back: en() ? "See the back" : "شوفي الضهر", frontT: en() ? "See the front" : "شوفي القدام" };
    const inStock = (p, s) => !p.stock || p.stock[s] === undefined || p.stock[s] > 0;

    function setBtn() { addB.classList.remove("busy", "done"); addB.disabled = !size; addB.textContent = size ? T.add : T.pick; }
    function show(i) {
      const it = items[i], p = it.p, same = cur >= 0 && items[cur].p.id === p.id;
      cur = i; side = "front";
      if (!same || !p.sizes.includes(size) || !inStock(p, size)) size = p.sizes.length === 1 && inStock(p, p.sizes[0]) ? p.sizes[0] : null;
      rail.classList.add("pick");
      [...rail.children].forEach((el, k) => el.classList.toggle("sel", k === i));
      rail.children[i].scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
      pimg.src = it.front; pimg.alt = p.name;
      $r("#railCol").textContent = colorName(it.color) || ""; $r("#railName").textContent = p.name;
      $r("#railPrice").innerHTML = money(p.price) + (p.old ? `<s>${money(p.old)}</s>` : "");
      const turn = $r("#railTurn"); turn.style.display = okUrl(it.back) ? "" : "none"; turn.textContent = T.back;
      const sibs = items.map((x, k) => [x, k]).filter(([x]) => x.p.id === p.id);
      $r("#railColorsBox").style.display = sibs.length > 1 ? "" : "none";
      $r("#railColors").innerHTML = sibs.map(([x, k]) => `<button class="rail-sw ${k === i ? "on" : ""}" data-k="${k}" style="--c:${esc(colorHex(x.color) || "#ccc")}" aria-label="${esc(colorName(x.color) || "")}"></button>`).join("");
      $r("#railSizes").innerHTML = p.sizes.map(s => `<button class="rail-sz ${s === size ? "on" : ""}" data-s="${esc(s)}" ${inStock(p, s) ? "" : "disabled"}>${esc(s)}</button>`).join("");
      $r("#railMore").href = `product.html?id=${encodeURIComponent(p.id)}`;
      $r("#railMsg").textContent = ""; setBtn();
      panel.classList.add("open"); shade.classList.add("open");
    }
    function restock() { rail.querySelectorAll(".rail-item.empty").forEach(el => { el.classList.remove("empty"); el.classList.add("back"); setTimeout(() => el.classList.remove("back"), 800); }); }
    function hide() {
      restock(); panel.classList.remove("open"); shade.classList.remove("open"); rail.classList.remove("pick");
      rail.querySelectorAll(".sel").forEach(e => e.classList.remove("sel")); cur = -1;
      if (bag && !mobile()) bag.style.transform = `translate(${innerWidth - 190 - 28}px,${innerHeight - 223 - 26}px)`;
    }
    function ensureBag(x, y) {
      if (!bag) {
        bag = document.createElement("div"); bag.className = "rail-bag"; bag.setAttribute("role", "button"); bag.setAttribute("aria-label", en() ? "Bag" : "السلة");
        bag.innerHTML = BAG_BACK + `<div class="peek"></div>` + BAG_FRONT + `<b>0</b>`;
        fx.appendChild(bag); bag.style.transform = `translate(${x}px,${innerHeight + 40}px)`; bag.getBoundingClientRect();
        bag.addEventListener("click", () => { location.href = "cart.html"; });
      }
      bag.style.opacity = 1; bag.style.transform = `translate(${x}px,${y}px)`;
    }
    async function add() {
      if (!size || cur < 0 || adding) return; adding = true;
      const i = cur, it = items[i], p = it.p, item = rail.children[i], mob = mobile();
      addB.classList.add("busy"); addB.textContent = T.busy;
      const srcEl = mob ? pimg : item.querySelector(".rail-hang img");
      const bw = mob ? 120 : 190, bh = mob ? 141 : 223, r0 = srcEl.getBoundingClientRect();
      const bx = mob ? (innerWidth - bw) / 2 : Math.min(Math.max(r0.left + r0.width / 2 - bw / 2 + r0.width * .35, 12), innerWidth - bw - 12);
      const by = mob ? 78 : innerHeight - bh - 26;
      if (!mob) item.classList.add("lift");
      ensureBag(bx, by);
      await new Promise(res => setTimeout(res, 380));
      const r = srcEl.getBoundingClientRect();
      const fly = new Image(); fly.src = okUrl(it.cut) ? it.cut : it.front; fly.className = "rail-fly" + (okUrl(it.cut) ? "" : " cut"); fly.style.width = r.width + "px";
      bag.insertBefore(fly, bag.querySelector(".front"));
      if (!mob) item.classList.add("empty");
      const sc = bw * .6 / r.width, x0 = r.left - bx, y0 = r.top - by - (mob ? 0 : 10), x2 = bw * .2, y2 = -bh * .14;
      const xm = x0 + (x2 - x0) * .55, ym = Math.min(y0, y2) - bh * .55;
      if (!matchMedia("(prefers-reduced-motion:reduce)").matches) {
        await fly.animate([
          { transform: `translate(${x0}px,${y0}px) scale(1)`, easing: "cubic-bezier(.45,0,.25,1)" },
          { transform: `translate(${xm}px,${ym}px) scale(${(1 + sc) / 2}) rotate(-4deg)`, offset: .45, easing: "cubic-bezier(.4,0,.2,1)" },
          { transform: `translate(${x2}px,${y2 - bh * .28}px) scale(${sc}) rotate(2deg)`, offset: .8, easing: "cubic-bezier(.5,0,.75,0)" },
          { transform: `translate(${x2}px,${y2}px) scale(${sc})` }], { duration: 1150, fill: "forwards" }).finished;
      }
      const pk = bag.querySelector(".peek"); const pi = new Image(); pi.src = fly.src; pi.alt = ""; pk.appendChild(pi);
      [...pk.children].slice(0, -3).forEach(n => n.remove());
      fly.remove(); item.classList.remove("lift");
      bag.querySelector(".front").animate([{ transform: "translateY(0)" }, { transform: "translateY(4px)" }, { transform: "translateY(0)" }], { duration: 380, easing: "ease-out" });
      Cart.add(p.id, size, it.color, 1); bagCount++;
      bag.querySelector("b").textContent = Cart.count();
      addB.classList.remove("busy"); addB.classList.add("done"); addB.textContent = T.done;
      $r("#railMsg").textContent = (en() ? "Added: " : "اتضافت للسلة: ") + p.name + (colorName(it.color) ? " · " + colorName(it.color) : "") + " · " + size;
      if (mob) setTimeout(() => { const c = (document.querySelector("#cartCount") || document.body).getBoundingClientRect();
        bag.style.transition = "transform .7s cubic-bezier(.65,0,.35,1),opacity .6s ease .1s"; bag.style.transform = `translate(${c.left - bw / 2}px,${c.top - bh / 2}px) scale(.12)`; bag.style.opacity = 0;
        const b = bag; bag = null; setTimeout(() => b.remove(), 750); }, 700);
      adding = false;
    }
    rail.addEventListener("click", e => { const b = e.target.closest(".rail-item"); if (b) show(+b.dataset.i); });
    $r("#railColors").addEventListener("click", e => { const b = e.target.closest(".rail-sw"); if (b) show(+b.dataset.k); });
    $r("#railSizes").addEventListener("click", e => { const b = e.target.closest(".rail-sz"); if (!b || b.disabled) return; size = b.dataset.s;
      document.querySelectorAll("#railSizes .rail-sz").forEach(x => x.classList.toggle("on", x === b)); setBtn(); $r("#railMsg").textContent = ""; });
    $r("#railTurn").addEventListener("click", () => { const it = items[cur]; if (!it || !okUrl(it.back)) return; side = side === "front" ? "back" : "front"; pimg.classList.add("flip");
      setTimeout(() => { pimg.src = side === "front" ? it.front : it.back; pimg.classList.remove("flip"); }, 260); $r("#railTurn").textContent = side === "front" ? T.back : T.frontT; });
    addB.addEventListener("click", add);
    $r("#railClose").addEventListener("click", hide); shade.addEventListener("click", hide);
    addEventListener("keydown", e => { if (e.key === "Escape" && cur >= 0) hide(); });
  }
  return { boot };
})();
