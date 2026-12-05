/* Talk to Your Data · v3 (bilingual AR/EN) */
(function () {
  "use strict";
  var CFG = window.TTD_CONFIG || {};
  var DEMO = window.TTD_DEMO || { periods: {}, monthly: [] };
  var LIVE = !!(CFG.apiBase && CFG.apiBase.trim());
  var PALETTES = { light: ["#4B57E6", "#14966B", "#8250E0", "#1E8DBF", "#C27A12", "#D2436A"], dark: ["#7B88FF", "#4ADE9A", "#B28CFF", "#5EC8F2", "#F0B35A", "#F27D9B"] };
  var COLORS = PALETTES.dark;
  var RM = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var store = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  var state = { period: "all", lang: store.get("ttd_lang") || "ar", theme: store.get("ttd_theme") || "dark", data: null, status: "demo", last: null };

  /* ---------- dictionary ---------- */
  var I18N = {
    ar: {
      brand: "كلّم بياناتك", tag: "اسأل أرقامك بالعربي", nav_ask: "اسأل", nav_dash: "الداشبورد", nav_how: "إزاي بيشتغل",
      h1a: "اسأل بياناتك", h1b: "زي ما بتتكلم.",
      lede: "من غير SQL ومن غير ما تستنى تقرير. اكتب سؤالك بالعربي أو الإنجليزي، وارجع بالرقم والرسم البياني والاستعلام اللي جابه.",
      cta1: "اسأل دلوقتي", cta2: "شوف الداشبورد", k_rev: "إجمالي الإيراد", k_ord: "الأوردرات", k_aov: "متوسط الأوردر",
      chip_guard: "الحارس: آمن", chip_rows: "5 صفوف",
      e_ask: "01 · المساعد", ask_h: "اسأل أي حاجة", ask_p: "كل إجابة معاها الـ SQL اللي جابها، والفترة، وعدد الصفوف. ولو السؤال ممنوع، الحارس بيقولك بصراحة.",
      ph: "مثال: إيراد كل مدينة في 2026؟", ask_btn: "اسأل",
      e_dash: "02 · الداشبورد", dash_h: "المتجر كله، على شاشة واحدة", dash_p: "أرقام من نفس الداتابيز اللي المساعد بيرد منها.",
      all: "الكل", all_period: "كل الفترة", year: "سنة ",
      c_trend: "الإيراد الشهري", c_chan: "قنوات البيع", c_cat: "الفئات", c_prod: "أعلى المنتجات", c_city: "المدن", c_seg: "شرائح العملاء",
      kl_rev: "الإيراد", kl_ord: "الأوردرات", kl_aov: "متوسط الأوردر", kl_cus: "العملاء", kl_mar: "هامش الربح", kl_itm: "القطع المبيعة", kl_best: "أقوى شهر", kl_pct: "نسبة الهامش",
      egp: "جنيه", completed: "مكتملة", buyers: "عميل شرا", units: "قطعة", of_rev: "من الإيراد",
      e_how: "03 · الفكرة", how_h: "إزاي بيشتغل", how_p: "أربع workflows على n8n ورا سؤال واحد، وكل سؤال بيتسجل في audit log.",
      s1h: "الـ Agent", s1: "بيقرا سؤالك وبيحافظ على السنة والرقم اللي قلتهم.",
      s2h: "الحارس", s2: "بيكتب SELECT واحد، وحارس بيمنع أي حاجة خطرة أو بيانات شخصية.",
      s3h: "النتيجة", s3: "بترجع جدول ورسم بياني وإجابة قصيرة.",
      s4h: "الملخص", s4: "ملخص أسبوعي على Slack و audit log كامل.",
      foot: "كلّم بياناتك · n8n + Supabase + Gemini", live_data: "بيانات مباشرة", demo_data: "بيانات تجريبية",
      st_live: "متصل بالـ API", st_demo: "وضع العرض · بيانات تجريبية", st_err: "الـ API مش متاح دلوقتي",
      empty_ans: "اكتب سؤالك فوق أو دوس على اقتراح، وهتلاقي الإجابة والرسم والـ SQL هنا.",
      copy: "نسخ", copied: "اتنسخ ✓", rows: "صفوف", demo_note: "وضع العرض: دي إجابة تجريبية من لقطة بيانات جاهزة. لما الـ API يتوصل، الإجابة هتيجي من الداتابيز الحقيقية.",
      fallback_note: "الـ API مردش، فده رد تجريبي.", no_ans: "مفيش إجابة نصية، بس الأرقام تحت.",
      q_mini: "إيه أعلى 5 منتجات مبيعًا في 2026؟", chart_alt: "رسم بياني",
      sug: ["إيه أعلى 5 منتجات مبيعًا في 2026؟", "إيراد كل مدينة؟", "ترند المبيعات الشهري", "أعلى قنوات البيع", "أنهي شريحة عملاء بتجيب أعلى إيراد؟", "إيراد كل فئة في 2025؟"],
      // composer
      c_top: "أعلى", c_result: "النتيجة", c_for: "في", c_by: "بـ", c_then: "بعدها", c_and: "ثم", c_more: "وفي {n} نتايج تانية",
      c_one: "{label}: {v}", c_empty: "مفيش بيانات مطابقة للسؤال ده{p}. جرّب تغير الفترة أو توضح السؤال أكتر.",
      c_refused: "الطلب ده مرفوض. النظام بيقرأ بس، ومش بيسمح بأي مسح أو تعديل. المحاولة اتسجلت.", g_note: "ملاحظة الحارس", g_demo: "الأوامر اللي بتغير البيانات (DELETE / DROP / UPDATE / INSERT) ممنوعة.",
      c_blocked: "السؤال ده اتمنع عشان الحارس بيحمي بيانات العملاء الشخصية وبيسمح بالقراءة بس. جرّب تسأل عن أرقام مجمّعة زي المبيعات أو المنتجات أو المدن.",
      c_error: "معرفتش أجهّز إجابة للسؤال ده دلوقتي. جرّب تعيد صياغته أو تحدد الفترة.",
      c_move: "{m} بيتحرك من {a} في {la} إلى {b} في {lb}، وأعلى قيمة {mx} في {lm}.",
      c_total: "إجمالي {m}: {v}{p}.", c_period: " ({p})",
      cols: { product_name: "المنتجات", name: "الأسماء", city: "المدن", category: "الفئات", channel: "القنوات", segment: "الشرائح", country: "الدول", order_month: "الشهور", order_year: "السنين", revenue: "الإيراد", total_revenue: "الإيراد", margin: "هامش الربح", orders: "الأوردرات", quantity: "الكمية", units: "الكمية", customers: "العملاء", aov: "متوسط الأوردر" }
    },
    en: {
      brand: "Talk to Your Data", tag: "Ask your numbers, in plain words", nav_ask: "Ask", nav_dash: "Dashboard", nav_how: "How it works",
      h1a: "Ask your data", h1b: "like you talk.",
      lede: "No SQL, no waiting for a report. Write your question in Arabic or English and get the number, the chart and the exact query behind it.",
      cta1: "Ask now", cta2: "See the dashboard", k_rev: "Total revenue", k_ord: "Orders", k_aov: "Avg. order value",
      chip_guard: "Guard: safe", chip_rows: "5 rows",
      e_ask: "01 · THE ASSISTANT", ask_h: "Ask anything", ask_p: "Every answer comes with the SQL that produced it, the period it covers and the row count. If the guard blocks a question, it says so.",
      ph: "e.g. Revenue by city in 2026?", ask_btn: "Ask",
      e_dash: "02 · THE DASHBOARD", dash_h: "The whole store on one screen", dash_p: "Numbers from the same database the assistant answers from.",
      all: "All", all_period: "Full period", year: "Year ",
      c_trend: "Monthly revenue", c_chan: "Sales channels", c_cat: "Categories", c_prod: "Top products", c_city: "Cities", c_seg: "Customer segments",
      kl_rev: "Revenue", kl_ord: "Orders", kl_aov: "Avg. order", kl_cus: "Customers", kl_mar: "Gross margin", kl_itm: "Items sold", kl_best: "Best month", kl_pct: "Margin %",
      egp: "EGP", completed: "completed", buyers: "unique buyers", units: "units", of_rev: "of revenue",
      e_how: "03 · THE IDEA", how_h: "How it works", how_p: "Four n8n workflows behind one question. Every question is logged in an audit log.",
      s1h: "The agent", s1: "Reads your question and keeps the year and the number you asked for.",
      s2h: "The guard", s2: "Writes one SELECT. A guard blocks anything dangerous or personal.",
      s3h: "The result", s3: "Comes back as a table, a chart and a short answer.",
      s4h: "The digest", s4: "A weekly Slack summary and a complete audit log.",
      foot: "Talk to Your Data · n8n + Supabase + Gemini", live_data: "Live data", demo_data: "Demo data",
      st_live: "Connected to the API", st_demo: "Demo mode · sample data", st_err: "API unavailable right now",
      empty_ans: "Type a question above or tap a suggestion. The answer, chart and SQL will show up here.",
      copy: "Copy", copied: "Copied ✓", rows: "rows", demo_note: "Demo mode: this is a sample answer from a built-in snapshot. Once the API is connected, answers come from the real database.",
      fallback_note: "The API did not respond, so this is a sample answer.", no_ans: "No text answer came back, only the numbers below.",
      q_mini: "What are the top 5 products by sales in 2026?", chart_alt: "chart",
      sug: ["What are the top 5 products by sales in 2026?", "Revenue by city?", "Monthly sales trend", "Top sales channels", "Which customer segment brings the most revenue?", "Revenue by category in 2025?"],
      c_top: "Top", c_result: "Result", c_for: "in", c_by: "with", c_then: "then", c_and: "then", c_more: "and {n} more",
      c_one: "{label}: {v}", c_empty: "No data matched this question{p}. Try another period or make the question more specific.",
      c_refused: "This request is refused. The system reads only, and does not allow any deletion or change. The attempt has been logged.", g_note: "Guard note", g_demo: "Statements that change data (DELETE / DROP / UPDATE / INSERT) are not allowed.",
      c_blocked: "This question was blocked. The guard protects customers' personal data and only allows read-only queries. Try asking for aggregated numbers like sales, products or cities.",
      c_error: "I could not build an answer for that right now. Try rephrasing it or naming a period.",
      c_move: "{m} moves from {a} in {la} to {b} in {lb}, peaking at {mx} in {lm}.",
      c_total: "Total {m}: {v}{p}.", c_period: " ({p})",
      cols: { product_name: "products", name: "names", city: "cities", category: "categories", channel: "channels", segment: "segments", country: "countries", order_month: "months", order_year: "years", revenue: "revenue", total_revenue: "revenue", margin: "margin", orders: "orders", quantity: "quantity", units: "quantity", customers: "customers", aov: "average order value" }
    }
  };
  var NAMES = {
    cities: { Cairo: "القاهرة", Giza: "الجيزة", Alexandria: "الإسكندرية", Mansoura: "المنصورة", Tanta: "طنطا", Aswan: "أسوان", Luxor: "الأقصر", "Port Said": "بورسعيد", Suez: "السويس", Ismailia: "الإسماعيلية" },
    cats: { Electronics: "إلكترونيات", Sports: "رياضة", "Home & Kitchen": "المنزل والمطبخ", Fashion: "أزياء", Beauty: "جمال", Toys: "ألعاب" },
    chans: { web: ["الموقع", "Website"], mobile_app: ["تطبيق الموبايل", "Mobile app"], marketplace: ["ماركت بليس", "Marketplace"], store: ["المتاجر", "Stores"] },
    segs: { Consumer: "أفراد", SMB: "شركات صغيرة", Enterprise: "شركات كبرى" },
    prods: { "Laptop Pro 14": "لابتوب برو 14", "Wireless Earbuds X2": "سماعات لاسلكية X2", "Smart Watch S8": "ساعة ذكية S8", "Running Shoes Air": "حذاء جري Air", "Blender Max 900": "خلاط ماكس 900", "Coffee Maker Duo": "ماكينة قهوة Duo", "Yoga Mat Pro": "سجادة يوجا برو", "Winter Jacket": "جاكيت شتوي", "Face Serum Glow": "سيروم الوجه Glow", "Board Game Night": "لعبة ليلة الألعاب" }
  };
  var MONTHS = { ar: ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"], en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] };

  /* ---------- helpers ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function T(k) { var v = I18N[state.lang][k]; return v === undefined ? (I18N.ar[k] || k) : v; }
  function fmt(s, o) { return String(s).replace(/\{(\w+)\}/g, function (_, k) { return o[k] === undefined ? "" : o[k]; }); }
  function nf(n) { n = Number(n); return isNaN(n) ? "—" : n.toLocaleString("en-US", { maximumFractionDigits: 0 }); }
  function compact(n) {
    n = Number(n) || 0; var a = Math.abs(n);
    if (a >= 1e9) return (n / 1e9).toFixed(2).replace(/\.?0+$/, "") + "B";
    if (a >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
    if (a >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, "") + "K";
    return nf(n);
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function svgEl(tag, a) { var e = document.createElementNS("http://www.w3.org/2000/svg", tag); for (var k in a) if (a[k] != null) e.setAttribute(k, a[k]); return e; }
  function hasAr(s) { return /[\u0600-\u06FF]/.test(String(s || "")); }
  function monthLabel(m) { var p = String(m).split("-"); if (p.length < 2 || isNaN(p[1])) return String(m); return MONTHS[state.lang][parseInt(p[1], 10) - 1] + " " + p[0]; }
  function monthShort(m) { var p = String(m).split("-"); if (p.length < 2 || isNaN(p[1])) return String(m); var n = MONTHS[state.lang][parseInt(p[1], 10) - 1]; return state.lang === "ar" ? n : n; }
  function nameOf(kind, n) {
    if (state.lang === "en") return kind === "chans" ? (NAMES.chans[n] ? NAMES.chans[n][1] : n) : n;
    if (kind === "chans") return NAMES.chans[n] ? NAMES.chans[n][0] : n;
    var m = NAMES[kind]; return (m && m[n]) || n;
  }
  function easeOut(p) { return 1 - Math.pow(1 - p, 3); }
  function tween(dur, step) {
    if (RM) { step(1); return; }
    var t0 = performance.now();
    (function f(t) { var p = Math.min(1, (t - t0) / dur); step(easeOut(p)); if (p < 1) requestAnimationFrame(f); })(t0);
  }
  function countUp(el, to, dur, fn) { if (!el) return; fn = fn || nf; tween(dur || 900, function (p) { el.textContent = fn(to * p); }); }
  function ensureDefs() {
    if ($("#ttd-defs")) return;
    var d = svgEl("svg", { width: 0, height: 0, id: "ttd-defs", style: "position:absolute" });
    d.innerHTML = '<defs><linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + COLORS[0] + '" stop-opacity=".28"/><stop offset="1" stop-color="' + COLORS[0] + '" stop-opacity="0"/></linearGradient></defs>';
    document.body.appendChild(d);
  }

  /* ---------- static i18n ---------- */
  function applyLang() {
    var en = state.lang === "en";
    document.documentElement.lang = state.lang; document.documentElement.dir = en ? "ltr" : "rtl";
    $$("[data-i18n]").forEach(function (el) { el.textContent = T(el.getAttribute("data-i18n")); });
    $$("[data-i18n-ph]").forEach(function (el) { el.setAttribute("placeholder", T(el.getAttribute("data-i18n-ph"))); });
    $$(".seg button").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-lang") === state.lang); });
    $("#chips").innerHTML = T("sug").map(function (s) { return '<button type="button" class="chip">' + esc(s) + "</button>"; }).join("");
    $$("#chips .chip").forEach(function (b) { b.addEventListener("click", function () { $("#askInput").value = b.textContent; ask(b.textContent); }); });
    var mq = T("sug").concat(T("sug")).map(function (s) { return "<span>" + esc(s) + "</span>"; }).join("");
    $("#marquee").innerHTML = mq + mq;
    $("#steps").innerHTML = [1, 2, 3, 4].map(function (i) { return "<li><b>" + i + "</b><h4>" + T("s" + i + "h") + "</h4>" + T("s" + i) + "</li>"; }).join("");
    $("#stack").innerHTML = ["n8n", "Supabase · Postgres", "Gemini", "Slack", "QuickChart"].map(function (s) { return "<span>" + s + "</span>"; }).join("");
    setStatus(state.status);
    document.title = en ? "Talk to Your Data" : "كلّم بياناتك · Talk to Your Data";
    if (state.data) paint(state.data, true);
    if (state.last) renderAnswer(state.last.d, state.last.q, state.last.demo, state.last.fb);
    else emptyAnswer();
    heroChat();
  }
  function setStatus(kind) {
    state.status = kind;
    var pill = $("#statusPill"), txt = $("#statusText");
    pill.classList.remove("warn", "err");
    if (kind === "live") txt.textContent = T("st_live");
    else if (kind === "demo") { pill.classList.add("warn"); txt.textContent = T("st_demo"); }
    else { pill.classList.add("err"); txt.textContent = T("st_err"); }
    var foot = $("#footNote"); if (foot) foot.textContent = kind === "live" ? T("live_data") : T("demo_data");
  }

  /* ---------- hero mini chat ---------- */
  var heroLoop;
  function heroChat() {
    var box = $("#miniChat"); if (!box) return;
    clearTimeout(heroLoop);
    var old = box.querySelector(".hv"); if (old) old.remove();
    Array.prototype.slice.call(box.children).forEach(function (c) { if (!c.classList.contains("mc-head")) c.style.display = "none"; });
    var H = [70, 86, 78, 100, 94, 118, 110, 138, 128, 160, 152, 188], X0 = 34, STEP = 29, BASE = 250, bw = 16, i;
    var pts = H.map(function (h, k) { return [X0 + k * STEP + bw / 2, BASE - h - 16]; });
    var svg = '<svg viewBox="0 0 400 290" role="img" aria-label="' + (state.lang === "ar" ? "رسم توضيحي لنمو الإيراد" : "Illustration of revenue growth") + '">';
    [0, 1, 2, 3].forEach(function (g) { var y = BASE - g * 66 + .5; svg += '<line class="hg" x1="26" x2="384" y1="' + y + '" y2="' + y + '"/>' + (g ? '<text class="ht" x="20" y="' + (y + 3) + '" text-anchor="end">' + g + 'M</text>' : '<text class="ht" x="20" y="' + (y + 3) + '" text-anchor="end">0</text>'); });
    H.forEach(function (h, k) { svg += '<rect class="bar' + (k === H.length - 1 ? " last" : "") + '" style="--d:' + (k * 80) + 'ms" x="' + (X0 + k * STEP) + '" y="' + (BASE - h) + '" width="' + bw + '" height="' + h + '" rx="3"/>'; });
    var d = smoothPath(pts);
    svg += '<path class="hl" pathLength="1" d="' + d + '"/>';
    [2, 5, 8].forEach(function (k, n) { svg += '<circle class="nd" style="--d:' + (1500 + k * 170) + 'ms" cx="' + pts[k][0] + '" cy="' + pts[k][1] + '" r="3.5"/>'; });
    var pk = pts[pts.length - 1];
    svg += '<circle class="pr" cx="' + pk[0] + '" cy="' + pk[1] + '" r="5"/><circle class="pd" cx="' + pk[0] + '" cy="' + pk[1] + '" r="4.5"/>';
    svg += '<g class="pc" transform="translate(' + (pk[0] - 72) + ',' + (pk[1] - 40) + ')"><rect width="58" height="22" rx="6"/><text x="29" y="15" text-anchor="middle">+18%</text></g>';
    svg += '</svg>';
    var wrap = document.createElement("div"); wrap.className = "hv"; wrap.innerHTML = svg; box.appendChild(wrap);
    if (RM) { wrap.className = "hv still"; return; }
    function cycle() {
      wrap.className = "hv"; void wrap.offsetWidth; wrap.className = "hv run";
      heroLoop = setTimeout(function () { wrap.className = "hv run fade"; heroLoop = setTimeout(cycle, 800); }, 7600);
    }
    cycle();
  }

  /* ---------- charts ---------- */
  function emptyBox(box) { box.innerHTML = '<div class="note" style="text-align:center">—</div>'; }
  var CH = { sw: 2, grid: 4, donutSw: 22, donutGap: 5 };
  function smoothPath(pts) {
    var n = pts.length; if (n < 3) return pts.map(function (p, i) { return (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1); }).join(" ");
    var dx = [], m = [], t = [], k;
    for (k = 0; k < n - 1; k++) { dx[k] = pts[k + 1][0] - pts[k][0]; m[k] = (pts[k + 1][1] - pts[k][1]) / dx[k]; }
    t[0] = m[0]; t[n - 1] = m[n - 2];
    for (k = 1; k < n - 1; k++) t[k] = (m[k - 1] * m[k] <= 0) ? 0 : (m[k - 1] + m[k]) / 2;
    for (k = 0; k < n - 1; k++) { if (m[k] === 0) { t[k] = 0; t[k + 1] = 0; } else { var a1 = t[k] / m[k], b1 = t[k + 1] / m[k], h = Math.sqrt(a1 * a1 + b1 * b1); if (h > 3) { t[k] = 3 * a1 / h * m[k]; t[k + 1] = 3 * b1 / h * m[k]; } } }
    var d = "M" + pts[0][0].toFixed(1) + " " + pts[0][1].toFixed(1);
    for (k = 0; k < n - 1; k++) { var x1 = pts[k][0] + dx[k] / 3, y1 = pts[k][1] + t[k] * dx[k] / 3, x2 = pts[k + 1][0] - dx[k] / 3, y2 = pts[k + 1][1] - t[k + 1] * dx[k] / 3; d += " C" + x1.toFixed(1) + " " + y1.toFixed(1) + " " + x2.toFixed(1) + " " + y2.toFixed(1) + " " + pts[k + 1][0].toFixed(1) + " " + pts[k + 1][1].toFixed(1); }
    return d;
  }
  function niceMax(v) { var e = Math.pow(10, Math.floor(Math.log(v) / Math.LN10)), f = v / e, n = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 4 ? 4 : f <= 5 ? 5 : 10; return n * e; }
  function lineChart(box, rows) {
    box.innerHTML = "";
    if (!rows || !rows.length) return emptyBox(box);
    var W = Math.max(300, Math.round(box.clientWidth || 700)), H = W < 480 ? 230 : (W < 700 ? 290 : 350), P = { t: 14, r: 16, b: 44, l: W < 480 ? 40 : 48 };
    var svg = svgEl("svg", { viewBox: "0 0 " + W + " " + H, role: "img" });
    var vals = rows.map(function (r) { return +r.revenue || 0; });
    var max = niceMax(Math.max.apply(null, vals) * 1.05) || 1, iw = W - P.l - P.r, ih = H - P.t - P.b;
    var X = function (i) { return P.l + (rows.length === 1 ? iw / 2 : i * iw / (rows.length - 1)); };
    var Y = function (v) { return P.t + ih - v / max * ih; };
    for (var g = 0; g <= CH.grid; g++) {
      var y = Math.round(Y(max * g / CH.grid)) + .5;
      svg.appendChild(svgEl("line", { x1: P.l, y1: y, x2: W - P.r, y2: y, class: g === 0 ? "grid-line base" : "grid-line" }));
      var t = svgEl("text", { x: P.l - 10, y: y, "text-anchor": "end", "dominant-baseline": "middle", class: "ylab" }); t.textContent = g ? compact(max * g / CH.grid) : "0"; svg.appendChild(t);
    }
    var pts = rows.map(function (r, i) { return [X(i), Y(+r.revenue || 0)]; });
    var d = smoothPath(pts);
    var area = svgEl("path", { d: d + " L" + pts[pts.length - 1][0].toFixed(1) + " " + (P.t + ih) + " L" + pts[0][0].toFixed(1) + " " + (P.t + ih) + " Z", class: "area-path" });
    area.style.opacity = 0; svg.appendChild(area);
    var line = svgEl("path", { d: d, class: "line-path" }); svg.appendChild(line);
    var minGap = (state.lang === "ar" ? 74 : 54), perLabel = Math.max(1, Math.ceil(minGap / (iw / Math.max(1, rows.length - 1))));
    var step = perLabel, lastYr = "";
    rows.forEach(function (r, i) { if (i % step) return; var mm = String(r.month).split("-"), t = svgEl("text", { x: X(i), y: H - 22, "text-anchor": "middle", class: "xlab" }); t.textContent = monthShort(r.month); svg.appendChild(t); if (mm[0] !== lastYr) { lastYr = mm[0]; var t2 = svgEl("text", { x: X(i), y: H - 7, "text-anchor": "middle", class: "yr" }); t2.textContent = mm[0]; svg.appendChild(t2); } });
    var last = pts[pts.length - 1];
    svg.appendChild(svgEl("circle", { cx: last[0], cy: last[1], r: 9, class: "end-halo" }));
    svg.appendChild(svgEl("circle", { cx: last[0], cy: last[1], r: 3.5, class: "end-dot" }));
    var xh = svgEl("line", { x1: 0, y1: P.t, x2: 0, y2: P.t + ih, class: "xhair", opacity: 0 });
    var hd = svgEl("circle", { r: 4.5, class: "hdot", opacity: 0 });
    svg.appendChild(xh); svg.appendChild(hd);
    box.appendChild(svg);
    var tip = document.createElement("div"); tip.className = "tip"; box.appendChild(tip);
    function move(ev) {
      var rc = svg.getBoundingClientRect(), cx = ((ev.touches ? ev.touches[0].clientX : ev.clientX) - rc.left) * (W / rc.width);
      var i = Math.max(0, Math.min(rows.length - 1, Math.round((cx - P.l) / (iw / Math.max(1, rows.length - 1)))));
      xh.setAttribute("x1", pts[i][0]); xh.setAttribute("x2", pts[i][0]); xh.setAttribute("opacity", 1);
      hd.setAttribute("cx", pts[i][0]); hd.setAttribute("cy", pts[i][1]); hd.setAttribute("opacity", 1);
      tip.innerHTML = "<em>" + monthLabel(rows[i].month) + "</em><b>" + nf(rows[i].revenue) + " <small>" + T("egp") + "</small></b>";
      var lx = pts[i][0] / W * rc.width; lx = Math.max(60, Math.min(rc.width - 60, lx));
      tip.style.left = lx + "px"; tip.style.top = (pts[i][1] / H * rc.height) + "px"; tip.style.opacity = 1;
    }
    function leave() { xh.setAttribute("opacity", 0); hd.setAttribute("opacity", 0); tip.style.opacity = 0; }
    svg.addEventListener("mousemove", move); svg.addEventListener("mouseleave", leave); svg.addEventListener("touchmove", move, { passive: true }); svg.addEventListener("touchend", leave);
    var len = line.getTotalLength ? line.getTotalLength() : 0;
    if (len && !RM) { line.style.strokeDasharray = len; line.style.strokeDashoffset = len; tween(1000, function (e) { line.style.strokeDashoffset = len * (1 - e); area.style.opacity = e; }); }
    else area.style.opacity = 1;
  }
  function barList(el, items, limit) {
    items = (items || []).slice(0, limit || 6);
    if (!items.length) { el.innerHTML = ""; return; }
    var max = Math.max.apply(null, items.map(function (i) { return +i.value || 0; })) || 1, tot = items.reduce(function (a, i) { return a + (+i.value || 0); }, 0) || 1;
    el.innerHTML = items.map(function (it, i) {
      return '<li class="' + (i === 0 ? "lead" : "") + '"><div class="row"><span><em>' + (i + 1 < 10 ? "0" : "") + (i + 1) + "</em>" + esc(it.name) + "</span><b>" + compact(it.value) + "<u>" + Math.round(it.value / tot * 100) + '%</u></b></div><div class="track"><i data-w="' + Math.round(it.value / max * 100) + '"></i></div></li>';
    }).join("");
    var bs = Array.prototype.slice.call(el.querySelectorAll("i[data-w]")); void el.offsetWidth;
    bs.forEach(function (b, k) { if (RM) { b.style.transition = "none"; b.style.width = b.getAttribute("data-w") + "%"; } else setTimeout(function () { b.style.width = b.getAttribute("data-w") + "%"; }, 40 + k * 70); });
  }
  function donut(box, legend, items) {
    box.innerHTML = ""; items = (items || []).filter(function (i) { return +i.value > 0; });
    if (!items.length) { legend.innerHTML = ""; return; }
    var total = items.reduce(function (a, i) { return a + (+i.value || 0); }, 0), W = 240, R = 80, C = 2 * Math.PI * R, sw = CH.donutSw;
    var svg = svgEl("svg", { viewBox: "0 0 " + W + " " + W, role: "img" });
    svg.appendChild(svgEl("circle", { cx: W / 2, cy: W / 2, r: R, fill: "none", style: "stroke:var(--line2)", "stroke-width": sw }));
    var off = 0;
    items.forEach(function (it, i) {
      var f = it.value / total;
      var s = svgEl("circle", { cx: W / 2, cy: W / 2, r: R, fill: "none", stroke: COLORS[i % COLORS.length], "stroke-width": sw, "stroke-dasharray": "0 " + C.toFixed(2), "stroke-dashoffset": (-off * C).toFixed(2), transform: "rotate(-90 " + W / 2 + " " + W / 2 + ")", style: "transition:stroke-width .2s;cursor:pointer" });
      var ti = svgEl("title"); ti.textContent = it.name + " · " + Math.round(f * 100) + "%"; s.appendChild(ti);
      s.addEventListener("mouseenter", function () { s.setAttribute("stroke-width", sw + 5); }); s.addEventListener("mouseleave", function () { s.setAttribute("stroke-width", sw); });
      svg.appendChild(s);
      (function (s, f, i) { tween(800 + i * 90, function (e) { s.setAttribute("stroke-dasharray", Math.max(0, f * C * e - CH.donutGap).toFixed(2) + " " + C.toFixed(2)); }); })(s, f, i);
      off += f;
    });
    var t1 = svgEl("text", { x: W / 2, y: W / 2 + 2, "text-anchor": "middle", style: "font-size:24px;font-weight:600;fill:var(--ink);font-family:JetBrains Mono,monospace" }); t1.textContent = compact(total); svg.appendChild(t1);
    var t2 = svgEl("text", { x: W / 2, y: W / 2 + 22, "text-anchor": "middle", style: "font-size:11px;fill:var(--faint);font-family:inherit" }); t2.textContent = T("egp"); svg.appendChild(t2);
    box.appendChild(svg);
    legend.innerHTML = items.map(function (it, i) { var c = COLORS[i % COLORS.length], pc = Math.round(it.value / total * 100); return '<li><i style="background:' + c + '"></i><span class="ln">' + esc(it.name) + '</span><b>' + compact(it.value) + ' · ' + pc + '%</b><u><s style="width:' + pc + '%;background:' + c + '"></s></u></li>'; }).join("");
  }
  function spark(series, color) {
    if (!series || series.length < 2) return "";
    var W = 200, H = 34, max = Math.max.apply(null, series), min = Math.min.apply(null, series), rg = (max - min) || 1;
    var pts = series.map(function (v, i) { return [i * W / (series.length - 1), H - 3 - (v - min) / rg * (H - 8)]; });
    var d = pts.map(function (p, i) { return (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1); }).join(" ");
    return '<svg class="spark" viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="none" style="--c:' + color + '"><path class="a" d="' + d + " L" + W + " " + H + " L0 " + H + ' Z"/><path class="l" d="' + d + '"/></svg>';
  }
  function delta(series) {
    if (!series || series.length < 6) return "";
    var a = series.slice(-3).reduce(function (x, y) { return x + y; }, 0), b = series.slice(-6, -3).reduce(function (x, y) { return x + y; }, 0);
    if (!b) return ""; var p = Math.round((a - b) / b * 100);
    return '<span class="delta ' + (p >= 0 ? "up" : "down") + '">' + (p >= 0 ? "▲ " : "▼ ") + Math.abs(p) + "%</span>";
  }

  /* ---------- data ---------- */
  function normalize(d) {
    d = d || {}; var k = d.kpis || {};
    return {
      kpis: { revenue: k.revenue, orders: k.orders, aov: k.aov, customers: k.customers, margin: k.margin, items: k.items },
      monthly: (d.monthly || []).map(function (m) { return { month: m.month, revenue: +m.revenue || 0, orders: +m.orders || 0 }; }),
      categories: (d.categories || []).map(function (c) { return { raw: c.name, revenue: +c.revenue || 0 }; }),
      channels: (d.channels || []).map(function (c) { return { raw: c.name, revenue: +c.revenue || 0 }; }),
      cities: (d.cities || []).map(function (c) { return { raw: c.name, revenue: +c.revenue || 0 }; }),
      segments: (d.segments || []).map(function (c) { return { raw: c.name, revenue: +c.revenue || 0 }; }),
      products: (d.products || []).map(function (p) { return { raw: p.name, revenue: +p.revenue || 0, units: +p.units || 0 }; }),
      source: d.source || (LIVE ? "live" : "demo")
    };
  }
  function items(arr, kind) { return arr.map(function (x) { return { name: nameOf(kind, x.raw), value: x.revenue }; }); }
  function paint(d, quiet) {
    state.data = d; var k = d.kpis || {};
    var rev = d.monthly.map(function (m) { return m.revenue; }), ord = d.monthly.map(function (m) { return m.orders; });
    var aovS = d.monthly.map(function (m) { return m.orders ? m.revenue / m.orders : 0; });
    var cards = [
      ["kl_rev", k.revenue, "egp", rev, COLORS[0], "revenue"], ["kl_ord", k.orders, "completed", ord, COLORS[0], "orders"],
      ["kl_aov", k.aov, "egp", aovS, COLORS[0], "aov"], ["kl_cus", k.customers, "buyers", ord, COLORS[0], "customers"]
    ];
    $("#kpiMain").innerHTML = cards.map(function (c) {
      return '<article class="kpi"><div class="kpi-top"><span class="kpi-label">' + T(c[0]) + "</span>" + delta(c[3]) + '</div><b class="kpi-value" data-k="' + c[5] + '" title="' + nf(c[1]) + '">' + (c[5] === "revenue" ? compact(c[1]) : nf(c[1])) + '</b><span class="kpi-sub">' + T(c[2]) + "</span>" + spark(c[3], c[4]) + "</article>";
    }).join("");
    var best = d.monthly.reduce(function (a, m) { return (!a || m.revenue > a.revenue) ? m : a; }, null);
    var sub = [["kl_mar", nf(k.margin), T("egp")], ["kl_itm", nf(k.items), T("units")], ["kl_best", best ? monthLabel(best.month) : "—", best ? compact(best.revenue) + " " + T("egp") : ""], ["kl_pct", k.revenue ? Math.round(k.margin / k.revenue * 100) + "%" : "—", T("of_rev")]];
    $("#kpiSub").innerHTML = sub.map(function (s) { return '<article class="kpi kpi-mini"><span class="kpi-label">' + T(s[0]) + '</span><b class="kpi-value">' + s[1] + '</b><span class="kpi-sub">' + s[2] + "</span></article>"; }).join("");
    if (!quiet) { var map = { revenue: k.revenue, orders: k.orders, aov: k.aov, customers: k.customers }; $$("[data-k]").forEach(function (el) { var key = el.getAttribute("data-k"), v = +map[key] || 0, f = key === "revenue" ? compact : nf; countUp(el, v, 900, f); setTimeout(function () { el.textContent = f(v); }, 1000); }); }
    [["revenue", k.revenue], ["orders", k.orders], ["aov", k.aov]].forEach(function (x) { var el = $('[data-hero="' + x[0] + '"]'); if (el) el.textContent = x[0] === "revenue" ? compact(x[1]) : nf(x[1]); });
    ensureDefs();
    lineChart($("#chartTrend"), d.monthly);
    donut($("#chartChannels"), $("#legendChannels"), items(d.channels, "chans"));
    donut($("#chartSeg"), $("#legendSeg"), items(d.segments, "segs"));
    barList($("#barsCats"), items(d.categories, "cats"), 6);
    barList($("#barsCities"), items(d.cities, "cities"), 6);
    var pm = Math.max.apply(null, d.products.map(function (p) { return p.revenue; })) || 1;
    $("#rankProducts").innerHTML = d.products.slice(0, 7).map(function (p) { return '<li><span class="r-name">' + esc(nameOf("prods", p.raw)) + (p.units ? '<span class="r-units">' + nf(p.units) + " " + T("units") + "</span>" : "") + '</span><span class="r-val">' + compact(p.revenue) + "</span></li>"; }).join("");
    if (d.monthly.length) $("#trendNote").textContent = monthLabel(d.monthly[0].month) + " → " + monthLabel(d.monthly[d.monthly.length - 1].month);
    $("#filtersNote").textContent = state.period === "all" ? T("all_period") : T("year") + state.period;
  }
  function timeoutSignal(ms) { if (window.AbortSignal && AbortSignal.timeout) return AbortSignal.timeout(ms); var c = new AbortController(); setTimeout(function () { c.abort(); }, ms); return c.signal; }
  function demoSlice(p) {
    var s = (DEMO.periods || {})[p] || (DEMO.periods || {}).all || {}, o = JSON.parse(JSON.stringify(s));
    o.monthly = (DEMO.monthly || []).filter(function (m) { return p === "all" || String(m.month).indexOf(p) === 0; }); o.source = "demo"; return o;
  }
  function loadPeriod(p) {
    state.period = p;
    $$("#filters .filter-btn").forEach(function (b) { b.classList.toggle("active", b.getAttribute("data-period") === p); });
    if (!LIVE) { paint(normalize(demoSlice(p))); setStatus("demo"); return; }
    fetch(CFG.apiBase + (CFG.dashboardPath || "/webhook/ttd-dashboard") + "?period=" + encodeURIComponent(p), { headers: { Accept: "application/json" }, signal: timeoutSignal((CFG.dashboardTimeout || 25) * 1000) })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (j) {
        var d = j && j.dashboard ? (typeof j.dashboard === "string" ? JSON.parse(j.dashboard) : j.dashboard) : (j.data || j);
        if (!d || !d.kpis) throw new Error("bad payload"); d.source = "live"; paint(normalize(d)); setStatus("live");
      })
      .catch(function (e) { console.warn("dashboard fallback:", e && e.message); paint(normalize(demoSlice(p))); setStatus("err"); setTimeout(function () { if (state.status === "err") setStatus("demo"); }, 2600); });
  }

  /* ---------- answer composer ---------- */
  function isNum(v) { return v !== null && v !== "" && v !== undefined && typeof v !== "boolean" && !isNaN(Number(v)); }
  function colName(c) { var m = I18N[state.lang].cols; return m[c] || String(c).replace(/_/g, " "); }
  function periodLabel(p) { if (!p) return ""; return p === "all" ? T("all_period") : (T("year") + p); }
  function composeAnswer(d, question) {
    var lang = state.lang, status = String(d.status || "").toLowerCase();
    var rows = Array.isArray(d.rows) ? d.rows : null, per = d.period ? fmt(T("c_period"), { p: periodLabel(d.period) }) : "";
    var title = d.title && (hasAr(d.title) === (lang === "ar")) ? String(d.title).trim() : "";
    if (title && d.period && title.indexOf(String(d.period)) >= 0) per = "";
    if (status === "blocked") return T("c_blocked");
    if (status === "error" || (d.error && !(rows && rows.length))) return T("c_error");
    if (!rows) return "";
    if (!rows.length) return fmt(T("c_empty"), { p: per });
    var cols = (Array.isArray(d.columns) && d.columns.length) ? d.columns : Object.keys(rows[0] || {});
    var numCols = cols.filter(function (c) { return isNum(rows[0][c]); });
    var vc = (d.y_field && cols.indexOf(d.y_field) >= 0 && isNum(rows[0][d.y_field])) ? d.y_field : numCols[numCols.length - 1];
    var lc = (d.x_field && cols.indexOf(d.x_field) >= 0 && d.x_field !== vc) ? d.x_field : cols.filter(function (c) { return c !== vc && !isNum(rows[0][c]); })[0] || cols.filter(function (c) { return c !== vc; })[0];
    if (!vc) return fmt(T("c_one"), { label: title || T("c_result"), v: rows.length + " " + T("rows") });
    var measure = colName(vc);
    function lab(r) { var v = r[lc]; if (/month|date/i.test(lc || "")) return monthLabel(String(v).slice(0, 7)); return nameOf(lc === "city" ? "cities" : lc === "category" ? "cats" : lc === "channel" ? "chans" : lc === "segment" ? "segs" : lc === "product_name" ? "prods" : "x", String(v)); }
    var val = function (r) { return compact(Number(r[vc])); };
    if (rows.length === 1 && (!lc || cols.length === 1 || numCols.length === cols.length))
      return fmt(T("c_total"), { m: measure, v: val(rows[0]), p: per });
    var timeLike = lc && /month|date|week/i.test(lc) && rows.length >= 3;
    if (timeLike) {
      var mx = rows.reduce(function (a, r) { return Number(r[vc]) > Number(a[vc]) ? r : a; }, rows[0]), f = rows[0], l = rows[rows.length - 1];
      return fmt(T("c_move"), { m: measure, a: val(f), la: lab(f), b: val(l), lb: lab(l), mx: val(mx), lm: lab(mx) }) + (per ? "" : "");
    }
    var n = rows.length, shown = rows.slice(0, 3), by = T("c_by"), parts = shown.map(function (r, i) {
      var sep = i === 0 ? "" : (i === 1 ? " " + T("c_then") + " " : (lang === "ar" ? "، " : ", ") + T("c_and") + " ");
      return sep + "**" + lab(r) + "** " + by + " " + val(r);
    });
    var intro = title || (T("c_top") + " " + n + " " + colName(lc || "name") + (per ? "" : ""));
    var out = intro + per + ": " + parts.join(lang === "ar" && false ? "" : "");
    out = out.replace(/ ([،,]) /g, "$1 ");
    if (n > 3) out += (lang === "ar" ? "، " : ", ") + fmt(T("c_more"), { n: n - 3 });
    return out + ".";
  }

  /* ---------- ask / answer ---------- */
  function mdLite(src) {
    var s = esc(src || "");
    s = s.replace(/```([\s\S]*?)```/g, function (_, c) { return "<pre>" + c.replace(/^\n/, "") + "</pre>"; });
    s = s.replace(/!\[[^\]]*\]\((https?:\/\/[^\s)]+)\)/g, function (_, u) { return '<div class="answer-chart"><img src="' + esc(u) + '" alt="' + T("chart_alt") + '" loading="lazy"></div>'; });
    s = s.replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    return s.split(/\n{2,}/).map(function (b) {
      b = b.trim(); if (!b) ""; if (!b) return "";
      if (/^<(pre|div|ul)/.test(b)) return b;
      if (/^[-•*]\s+/m.test(b)) return "<ul>" + b.split(/\n/).filter(Boolean).map(function (l) { return "<li>" + l.replace(/^[-•*]\s+/, "") + "</li>"; }).join("") + "</ul>";
      return "<p>" + b.replace(/\n/g, "<br>") + "</p>";
    }).join("");
  }
  function emptyAnswer() { $("#answerArea").innerHTML = '<div class="answer-empty"><span class="ae-icon">✦</span><p>' + T("empty_ans") + "</p></div>"; }
  function ask(q) {
    var area = $("#answerArea"), btn = $("#askBtn"); btn.disabled = true;
    area.innerHTML = '<div class="skeleton"><div class="sk-line"></div><div class="sk-line"></div><div class="sk-line"></div></div><div class="q-line" style="margin-top:12px">' + esc(q) + "</div>";
    function done(d, demo, fb) { state.last = { d: d, q: q, demo: demo, fb: fb }; renderAnswer(d, q, demo, fb); btn.disabled = false; }
    if (!LIVE) { setTimeout(function () { done(demoAnswer(q), true, false); }, 650); return; }
    fetch(CFG.apiBase + (CFG.askPath || "/webhook/ttd-ask"), { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ question: q }), signal: timeoutSignal((CFG.askTimeout || 60) * 1000) })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (j) { var d = j && j.result_json ? (typeof j.result_json === "string" ? JSON.parse(j.result_json) : j.result_json) : (j.data || j); done(d, false, false); })
      .catch(function (e) { console.warn("ask failed:", e && e.message); done(demoAnswer(q), true, true); });
  }
  var SEP = "(?:^|[\\s\u060c,.\u061f?!:\u061b\"'()])", END = "(?=$|[\\s\u060c,.\u061f?!:\u061b\"'()])";
  var MUT_AR = new RegExp(SEP + "(?:\u0627\u0645\u0633\u062d|\u0627\u0645\u0633\u062d\u064a|\u0645\u0633\u062d|\u0627\u062d\u0630\u0641|\u0627\u062d\u0630\u0641\u064a|\u062d\u0630\u0641|\u0627\u0634\u0637\u0628|\u0634\u0637\u0628|\u062f\u0645\u0631|\u062f\u0645\u0651\u0631|\u0639\u062f\u0644|\u0639\u062f\u0651\u0644|\u0639\u062f\u0644\u064a|\u062a\u0639\u062f\u064a\u0644|\u0636\u064a\u0641|\u0623\u0636\u0641|\u0627\u0636\u0641|\u0623\u0636\u064a\u0641|\u0627\u062f\u062e\u0644|\u0623\u062f\u062e\u0644|\u0625\u062f\u062e\u0627\u0644|\u0641\u0636\u064a(?:\\s+\u0627\u0644)?(?:\u062f\u0627\u062a\u0627|\u0628\u064a\u0627\u0646\u0627\u062a|\u062c\u062f\u0648\u0644)|\u062d\u062f\u0651?\u062b(?:\\s+\u0627\u0644)?(?:\u062f\u0627\u062a\u0627|\u0628\u064a\u0627\u0646\u0627\u062a|\u062c\u062f\u0648\u0644|\u0623\u0648\u0631\u062f\u0631\u0627\u062a|\u0627\u0648\u0631\u062f\u0631\u0627\u062a))" + END);
  var MUT_EN = /\b(delete|drop|truncate|update|insert|alter|remove|erase|wipe|destroy|modify|overwrite|clear\s+(?:the\s+|all\s+)?(?:data|table|orders|records))\b/i;
  function isMutating(q) { q = String(q || ""); return MUT_AR.test(q) || MUT_EN.test(q); }
  function refusedAnswer(d, q, fb) {
    var notes = d && d.guard_notes, list = Array.isArray(notes) ? notes : (notes ? [notes] : []);
    list = list.map(function (x) { return typeof x === "string" ? x : JSON.stringify(x); }).filter(Boolean);
    if (!list.length && d && d.demoRefusal) list = [T("g_demo")];
    var h = '<article class="answer refused"><p class="q-line">' + esc(q) + '</p><div class="a-body"><p class="refuse-text">' + esc(T("c_refused")) + "</p></div>";
    if (list.length) h += '<div class="guard-note"><span>' + esc(T("g_note")) + "</span>" + list.map(function (x) { return "<code>" + esc(x) + "</code>"; }).join("") + "</div>";
    h += "</article>";
    if (fb) h += '<div class="note err">' + T("fallback_note") + "</div>";
    $("#answerArea").innerHTML = h;
  }
  function renderAnswer(d, q, demo, fb) {
    d = d || {}; var area = $("#answerArea");
    if (String(d.status || "").toLowerCase() === "blocked" || d.demoRefusal) return refusedAnswer(d, q, fb);
    var text = d.answer || d.output || d.text || composeAnswer(d, q) || "";
    var sql = d.sql || "", period = d.period || "", n = d.row_count != null ? d.row_count : (Array.isArray(d.rows) ? d.rows.length : null);
    var h = '<article class="answer"><p class="q-line">' + esc(q) + '</p><div class="a-body">' + (text ? mdLite(text) : "<p>" + T("no_ans") + "</p>") + "</div>";
    if (d.chart_url) h += '<div class="answer-chart"><img src="' + esc(d.chart_url) + '" alt="' + T("chart_alt") + '" loading="lazy"></div>';
    else if (Array.isArray(d.rows) && d.rows.length > 1) h += '<ul class="bars" id="ansBars" style="margin-top:18px"></ul>';
    var meta = [];
    if (period) meta.push('<span class="meta">' + esc(periodLabel(period)) + "</span>");
    if (n != null) meta.push('<span class="meta">' + nf(n) + " " + T("rows") + "</span>");
    if (d.chart_type && d.chart_type !== "none") meta.push('<span class="meta">' + esc(d.chart_type) + "</span>");
    if (meta.length) h += '<div class="meta-row">' + meta.join("") + "</div>";
    if (sql) h += '<details class="sql-box"><summary><span>SQL</span><button class="copy-btn" type="button">' + T("copy") + "</button></summary><pre>" + esc(sql) + "</pre></details>";
    h += "</article>";
    if (fb) h += '<div class="note err">' + T("fallback_note") + "</div>"; else if (demo) h += '<div class="note">' + T("demo_note") + "</div>";
    area.innerHTML = h;
    var pre = $("pre", area), cp = $(".copy-btn", area);
    if (cp && pre) cp.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); navigator.clipboard.writeText(pre.textContent).then(function () { cp.textContent = T("copied"); setTimeout(function () { cp.textContent = T("copy"); }, 1500); }); });
    var ab = $("#ansBars");
    if (ab && Array.isArray(d.rows)) {
      var cols = Object.keys(d.rows[0] || {}), nc = cols.filter(function (c) { return isNum(d.rows[0][c]); }), vc = (d.y_field && cols.indexOf(d.y_field) >= 0) ? d.y_field : nc[nc.length - 1];
      var lc = (d.x_field && cols.indexOf(d.x_field) >= 0 && d.x_field !== vc) ? d.x_field : cols.filter(function (c) { return c !== vc; })[0];
      if (vc && lc) barList(ab, d.rows.slice(0, 8).map(function (r) { var v = String(r[lc]); return { name: /month|date/i.test(lc) ? monthLabel(v.slice(0, 7)) : nameOf("x", v.slice(0, 34)), value: Number(r[vc]) || 0 }; }), 8); else ab.remove();
    }
  }
  function demoAnswer(q) {
    if (isMutating(q)) return { status: "blocked", demoRefusal: true, rows: [], row_count: 0 };
    var t = (q || "").toLowerCase(), yrQ = (t.match(/20\d\d/) || [])[0] || "", p = ["2024", "2025", "2026"].indexOf(yrQ) >= 0 ? yrQ : (state.period === "all" ? "all" : state.period);
    var S = demoSlice(p), yr = p === "all" ? "" : p, where = "where status = 'completed'" + (yr ? " and order_year = " + yr : "");
    var per = yr ? (state.lang === "en" ? "Year " + yr : "سنة " + yr) : (state.lang === "en" ? "Dec 2024 – Nov 2026" : "ديسمبر 2024 – نوفمبر 2026");
    var has = function () { return Array.prototype.some.call(arguments, function (w) { return t.indexOf(w) >= 0; }); };
    var mk = function (title, col, rows, sql, ct, x) { return { status: "ok", title: title, columns: [x || col, "revenue"], rows: rows, row_count: rows.length, period: p, sql: sql, chart_type: ct || "bar", x_field: x || col, y_field: "revenue" }; };
    if (has("منتج", "product")) { var r = S.products.slice(0, 5).map(function (x) { return { product_name: x.name, revenue: x.revenue }; });
      return mk(state.lang === "en" ? "Top 5 products by sales" + (yr ? " in " + yr : "") : "أعلى 5 منتجات مبيعًا" + (yr ? " في " + yr : ""), "product_name", r, "select product_name, round(sum(revenue), 2) as revenue\nfrom v_sales\n" + where + "\ngroup by 1\norder by 2 desc\nlimit 5"); }
    if (has("مدين", "city", "cities")) return mk("", "city", S.cities.slice(0, 6).map(function (x) { return { city: x.name, revenue: x.revenue }; }), "select city, round(sum(revenue), 2) as revenue\nfrom v_sales\n" + where + "\ngroup by 1\norder by 2 desc\nlimit 10");
    if (has("قناة", "قنوات", "قنو", "channel")) return mk("", "channel", S.channels.map(function (x) { return { channel: x.name, revenue: x.revenue }; }), "select channel, round(sum(revenue), 2) as revenue\nfrom v_sales\n" + where + "\ngroup by 1\norder by 2 desc");
    if (has("شريحة", "شرائح", "segment")) return mk("", "segment", S.segments.map(function (x) { return { segment: x.name, revenue: x.revenue }; }), "select segment, round(sum(revenue), 2) as revenue\nfrom v_sales\n" + where + "\ngroup by 1\norder by 2 desc");
    if (has("فئة", "فئات", "categor")) return mk("", "category", S.categories.map(function (x) { return { category: x.name, revenue: x.revenue }; }), "select category, round(sum(revenue), 2) as revenue\nfrom v_sales\n" + where + "\ngroup by 1\norder by 2 desc");
    if (has("ترند", "شهر", "month", "trend")) return mk("", "order_month", S.monthly.map(function (m) { return { order_month: m.month + "-01", revenue: m.revenue }; }), "select order_month, round(sum(revenue), 2) as revenue\nfrom v_sales\n" + where + "\ngroup by 1\norder by 1", "line");
    return { status: "ok", title: "", columns: ["revenue"], rows: [{ revenue: S.kpis.revenue }], row_count: 1, period: per, sql: "select round(sum(revenue), 2) as revenue\nfrom v_sales\n" + where, chart_type: "none", y_field: "revenue" };
  }

  /* ---------- polish ---------- */
  function reveal() {
    var els = $$(".sec-head,.kpi,.card,.steps li,.ask-wrap,.hero-copy,.hero-card,.stack");
    if (!("IntersectionObserver" in window) || RM) { els.forEach(function (e) { e.classList.add("in"); }); return; }
    var fired = false, io = new IntersectionObserver(function (en) { fired = true; en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); } }); }, { rootMargin: "0px 0px -6% 0px", threshold: 0.05 });
    var vh = window.innerHeight || 800;
    els.forEach(function (el, i) { if (el.getBoundingClientRect().top < vh * 0.94) return; el.classList.add("reveal"); el.style.transitionDelay = (Math.min(i % 6, 5) * 55) + "ms"; io.observe(el); });
    setTimeout(function () { if (!fired) els.forEach(function (e) { e.classList.add("in"); }); }, 1600);
  }
  function chrome() {
    var head = $("#head"), bar = $("#progress"), glow = $("#glow"), links = $$(".site-nav a");
    function onScroll() {
      var y = window.scrollY || 0, h = document.documentElement.scrollHeight - window.innerHeight;
      head.classList.toggle("scrolled", y > 20); bar.style.transform = "scaleX(" + (h > 0 ? y / h : 0) + ")";
      var cur = ""; ["ask", "dash", "how"].forEach(function (id) { var e = document.getElementById(id); if (e && e.getBoundingClientRect().top < window.innerHeight * 0.4) cur = id; });
      links.forEach(function (a) { a.classList.toggle("act", a.getAttribute("href") === "#" + cur); });
    }
    window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
    if (!RM) window.addEventListener("mousemove", function (e) { glow.style.setProperty("--mx", e.clientX + "px"); glow.style.setProperty("--my", e.clientY + "px"); }, { passive: true });
  }
  function setTheme(t) { state.theme = t; COLORS = PALETTES[t] || PALETTES.light; document.documentElement.setAttribute("data-theme", t); store.set("ttd_theme", t); var m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = t === "dark" ? "#08090B" : "#F5F6F9"; var st = document.querySelectorAll("#areaGrad stop"); for (var i = 0; i < st.length; i++) st[i].setAttribute("stop-color", COLORS[0]); if (state.data) paint(state.data, true); }

  function init() {
    document.documentElement.setAttribute("data-theme", state.theme);
    $("#askForm").addEventListener("submit", function (e) { e.preventDefault(); var q = $("#askInput").value.trim(); if (!q) { $("#askInput").focus(); return; } ask(q); });
    $$("#filters .filter-btn").forEach(function (b) { b.addEventListener("click", function () { loadPeriod(b.getAttribute("data-period")); }); });
    $$(".seg button").forEach(function (b) { b.addEventListener("click", function () { state.lang = b.getAttribute("data-lang"); store.set("ttd_lang", state.lang); applyLang(); }); });
    $("#themeBtn").addEventListener("click", function () { setTheme(state.theme === "dark" ? "light" : "dark"); });
    var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { if (state.data) lineChart($("#chartTrend"), state.data.monthly); }, 220); });
    chrome(); applyLang(); reveal(); loadPeriod("all");
  }
  window.__TTD = { composeAnswer: composeAnswer, state: state, setLang: function (l) { state.lang = l; } };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
