/* ============ كلّم بياناتك — app.js ============ */
(function () {
  "use strict";

  var CFG = window.TTD_CONFIG || {};
  var DEMO = window.TTD_DEMO || { periods: {}, monthly: [] };
  var LIVE = !!(CFG.apiBase && CFG.apiBase.trim());
  var COLORS = ["#F5B942", "#5BE6B4", "#7C9BFF", "#C08BFF", "#FF8FA3", "#6FD3FF"];
  var state = { period: "all", lang: "ar", data: null };

  /* ---------- helpers ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function nf(n) {
    if (n === null || n === undefined || isNaN(n)) return "—";
    return Number(n).toLocaleString("en-US", { maximumFractionDigits: 0 });
  }
  function compact(n) {
    n = Number(n) || 0;
    if (Math.abs(n) >= 1e9) return (n / 1e9).toFixed(2).replace(/\.?0+$/, "") + "B";
    if (Math.abs(n) >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
    if (Math.abs(n) >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, "") + "K";
    return nf(n);
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function svgEl(tag, attrs) {
    var el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (var k in attrs) if (attrs[k] !== undefined && attrs[k] !== null) el.setAttribute(k, attrs[k]);
    return el;
  }
  var MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  function monthLabel(m) {
    var p = String(m).split("-");
    if (p.length < 2) return String(m);
    return MONTHS[parseInt(p[1], 10) - 1] + " " + p[0].slice(2);
  }
  function ensureDefs() {
    if ($("#ttd-defs")) return;
    var d = svgEl("svg", { width: 0, height: 0, id: "ttd-defs", style: "position:absolute" });
    d.innerHTML =
      "<defs>" +
      '<linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFD97A"/><stop offset="1" stop-color="#E08A1E"/></linearGradient>' +
      '<linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F5B942" stop-opacity=".55"/><stop offset="1" stop-color="#F5B942" stop-opacity="0"/></linearGradient>' +
      "</defs>";
    document.body.appendChild(d);
  }

  var RM = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function easeOut(p) { return 1 - Math.pow(1 - p, 3); }
  function tween(dur, step) {
    if (RM) { step(1); return; }
    var t0 = performance.now();
    function frame(t) {
      var p = Math.min(1, (t - t0) / dur);
      step(easeOut(p));
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  function countUp(el, to, dur) {
    if (!el) return;
    var from = 0;
    tween(dur || 900, function (p) { el.textContent = nf(from + (to - from) * p); });
  }
  function boxW(box, fallback) { return Math.max(300, Math.round(box.clientWidth || fallback)); }

  /* ---------- charts ---------- */
  function emptyBox(box, msg) {
    box.innerHTML = '<svg viewBox="0 0 660 120"><text class="empty" x="330" y="60" text-anchor="middle">' + esc(msg || "مفيش بيانات") + "</text></svg>";
  }

  function lineChart(box, rows) {
    box.innerHTML = "";
    if (!rows || !rows.length) return emptyBox(box);
    var W = boxW(box, 680), H = 270, P = { t: 18, r: 12, b: 30, l: 48 };
    var svg = svgEl("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": "الإيراد الشهري" });
    var vals = rows.map(function (r) { return +r.revenue || 0; });
    var max = Math.max.apply(null, vals) * 1.14, min = 0;
    var iw = W - P.l - P.r, ih = H - P.t - P.b;
    var X = function (i) { return P.l + (rows.length === 1 ? iw / 2 : (i * iw) / (rows.length - 1)); };
    var Y = function (v) { return P.t + ih - ((v - min) / (max - min)) * ih; };

    for (var g = 0; g <= 3; g++) {
      var yv = min + ((max - min) * g) / 3, y = Y(yv);
      svg.appendChild(svgEl("line", { x1: P.l, y1: y, x2: W - P.r, y2: y, class: "grid-line" }));
      var t = svgEl("text", { x: P.l - 8, y: y + 3.5, "text-anchor": "end" });
      t.textContent = compact(yv);
      svg.appendChild(t);
    }

    var pts = rows.map(function (r, i) { return [X(i), Y(+r.revenue || 0)]; });
    var dLine = pts.map(function (p, i) { return (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1); }).join(" ");
    svg.appendChild(svgEl("path", {
      d: dLine + " L" + pts[pts.length - 1][0].toFixed(1) + " " + (P.t + ih) + " L" + pts[0][0].toFixed(1) + " " + (P.t + ih) + " Z",
      class: "area-path"
    }));
    var line = svgEl("path", { d: dLine, class: "line-path" });
    svg.appendChild(line);

    pts.forEach(function (p, i) {
      var c = svgEl("circle", { cx: p[0], cy: p[1], r: 0, class: "dot" });
      var ti = svgEl("title");
      ti.textContent = monthLabel(rows[i].month) + " · " + nf(rows[i].revenue) + " جنيه";
      c.appendChild(ti);
      svg.appendChild(c);
      tween(700 + i * 24, function (e) { c.setAttribute("r", (3.4 * e).toFixed(2)); });
    });

    var step = Math.max(1, Math.ceil(rows.length / 8));
    rows.forEach(function (r, i) {
      if (i % step) return;
      var t = svgEl("text", { x: X(i), y: H - 8, "text-anchor": "middle" });
      t.textContent = monthLabel(r.month);
      svg.appendChild(t);
    });
    box.appendChild(svg);
    var len = line.getTotalLength ? line.getTotalLength() : 0;
    if (len) {
      line.style.strokeDasharray = len;
      line.style.strokeDashoffset = len;
      tween(950, function (e) { line.style.strokeDashoffset = len * (1 - e); });
    }
  }

  function hBars(box, items, opts) {
    opts = opts || {};
    box.innerHTML = "";
    items = (items || []).slice(0, opts.limit || 6);
    if (!items.length) return emptyBox(box);
    var rowH = opts.rowH || 34, W = boxW(box, 660), H = items.length * rowH + 6;
    var max = Math.max.apply(null, items.map(function (i) { return +i.value || 0; })) || 1;
    var svg = svgEl("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": opts.label || "" });
    var labelW = Math.min(152, Math.max(92, Math.round(W * 0.36))), barMax = W - labelW - 62;
    items.forEach(function (it, i) {
      var y = i * rowH + 6;
      var w = Math.max(4, ((+it.value || 0) / max) * barMax);
      var name = svgEl("text", { x: W - 4, y: y + 15, "text-anchor": "end", style: "direction:ltr" });
      name.textContent = it.name.length > 20 ? it.name.slice(0, 19) + "…" : it.name;
      svg.appendChild(name);
      var bar = svgEl("rect", { x: W - labelW, y: y + 4, width: 0, height: 14, rx: 7, class: "bar" });
      var ti = svgEl("title");
      ti.textContent = it.name + " · " + nf(it.value) + (opts.unit || "");
      bar.appendChild(ti);
      svg.appendChild(bar);
      (function (b, target, i) {
        tween(700 + i * 60, function (e) {
          var ww = Math.max(2, target * e);
          b.setAttribute("width", ww.toFixed(1));
          b.setAttribute("x", (W - labelW - ww).toFixed(1));
        });
      })(bar, w, i);
      var inside = w > 58;
      var val = svgEl("text", {
        x: inside ? (W - labelW - 11) : Math.max(4, W - labelW - w - 8),
        y: y + 15, "text-anchor": "end",
        style: "direction:ltr;" + (inside ? "fill:#221708;font-weight:600;font-size:11px" : "fill:#8895AC")
      });
      val.textContent = compact(it.value);
      svg.appendChild(val);
    });
    box.appendChild(svg);
  }

  function donut(box, legendEl, items) {
    box.innerHTML = "";
    items = (items || []).filter(function (i) { return +i.value > 0; });
    if (!items.length) return emptyBox(box);
    var total = items.reduce(function (a, i) { return a + (+i.value || 0); }, 0);
    var W = 240, R = 78, C = 2 * Math.PI * R, sw = 22;
    var svg = svgEl("svg", { viewBox: "0 0 " + W + " " + W, role: "img", "aria-label": "حسب قناة البيع", style: "max-width:250px;margin:0 auto;display:block" });
    svg.appendChild(svgEl("circle", { cx: W / 2, cy: W / 2, r: R, fill: "none", stroke: "rgba(255,255,255,.06)", "stroke-width": sw }));
    var off = 0;
    items.forEach(function (it, i) {
      var frac = (+it.value || 0) / total;
      var seg = svgEl("circle", {
        cx: W / 2, cy: W / 2, r: R, fill: "none",
        stroke: COLORS[i % COLORS.length], "stroke-width": sw, "stroke-linecap": "butt",
        "stroke-dasharray": "0 " + C.toFixed(2),
        "stroke-dashoffset": (-off * C).toFixed(2),
        transform: "rotate(-90 " + W / 2 + " " + W / 2 + ")"
      });
      var ti = svgEl("title");
      ti.textContent = it.name + " · " + Math.round(frac * 100) + "%";
      seg.appendChild(ti);
      svg.appendChild(seg);
      (function (s, f, i) {
        tween(760 + i * 90, function (e) {
          s.setAttribute("stroke-dasharray", Math.max(0, f * C * e - 2.5).toFixed(2) + " " + C.toFixed(2));
        });
      })(seg, frac, i);
      off += frac;
    });
    var t1 = svgEl("text", { x: W / 2, y: W / 2 - 2, "text-anchor": "middle", style: "font-size:19px;fill:#EDF1F8;font-family:Space Grotesk,monospace" });
    t1.textContent = compact(total);
    svg.appendChild(t1);
    var t2 = svgEl("text", { x: W / 2, y: W / 2 + 18, "text-anchor": "middle", style: "font-size:11px;fill:#8895AC" });
    t2.textContent = "جنيه";
    svg.appendChild(t2);
    box.appendChild(svg);

    if (legendEl) {
      legendEl.innerHTML = items.map(function (it, i) {
        return '<li><i style="background:' + COLORS[i % COLORS.length] + '"></i>' + esc(it.name) +
          " <b>" + Math.round(((+it.value || 0) / total) * 100) + "%</b></li>";
      }).join("");
    }
  }

  /* ---------- data shape ---------- */
  function chanName(c) {
    return ({ web: "الموقع", mobile_app: "تطبيق الموبايل", marketplace: "ماركت بليس", store: "المتاجر" })[c] || c;
  }
  function normalize(d) {
    d = d || {};
    var k = d.kpis || {};
    return {
      kpis: { revenue: k.revenue, orders: k.orders, aov: k.aov, customers: k.customers, margin: k.margin, items: k.items },
      monthly: (d.monthly || []).map(function (m) { return { month: m.month, revenue: +m.revenue || 0, orders: +m.orders || 0 }; }),
      categories: (d.categories || []).map(function (c) { return { name: c.name, value: +c.revenue || 0 }; }),
      channels: (d.channels || []).map(function (c) { return { name: chanName(c.name), value: +c.revenue || 0 }; }),
      cities: (d.cities || []).map(function (c) { return { name: c.name, value: +c.revenue || 0 }; }),
      products: (d.products || []).map(function (p) { return { name: p.name, revenue: +p.revenue || 0, units: +p.units || 0 }; }),
      updated_at: d.updated_at || null,
      source: d.source || (LIVE ? "live" : "demo")
    };
  }

  function paint(d) {
    state.data = d;
    var k = d.kpis || {};
    var set = function (key, val) {
      var el = $('[data-kpi="' + key + '"]');
      if (el) el.textContent = val;
    };
    countUp($('[data-kpi="revenue"]'), +k.revenue || 0, 1100);
    countUp($('[data-kpi="orders"]'), +k.orders || 0, 1000);
    countUp($('[data-kpi="aov"]'), +k.aov || 0, 950);
    countUp($('[data-kpi="customers"]'), +k.customers || 0, 1050);
    countUp($('[data-kpi="margin"]'), +k.margin || 0, 1150);
    countUp($('[data-kpi="items"]'), +k.items || 0, 1000);
    set("marginPct", k.revenue ? Math.round((k.margin / k.revenue) * 100) + "%" : "—");

    var heroRev = $('[data-num="kpi-revenue"]');
    if (heroRev) heroRev.textContent = compact(k.revenue);
    var heroOrd = $('[data-num="kpi-orders"]');
    if (heroOrd) heroOrd.textContent = nf(k.orders);
    var heroAov = $('[data-num="kpi-aov"]');
    if (heroAov) heroAov.textContent = nf(k.aov);

    var best = d.monthly.reduce(function (a, m) { return (!a || m.revenue > a.revenue) ? m : a; }, null);
    set("bestMonth", best ? monthLabel(best.month) : "—");
    var bs = $('[data-kpi="bestMonthSub"]');
    if (bs) bs.textContent = best ? compact(best.revenue) + " جنيه" : "—";

    ensureDefs();
    lineChart($("#chartTrend"), d.monthly);
    donut($("#chartChannels"), $("#legendChannels"), d.channels);
    hBars($("#chartCats"), d.categories, { limit: 6, unit: " جنيه" });
    hBars($("#chartCities"), d.cities, { limit: 6, unit: " جنيه" });

    $("#rankProducts").innerHTML = d.products.slice(0, 8).map(function (p) {
      return '<li><span class="r-name">' + esc(p.name) + '</span><span class="r-val">' + compact(p.revenue) + "</span></li>";
    }).join("") || '<li><span class="r-name">مفيش بيانات</span></li>';

    if (d.monthly.length) {
      $("#trendNote").textContent = monthLabel(d.monthly[0].month) + " — " + monthLabel(d.monthly[d.monthly.length - 1].month);
    }
    var foot = $("#footNote");
    if (foot) foot.textContent = LIVE && d.source === "live" ? "بيانات مباشرة" : "بيانات تجريبية";
    var fn = $("#filtersNote");
    if (fn) fn.textContent = state.period === "all" ? "كل الفترة" : "سنة " + state.period;
  }

  /* ---------- loading ---------- */
  function timeoutSignal(ms) {
    if (typeof AbortSignal !== "undefined" && AbortSignal.timeout) return AbortSignal.timeout(ms);
    var c = new AbortController();
    setTimeout(function () { c.abort(); }, ms);
    return c.signal;
  }

  function demoSlice(period) {
    var p = (DEMO.periods || {})[period] || (DEMO.periods || {}).all || {};
    var out = JSON.parse(JSON.stringify(p));
    out.monthly = (DEMO.monthly || []).filter(function (m) {
      return period === "all" || String(m.month).indexOf(period) === 0;
    });
    out.source = "demo";
    return out;
  }

  function loadPeriod(period, opts) {
    state.period = period;
    $$("#filters .filter-btn").forEach(function (b) {
      b.classList.toggle("active", b.getAttribute("data-period") === period);
    });
    if (!LIVE) { paint(normalize(demoSlice(period))); setStatus("demo"); return; }
    var url = CFG.apiBase + (CFG.dashboardPath || "/webhook/ttd-dashboard") + "?period=" + encodeURIComponent(period);
    fetch(url, { headers: { "Accept": "application/json" }, signal: timeoutSignal((CFG.dashboardTimeout || 25) * 1000) })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (j) {
        var d = j && j.dashboard ? (typeof j.dashboard === "string" ? JSON.parse(j.dashboard) : j.dashboard) : (j.data || j);
        if (!d || !d.kpis) throw new Error("bad payload");
        d.source = "live";
        paint(normalize(d));
        setStatus("live");
      })
      .catch(function (e) {
        console.warn("dashboard fallback:", e && e.message);
        paint(normalize(demoSlice(period)));
        setStatus(opts && opts.quiet ? "demo" : "err");
        setTimeout(function () { setStatus("demo"); }, 2500);
      });
  }

  function setStatus(kind) {
    var pill = $("#statusPill"), txt = $("#statusText");
    pill.classList.remove("warn", "err");
    if (kind === "live") txt.textContent = "متصل بالـ API";
    else if (kind === "demo") { pill.classList.add("warn"); txt.textContent = "وضع العرض · بيانات تجريبية"; }
    else { pill.classList.add("err"); txt.textContent = "الـ API مش متاح دلوقتي"; }
  }

  /* ---------- ask ---------- */
  function mdLite(src) {
    var s = esc(src || "");
    s = s.replace(/```([\s\S]*?)```/g, function (_, code) { return "<pre>" + code.replace(/^\n/, "") + "</pre>"; });
    s = s.replace(/!\[[^\]]*\]\((https?:\/\/[^\s)]+)\)/g, function (_, url) {
      return '<div class="answer-chart"><img src="' + esc(url) + '" alt="chart" loading="lazy"></div>';
    });
    s = s.replace(/`([^`]+)`/g, "<code>$1</code>");
    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    var blocks = s.split(/\n{2,}/).map(function (block) {
      block = block.trim();
      if (!block) return "";
      if (/^<(pre|div|ul)/.test(block)) return block;
      if (/^[-•*]\s+/m.test(block)) {
        return "<ul>" + block.split(/\n/).filter(Boolean).map(function (l) {
          return "<li>" + l.replace(/^[-•*]\s+/, "") + "</li>";
        }).join("") + "</ul>";
      }
      return "<p>" + block.replace(/\n/g, "<br>") + "</p>";
    });
    return blocks.join("");
  }

  function ask(question) {
    var area = $("#answerArea"), btn = $("#askBtn");
    btn.disabled = true;
    area.innerHTML =
      '<div class="skeleton"><div class="sk-line"></div><div class="sk-line"></div><div class="sk-line"></div></div>' +
      '<div class="q-line" style="margin-top:12px">' + esc(question) + "</div>";

    if (!LIVE) {
      setTimeout(function () { renderAnswer(demoAnswer(question), question, true); btn.disabled = false; }, 620);
      return;
    }
    fetch(CFG.apiBase + (CFG.askPath || "/webhook/ttd-ask"), {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({ question: question }),
      signal: timeoutSignal((CFG.askTimeout || 60) * 1000)
    })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (j) {
        var d = j && j.result_json ? (typeof j.result_json === "string" ? JSON.parse(j.result_json) : j.result_json) : (j.data || j);
        renderAnswer(d, question, false);
      })
      .catch(function (e) {
        console.warn("ask failed:", e && e.message);
        renderAnswer(demoAnswer(question), question, true);
      })
      .then(function () { btn.disabled = false; });
  }

  function renderAnswer(d, question, isDemo) {
    d = d || {};
    var area = $("#answerArea");
    var answer = d.answer || d.output || d.text || "";
    var sql = d.sql || "";
    var period = d.period || "";
    var rows = d.row_count != null ? d.row_count : (Array.isArray(d.rows) ? d.rows.length : null);
    var chart = d.chart_url || "";

    var html = '<article class="answer">';
    html += '<p class="q-line">' + esc(question) + "</p>";
    html += '<div class="a-body">' + (answer ? mdLite(answer) : "<p>مفيش إجابة نصية، بس الأرقام تحت.</p>") + "</div>";
    if (chart) html += '<div class="answer-chart"><img src="' + esc(chart) + '" alt="chart" loading="lazy"></div>';
    else if (Array.isArray(d.rows) && d.rows.length) html += '<div class="chart" id="ansChart"></div>';

    var meta = [];
    if (period) meta.push('<span class="meta">' + esc(period) + "</span>");
    if (rows != null) meta.push('<span class="meta">' + nf(rows) + " rows</span>");
    if (d.chart_type) meta.push('<span class="meta">' + esc(d.chart_type) + "</span>");
    if (meta.length) html += '<div class="meta-row">' + meta.join("") + "</div>";

    if (sql) {
      html += '<details class="sql-box"><summary><span>SQL</span><button class="copy-btn" type="button">نسخ</button></summary>' +
        "<pre>" + esc(sql) + "</pre></details>";
    }
    html += "</article>";
    if (isDemo) html += '<div class="note">وضع العرض: دي إجابة تجريبية من لقطة بيانات جاهزة. لما توصّلي الـ n8n API، الإجابة هتيجي من الداتابيز الحقيقية.</div>';
    area.innerHTML = html;

    var pre = $("pre", area), copy = $(".copy-btn", area);
    if (copy && pre) {
      copy.addEventListener("click", function () {
        navigator.clipboard.writeText(pre.textContent).then(function () {
          copy.textContent = "اتنسخ ✓";
          setTimeout(function () { copy.textContent = "نسخ"; }, 1500);
        });
      });
    }
    var ac = $("#ansChart");
    if (ac && Array.isArray(d.rows) && d.rows.length) {
      var cols = Object.keys(d.rows[0] || {});
      var numCol = cols.find(function (c) { return typeof d.rows[0][c] === "number" || /^-?[\d.]+$/.test(String(d.rows[0][c])); });
      var lblCol = cols.find(function (c) { return c !== numCol; }) || cols[0];
      if (numCol) {
        ensureDefs();
        hBars(ac, d.rows.slice(0, 8).map(function (r) {
          return { name: String(r[lblCol]).slice(0, 26), value: +r[numCol] || 0 };
        }), { limit: 6, unit: "", rowH: 30 });
      }
    }
  }

  /* ---------- demo answers ---------- */
  function demoAnswer(q) {
    var t = (q || "").toLowerCase();
    var slice = demoSlice(state.period === "all" ? "all" : state.period);
    var D = {
      kpis: slice.kpis, monthly: slice.monthly, categories: slice.categories || [],
      channels: (slice.channels || []).map(function (c) { return { name: chanName(c.name), value: c.revenue }; }),
      cities: (slice.cities || []).map(function (c) { return { name: c.name, value: c.revenue }; }),
      products: slice.products || [], segments: slice.segments || []
    };
    var has = function () { return Array.prototype.some.call(arguments, function (w) { return t.indexOf(w) >= 0; }); };
    var yrInQ = (t.match(/20\d\d/) || [])[0] || "";
    var yr = yrInQ || (state.period === "all" ? "" : state.period);

    if (has("منتج", "products", "product")) {
      var rows = D.products.slice(0, 5).map(function (p) { return { product_name: p.name, revenue: p.revenue }; });
      return {
        answer: "أعلى 5 منتجات" + (yr ? " في " + yr : "") + ": **" + rows[0].product_name + "** في المقدمة بإيراد " + nf(rows[0].revenue) + " جنيه.\n\n" +
          rows.map(function (r, i) { return (i + 1) + ". " + r.product_name + " — " + nf(r.revenue) + " جنيه"; }).join("\n") +
          "\n\nالخمسة مع بعض بيمثلوا " + compact(rows.reduce(function (a, r) { return a + r.revenue; }, 0)) + " جنيه.",
        sql: "select product_name, round(sum(revenue), 2) as revenue\nfrom v_sales\nwhere status = 'completed'" + (yr ? " and order_year = " + yr : "") + "\ngroup by 1\norder by 2 desc\nlimit 5",
        period: yr ? "يناير " + yr + " – نوفمبر " + yr : "ديسمبر 2024 – نوفمبر 2026",
        row_count: 5, rows: rows, chart_type: "bar"
      };
    }
    if (has("مدين", "city", "cities")) {
      var c = D.cities.slice(0, 6);
      return {
        answer: "**" + c[0].name + "** أعلى مدينة بإيراد " + nf(c[0].value) + " جنيه، وبعدها " + c[1].name + " و" + c[2].name + ".",
        sql: "select city, round(sum(revenue), 2) as revenue\nfrom v_sales\nwhere status = 'completed'" + (yr ? " and order_year = " + yr : "") + "\ngroup by 1\norder by 2 desc\nlimit 10",
        period: yr ? "سنة " + yr : "ديسمبر 2024 – نوفمبر 2026",
        row_count: c.length, rows: c.map(function (x) { return { city: x.name, revenue: x.value }; }), chart_type: "bar"
      };
    }
    if (has("قناة", "قنوات", "channel")) {
      var ch = D.channels;
      return {
        answer: "**" + ch[0].name + "** أعلى قناة بإيراد " + nf(ch[0].value) + " جنيه، والفرق بينها وبين " + ch[1].name + " حوالي " + compact(ch[0].value - ch[1].value) + " جنيه بس، يعني التوزيع متقارب.",
        sql: "select channel, round(sum(revenue), 2) as revenue\nfrom v_sales\nwhere status = 'completed'" + (yr ? " and order_year = " + yr : "") + "\ngroup by 1\norder by 2 desc",
        period: yr ? "سنة " + yr : "ديسمبر 2024 – نوفمبر 2026",
        row_count: ch.length, rows: ch.map(function (x) { return { channel: x.name, revenue: x.value }; }), chart_type: "bar"
      };
    }
    if (has("شريحة", "segment")) {
      var sg = D.segments.map(function (s) { return { segment: s.name, revenue: s.revenue }; });
      return {
        answer: "شريحة **" + (sg[0] ? sg[0].segment : "Consumer") + "** هي أكبر مصدر إيراد، وبعدها " + (sg[1] ? sg[1].segment : "SMB") + ".",
        sql: "select segment, round(sum(revenue), 2) as revenue\nfrom v_sales\nwhere status = 'completed'" + (yr ? " and order_year = " + yr : "") + "\ngroup by 1\norder by 2 desc",
        period: yr ? "سنة " + yr : "ديسمبر 2024 – نوفمبر 2026",
        row_count: sg.length, rows: sg, chart_type: "bar"
      };
    }
    if (has("ترند", "شهر", "month", "trend")) {
      var revs = D.monthly.map(function (m) { return m.revenue; });
      return {
        answer: "الإيراد الشهري بيتحرك بين " + compact(Math.min.apply(null, revs)) + " و" + compact(Math.max.apply(null, revs)) + " جنيه، مع قمة واضحة في نوفمبر وديسمبر بسبب الموسم.",
        sql: "select order_month, round(sum(revenue), 2) as revenue\nfrom v_sales\nwhere status = 'completed'" + (yr ? " and order_year = " + yr : "") + "\ngroup by 1\norder by 1",
        period: yr ? "سنة " + yr : "ديسمبر 2024 – نوفمبر 2026",
        row_count: D.monthly.length,
        rows: D.monthly.slice(-6).map(function (m) { return { month: m.month, revenue: m.revenue }; }),
        chart_type: "line"
      };
    }
    return {
      answer: "إجمالي الإيراد " + nf(D.kpis.revenue) + " جنيه من " + nf(D.kpis.orders) + " أوردر مكتمل، بمتوسط أوردر " + nf(D.kpis.aov) + " جنيه.\n\n" +
        "أعلى فئة " + (D.categories[0] ? D.categories[0].name : "—") + "، وأعلى قناة " + (D.channels[0] ? D.channels[0].name : "—") + ".\n\nجرّبي تسألي عن منتج أو مدينة أو شهر معين.",
      sql: "select round(sum(revenue), 2) as revenue,\n       count(distinct order_id) as orders\nfrom v_sales\nwhere status = 'completed'" + (yr ? "\n  and order_year = " + yr : ""),
      period: yr ? "سنة " + yr : "ديسمبر 2024 – نوفمبر 2026",
      row_count: 1, chart_type: "none"
    };
  }

  /* ---------- language ---------- */
  function toggleLang() {
    var toEn = state.lang === "ar";
    state.lang = toEn ? "en" : "ar";
    document.documentElement.lang = toEn ? "en" : "ar";
    document.documentElement.dir = toEn ? "ltr" : "rtl";
    document.body.dir = toEn ? "ltr" : "rtl";
    $$("[data-en]").forEach(function (el) {
      if (!el.dataset.ar) el.dataset.ar = el.textContent;
      el.textContent = toEn ? el.getAttribute("data-en") : el.dataset.ar;
    });
    $$("[data-en-ph]").forEach(function (el) {
      if (!el.dataset.arPh) el.dataset.arPh = el.getAttribute("placeholder") || "";
      el.setAttribute("placeholder", toEn ? el.getAttribute("data-en-ph") : el.dataset.arPh);
    });
    $("#langBtn").textContent = toEn ? "AR" : "EN";
  }

  function emptyAnswer() {
    var area = $("#answerArea");
    area.innerHTML = '<div class="answer-empty"><span class="ae-icon">✦</span>' +
      '<p>اكتبي سؤالك فوق أو دوسي على اقتراح، وهتلاقي الإجابة والرسم والـ SQL هنا.</p></div>';
  }

  function reveal() {
    var els = $$(".sec-head, .kpi, .card, .steps li, .ask-wrap, .hero-copy, .hero-card");
    if (!("IntersectionObserver" in window) || RM) {
      els.forEach(function (e) { e.classList.add("in"); });
      return;
    }
    var fired = false;
    var io = new IntersectionObserver(function (entries) {
      fired = true;
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.06 });

    var vh = window.innerHeight || 800;
    els.forEach(function (el, i) {
      if (el.getBoundingClientRect().top < vh * 0.94) { el.classList.add("in"); return; }
      el.classList.add("reveal");
      el.style.transitionDelay = (Math.min(i % 6, 5) * 55) + "ms";
      io.observe(el);
    });
    // أمان: لو المتصفح ما نفعش الـ observer لأي سبب، ما نسيش المحتوى مخفي
    setTimeout(function () {
      if (!fired) els.forEach(function (e) { e.classList.add("in"); });
    }, 1400);
  }

  /* ---------- init ---------- */
  function init() {
    $("#askForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var q = $("#askInput").value.trim();
      if (!q) { $("#askInput").focus(); return; }
      ask(q);
    });
    $$("#chips .chip").forEach(function (b) {
      b.addEventListener("click", function () {
        $("#askInput").value = b.textContent.trim();
        ask(b.textContent.trim());
      });
    });
    $$("#filters .filter-btn").forEach(function (b) {
      b.addEventListener("click", function () { loadPeriod(b.getAttribute("data-period")); });
    });
    $("#langBtn").addEventListener("click", toggleLang);
    emptyAnswer();
    reveal();
    var rt;
    window.addEventListener("resize", function () {
      clearTimeout(rt);
      rt = setTimeout(function () { if (state.data) paint(state.data); }, 220);
    });
    loadPeriod("all");
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
