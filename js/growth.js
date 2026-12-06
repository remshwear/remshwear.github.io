/* ===== زيادة المبيعات: خصم حسب قيمة الطلب، "الكمية قليلة"، اشتري دلوقتي، دليل المقاسات،
         شريط الإعلانات المتبدّل + حساب العميل ونقاط الولاء
   الملف ده واحد في الموقعين */
var G = {
  /* ---------- مراحل الخصم ---------- */
  tiers() {
    return (STORE.tiers || []).map(t => ({ min: +t.min, pct: +t.pct }))
      .filter(t => t.min > 0 && t.pct > 0 && t.pct <= 90).sort((a, b) => a.min - b.min);
  },
  tierPct(amount) { let p = 0; this.tiers().forEach(t => { if (amount >= t.min) p = Math.max(p, t.pct); }); return p; },
  cartSub() { return Cart.get().reduce((s, it) => { const p = PRODUCTS.find(x => x.id === it.id); return s + (p ? p.price * it.qty : 0); }, 0); },
  inStockSizes(p) { return (p.sizes || []).filter(s => !p.stock || p.stock[s] === undefined || p.stock[s] > 0); },

  barHTML(amount, suggest) {
    const T = this.tiers(); if (!T.length) return "";
    const cur = this.tierPct(amount), next = T.find(t => t.min > amount), top = T[T.length - 1].min;
    const prog = Math.min(100, Math.round(amount / top * 100));
    const marks = T.map(t => `<i style="inset-inline-start:${Math.min(100, t.min / top * 100)}%" class="${amount >= t.min ? "on" : ""}"><b>${t.pct}%</b></i>`).join("");
    let msg = next ? `فاضل ${money(next.min - amount)} على خصم ${next.pct}%` : `🎉 اتفعّل خصم ${cur}% على طلبك`;
    const done = next && cur ? `<small class="tier-done">✓ خصم ${cur}% متفعّل دلوقتي</small>` : "";
    let sug = "";
    if (suggest && next) {
      const left = next.min - amount, inCart = new Set(Cart.get().map(i => i.id));
      const list = PRODUCTS.filter(p => !inCart.has(p.id) && p.price > 0 && this.inStockSizes(p).length)
        .sort((a, b) => Math.abs(a.price - left) - Math.abs(b.price - left)).slice(0, 8);
      if (list.length) sug = `<div class="tier-sug">${list.map(p => `
        <a href="product.html?id=${p.id}" class="tier-item"><span class="thumb">${art(p)}</span>
          <span><b>${escH(p.name)}</b><small>${money(p.price)}</small></span><em>شوف المنتج</em></a>`).join("")}</div>`;
    }
    return `<div class="tier-bar"><p class="tier-msg">${msg}</p>${done}
      <div class="tier-track"><span style="width:${prog}%"></span>${marks}</div>${sug}</div>`;
  },

  /* ---------- النقاط ---------- */
  L() { return STORE.loyalty || {}; },
  earnFor(amount) { const l = this.L(); return l.enabled ? Math.floor(amount * (l.perEgp || 0)) : 0; },
  ptsValue(pts) { return Math.floor(pts * (this.L().value || 0)); },

  /* ---------- صفحة المنتج ---------- */
  product() {
    const id = +new URLSearchParams(location.search).get("id") || 1;
    const p = PRODUCTS.find(x => x.id === id) || PRODUCTS[0]; if (!p) return;
    const sel = () => ({
      size: ($("#sizes .size-btn.active") || {}).dataset?.s,
      color: ($("#colors .color-btn.active") || {}).dataset?.c || p.colors[0],
      qty: +($("#qVal") || {}).textContent || 1,
    });
    // الكمية قليلة
    $("#sizes").insertAdjacentHTML("afterend", `<p class="low-stock" id="gLow" hidden></p>`);
    // دليل المقاسات
    const chart = this.chartFor(p);
    if (chart) {
      const lbl = $("#sizes").previousElementSibling;
      lbl.insertAdjacentHTML("beforeend", ` <button type="button" class="sg-link" id="sgOpen">📏 دليل المقاسات</button>`);
      $("#sgOpen").onclick = () => this.sizeGuide(p, chart);
    }
    // البار والنقاط
    $(".buy-row").insertAdjacentHTML("afterend", `<div id="gBox"></div>`);
    const refresh = () => {
      const s = sel(), inCart = Cart.get().some(i => i.id === p.id);
      const amount = this.cartSub() + (inCart ? 0 : p.price * s.qty);
      const n = s.size && p.stock ? p.stock[s.size] : undefined, lim = STORE.lowStock ?? 5;
      const low = $("#gLow");
      if (lim > 0 && n > 0 && n <= lim) { low.hidden = false; low.textContent = n === 1 ? "🔥 آخر قطعة من المقاس ده" : `🔥 فاضل ${n} قطع بس من المقاس ده`; }
      else low.hidden = true;
      const earn = this.earnFor(p.price * s.qty);
      $("#gBox").innerHTML = (earn > 0 ? `<div class="pts-line">🎁 <b>${earn.toLocaleString("en-US")}</b> نقطة هدية مع القطعة دي (= ${money(this.ptsValue(earn))})</div>` : "")
        + this.barHTML(amount, false);
    };
    ["#sizes", "#colors", "#qPlus", "#qMinus", "#addBtn"].forEach(q => { const el = $(q); if (el) el.addEventListener("click", () => setTimeout(refresh, 0)); });
    refresh();
    // اشتري دلوقتي → على صفحة الدفع على طول
    $("#buyNow").onclick = () => {
      const s = sel();
      if (!s.size || (p.stock && p.stock[s.size] !== undefined && p.stock[s.size] <= 0)) return toast("المقاس ده نفذ");
      const items = Cart.get(); if (!items.some(i => i.id === p.id && i.size === s.size && i.color === s.color)) Cart.add(p.id, s.size, s.color, s.qty);
      location.href = DB ? "checkout.html" : "cart.html";
    };
  },

  /* ---------- السلة ---------- */
  cart(sub) {
    if (!DB) return;
    let box = $("#gCart");
    if (!box) { $("#checkout").insertAdjacentHTML("beforebegin", `<div id="gCart"></div>`); box = $("#gCart"); }
    const pct = sub ? this.tierPct(sub) : 0, disc = Math.round(sub * pct / 100);
    const row = $("#sumDisc").closest(".sum-row");
    row.style.display = pct ? "" : "none";
    if (pct) { row.firstElementChild.textContent = `خصم الطلب (${pct}%)`; $("#sumDisc").textContent = `- ${money(disc)}`; }
    $("#sumTotal").textContent = money(sub - disc);
    const earn = this.earnFor(sub - disc);
    box.innerHTML = sub ? this.barHTML(sub, true) + (earn > 0 ? `<p class="pts-line">🎁 ${earn.toLocaleString("en-US")} نقطة هدية مع الطلب ده</p>` : "") : "";
  },

  /* ---------- دليل المقاسات ---------- */
  chartFor(p) {
    const meta = (window.CATEGORY_META || []).find(c => c.key === p.cat);
    const c = (meta && meta.size_chart && meta.size_chart.rows && meta.size_chart.rows.length) ? meta.size_chart : CONFIG.SIZE_CHART;
    return c && c.rows && c.rows.length ? c : null;
  },
  recommend(chart, h, w, fit) {
    const rows = chart.rows; let best = -1, score = Infinity;
    const dist = (v, r) => !r || r.length < 2 || r[0] === "" ? 0 : v < +r[0] ? +r[0] - v : v > +r[1] ? v - +r[1] : 0;
    rows.forEach((r, i) => { const s = dist(h, r.h) / 5 + dist(w, r.w) / 4; if (s < score) { score = s; best = i; } });
    if (best < 0) return null;
    best = Math.max(0, Math.min(rows.length - 1, best + (fit === "snug" ? -1 : fit === "relaxed" ? 1 : 0)));
    return rows[best].size;
  },
  sizeGuide(p, chart) {
    const cols = chart.cols || [];
    const hasRec = chart.rows.some(r => r.h && r.h[0] !== "" && r.w && r.w[0] !== "");
    const m = document.createElement("div"); m.className = "sg-modal";
    m.innerHTML = `<div class="sg-box" role="dialog" aria-label="دليل المقاسات">
      <button class="sg-x" aria-label="قفل">×</button><h3>دليل المقاسات</h3>
      ${hasRec ? `<div class="sg-tabs"><button class="on" data-t="chart">جدول المقاسات</button><button data-t="rec">المقاس المناسب</button></div>` : ""}
      <div data-p="chart"><p class="sg-note">${escH(pickL(chart.note) || "المقاسات بالسنتيمتر")}</p>
        <table class="sg-table"><thead><tr><th>المقاس</th>${cols.map(c => `<th>${escH(pickL(c))}</th>`).join("")}</tr></thead>
        <tbody>${chart.rows.map(r => `<tr><td><b>${escH(r.size)}</b></td>${cols.map((_, i) => `<td>${escH((r.vals || [])[i] ?? "")}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
      ${hasRec ? `<div data-p="rec" hidden>
        <div class="sg-row"><label>الطول<span><input type="number" id="sgH" min="120" max="220" inputmode="numeric" placeholder="170"><i>سم</i></span></label>
          <label>الوزن<span><input type="number" id="sgW" min="30" max="200" inputmode="numeric" placeholder="70"><i>كجم</i></span></label></div>
        <p class="sg-q">اللبس يبقى:</p>
        <div class="sg-fit"><button data-f="snug">ضيّق</button><button data-f="true" class="on">مظبوط</button><button data-f="relaxed">واسع</button></div>
        <button class="btn btn-primary btn-block" id="sgGo">اعرف مقاسي</button>
        <div id="sgOut" class="sg-out"></div></div>` : ""}
    </div>`;
    document.body.appendChild(m);
    const close = () => { m.remove(); document.removeEventListener("keydown", esc); };
    const esc = e => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", esc);
    m.onclick = e => {
      if (e.target === m || e.target.closest(".sg-x")) return close();
      const t = e.target.closest("[data-t]");
      if (t) { m.querySelectorAll("[data-t]").forEach(b => b.classList.toggle("on", b === t)); m.querySelectorAll("[data-p]").forEach(x => x.hidden = x.dataset.p !== t.dataset.t); }
      const f = e.target.closest("[data-f]");
      if (f) m.querySelectorAll("[data-f]").forEach(b => b.classList.toggle("on", b === f));
      if (e.target.closest("#sgGo")) {
        const h = +m.querySelector("#sgH").value, w = +m.querySelector("#sgW").value;
        const out = m.querySelector("#sgOut");
        if (!(h >= 120 && h <= 220 && w >= 30 && w <= 200)) { out.textContent = "محتاجين الطول بالسنتي والوزن بالكيلو"; return; }
        const fit = (m.querySelector("[data-f].on") || {}).dataset?.f;
        const s = this.recommend(chart, h, w, fit);
        const btn = s && [...$$("#sizes .size-btn")].find(b => b.dataset.s.toUpperCase() === String(s).toUpperCase());
        out.innerHTML = s ? `<p>مقاسك المقترح</p><b class="sg-size">${escH(s)}</b>` +
          (btn && !btn.disabled ? `<button class="btn btn-accent btn-block" id="sgPick">اختيار المقاس ده</button>` : `<small>المقاس ده مش متاح في المنتج ده دلوقتي</small>`) : "";
        const pick = m.querySelector("#sgPick"); if (pick) pick.onclick = () => { btn.click(); close(); };
      }
    };
  },

  /* ---------- شريط الإعلانات المتبدّل ---------- */
  rotateAnnounce() {
    const a = $(".announce.ann-rot"); if (!a) return;
    const items = [...a.children]; if (items.length < 2) return;
    let i = 0; clearInterval(G._ann);
    G._ann = setInterval(() => { items[i].classList.remove("on"); i = (i + 1) % items.length; items[i].classList.add("on"); }, 4000);
  },

  /* ---------- صفحة حساب العميل ---------- */
  async account() {
    const box = $("#acct");
    if (!DB) { box.innerHTML = `<div class="empty"><h3>الحسابات مش متاحة دلوقتي</h3></div>`; return; }
    if (!this.L().enabled) { box.innerHTML = `<div class="empty"><h3>برنامج النقاط هيبدأ قريب</h3><a href="shop.html" class="btn btn-primary" style="margin-top:1rem">رجوع للمتجر</a></div>`; return; }
    const { data: { session } } = await DB.auth.getSession();
    if (session) {
      const next = new URLSearchParams(location.search).get("next");
      if (next && /^[a-z-]+\.html$/.test(next)) { location.href = next; return; }
      this.dash();
    } else this.login();
  },
  login() {
    const box = $("#acct"), l = this.L();
    box.innerHTML = `<div class="acct-card">
      <h2>حسابي</h2>
      <p class="acct-sub">الدخول بالإيميل بيجمعلك نقط مع كل طلب: كل 1 ج = ${l.perEgp} نقطة، وكل 100 نقطة = ${money(this.ptsValue(100))} خصم على الطلب الجاي.</p>
      <form id="otpEmail" class="form" style="padding:0;background:none;box-shadow:none">
        <div class="field"><label>الإيميل</label><input type="email" name="email" required autocomplete="email" dir="ltr" placeholder="name@gmail.com"></div>
        <button class="btn btn-primary btn-block">ابعتلي كود الدخول</button>
      </form>
      <form id="otpCode" class="form" hidden style="padding:0;background:none;box-shadow:none">
        <p class="acct-sub" id="otpSent"></p>
        <div class="field"><label>الكود اللي وصلك</label><input name="code" inputmode="numeric" autocomplete="one-time-code" dir="ltr" maxlength="10" required placeholder="123456" style="letter-spacing:.4em;text-align:center;font-size:1.3rem"></div>
        <button class="btn btn-primary btn-block">دخول</button>
        <button type="button" class="acct-link" id="otpBack">تغيير الإيميل أو إرسال الكود تاني</button>
      </form>
      <p class="acct-err" id="acctErr"></p>
      <p class="acct-fine">من غير باسورد: كود جديد بيوصل على الإيميل مع كل دخول.</p>
    </div>`;
    let email = "";
    const err = t => { $("#acctErr").textContent = t || ""; };
    $("#otpEmail").onsubmit = async e => {
      e.preventDefault(); err();
      email = e.target.email.value.trim().toLowerCase();
      const fix = G.fixEmail(email);
      if (fix && e.target.dataset.warned !== email) {
        e.target.dataset.warned = email;
        e.target.email.value = fix;
        return err(`قصدك ${fix}؟ صلّحناه، دوس تاني للإرسال`);
      }
      const b = e.target.querySelector("button"); b.disabled = true; b.textContent = "جاري الإرسال…";
      const next = new URLSearchParams(location.search).get("next");
      const back = location.origin + location.pathname + (next && /^[a-z-]+\.html$/.test(next) ? "?next=" + next : "");
      const { error } = await DB.auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo: back } });
      b.disabled = false; b.textContent = "ابعتلي كود الدخول";
      if (error) { console.error(error); return err(/rate|seconds/i.test(error.message) ? "الإرسال هيبقى متاح تاني بعد دقيقة" : "مقدرناش نبعت الكود دلوقتي، المحاولة تاني بعد شوية"); }
      $("#otpEmail").hidden = true; $("#otpCode").hidden = false;
      $("#otpSent").textContent = `بعتنا إيميل على ${email} فيه كود الدخول أو لينك تدوس عليه (ممكن يكون في فولدر الـ Spam)`;
      $("#otpCode").code.focus();
    };
    $("#otpBack").onclick = () => { $("#otpEmail").hidden = false; $("#otpCode").hidden = true; err(); };
    $("#otpCode").onsubmit = async e => {
      e.preventDefault(); err();
      const token = e.target.code.value.replace(/\D/g, "");
      const b = e.target.querySelector("button"); b.disabled = true;
      const { error } = await DB.auth.verifyOtp({ email, token, type: "email" });
      b.disabled = false;
      if (error) return err("الكود غلط أو خلص وقته، محتاج كود جديد");
      const next = new URLSearchParams(location.search).get("next");
      if (next && /^[a-z-]+\.html$/.test(next)) location.href = next; else this.dash();
    };
  },
  fixEmail(e) {
    const m = /^([^@\s]+)@([^@\s]+)$/.exec(e); if (!m) return null;
    const typos = { "gamil.com": "gmail.com", "gmial.com": "gmail.com", "gmai.com": "gmail.com", "gmail.co": "gmail.com", "gmail.con": "gmail.com",
      "gmal.com": "gmail.com", "gnail.com": "gmail.com", "gmaill.com": "gmail.com", "gmail.cm": "gmail.com", "gmail.om": "gmail.com",
      "hotmial.com": "hotmail.com", "hotmai.com": "hotmail.com", "hotmail.co": "hotmail.com", "hotmal.com": "hotmail.com",
      "yaho.com": "yahoo.com", "yahoo.co": "yahoo.com", "yhoo.com": "yahoo.com", "outlok.com": "outlook.com", "icloud.co": "icloud.com" };
    return typos[m[2]] ? m[1] + "@" + typos[m[2]] : null;
  },
  async dash() {
    const box = $("#acct");
    const { data: d, error } = await DB.rpc("my_loyalty", { p_brand: CONFIG.BRAND });
    if (error || !d) { await DB.auth.signOut(); return this.login(); }
    const ST = { new: "جديد", confirmed: "متأكد", ready: "بيتجهّز", shipped: "اتشحن", delivered: "اتسلّم", returned: "مرتجع", cancelled: "ملغي" };
    const KIND = { earn: "نقط أوردر", redeem: "استخدام نقط", refund: "رجوع نقط", reverse: "خصم نقط مرتجع", adjust: "تعديل من المتجر" };
    const fmtD = s => new Date(s).toLocaleDateString(window.I18N && I18N.lang === "en" ? "en-GB" : "ar-EG", { day: "numeric", month: "short", year: "numeric" });
    const l = this.L();
    box.innerHTML = `<div class="acct-dash">
      <div class="acct-head"><div><h2>أهلاً</h2><p dir="ltr">${escH(d.email)}</p></div><button class="btn btn-ghost-sm" id="logout">خروج</button></div>
      <div class="pts-card"><small>رصيد نقاطك</small><b>${(+d.balance).toLocaleString("en-US")}</b><span>= ${money(this.ptsValue(+d.balance))} خصم</span>
        ${+d.pending ? `<p>+ ${(+d.pending).toLocaleString("en-US")} نقطة في الطريق، هتتضاف لما الأوردر يوصلك</p>` : ""}</div>
      <div class="acct-how"><div><b>1</b>الطلب والحساب مفتوح</div><div><b>2</b>كل 1 ج = ${l.perEgp} نقطة لما الأوردر يوصل</div><div><b>3</b>النقط بتتخصم في صفحة الدفع (من ${l.min} نقطة)</div></div>
      <a href="shop.html" class="btn btn-primary">المتجر</a>
      <h3>طلباتك</h3>
      ${d.orders.length ? `<div class="acct-list">${d.orders.map(o => `<div><span><b>#${CONFIG.ORDER_PREFIX}-${o.order_no}</b><small>${fmtD(o.created_at)}</small></span><span>${ST[o.status] || o.status}</span><span>${money(+o.total)}</span><span class="pts-pill">${o.points_earned ? "+" + o.points_earned : "—"}</span></div>`).join("")}</div>` : `<p class="acct-sub">لسه مفيش طلبات</p>`}
      <h3>حركة النقاط</h3>
      ${d.history.length ? `<div class="acct-list">${d.history.map(h => `<div><span><b>${KIND[h.kind] || h.kind}</b><small>${escH(h.note || "")} · ${fmtD(h.created_at)}</small></span><span class="pts-pill ${h.delta < 0 ? "neg" : ""}">${h.delta > 0 ? "+" : ""}${h.delta}</span></div>`).join("")}</div>` : `<p class="acct-sub">لسه مفيش حركة</p>`}
    </div>`;
    $("#logout").onclick = async () => { await DB.auth.signOut(); this.login(); };
  },
};

/* ---------- بيتشغّل بعد ما الصفحة تتحمّل ---------- */
G.boot = function () {
  G.rotateAnnounce();
  const page = document.body.dataset.page;
  if (page === "product") G.product();
  if (page === "account") G.account();
};
