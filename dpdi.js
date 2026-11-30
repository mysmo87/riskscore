/*
 * Driver Behaviour & Savings Simulator ("Your Driving Insights")
 * Dubai Police Driver Risk Score initiative
 *
 * Self-contained vanilla JS component. No dependencies. Exposes one global,
 * window.DPDriverInsights, and touches only the element it is mounted on.
 *
 *   <link rel="stylesheet" href="dpdi.css">
 *   <div data-dpdi></div>                         auto-mounts with window.DPDI_DATA
 *   <script src="dpdi-data.js"></script>
 *   <script src="dpdi.js"></script>
 *
 *   or: var card = DPDriverInsights.mount(el, { data, lang, variant, riskModel, onChange });
 *
 *   variant: "flat" (default, fully transparent) or "glass" (frosted liquid-glass panel).
 *
 * See README.md for the data schema and the SAS risk-model interface.
 */
(function (global, doc) {
  "use strict";

  var VERSION = "1.0.0";
  var MAX_CATEGORIES = 3;
  var instances = typeof WeakMap === "function" ? new WeakMap() : null;
  var uid = 0;

  /* ------------------------------------------------------------------ */
  /* Copy. English and Arabic are written for meaning, not word-for-word. */
  /* ------------------------------------------------------------------ */

  var STRINGS = {
    en: {
      title: "Your Driving Insights",
      subtitle: "Small changes. Big savings.",
      reset: "Reset simulation",
      behaviour: "Your driving behaviour",
      colCount: "Count",
      colFines: "Fines",
      colTrend: "Trend",
      rowsLabel: "Violation categories. Select one or more to simulate.",
      whatIfOne: "What if you reduced {name} by",
      whatIfTwo: "What if you reduced both by",
      whatIfMany: "What if you reduced all {n} by",
      whatIfNone: "Select a behaviour above to simulate",
      slider: "Reduction in selected violations",
      quick: "Quick reduction options",
      eliminate: "Eliminate",
      savings: "Potential annual savings",
      savingsAbout: "About this estimate",
      savingsTip: "Estimate based on your fines in this period ({period}), assuming fine amounts stay the same.",
      lowerFines: "lower fines",
      avoided: "violations avoided",
      remaining: "fines remaining",
      lowerTip: "Share of your total annual fines ({total}) you would no longer pay.",
      avoidedTip: "Estimated violations avoided over a year at this reduction.",
      remainingTip: "Fines you would still pay over a year.",
      trendWorse: "Worsening: {d} more than the previous 12 months ({p}).",
      trendBetter: "Improving: {d} fewer than the previous 12 months ({p}).",
      trendSame: "Stable: same as the previous 12 months.",
      rowTip: "{share} of your fines, about {avg} per violation. Click to {act} the simulation.",
      actAdd: "add it to",
      actRemove: "remove it from",
      selected: "selected",
      notSelected: "not selected",
      represents: "{Names} represents {share} of your annual fines.",
      representsMany: "{Names} represent {share} of your annual fines.",
      habits: "these {n} habits",
      couldSave: "{Action} could save you {amount} a year.",
      tapToSee: "Select it above to see what you could save.",
      moveSlider: "Move the slider to see what you could save.",
      act100: "Eliminating this habit",
      act100m: "Eliminating them",
      act50: "Halving it",
      act50m: "Halving them",
      act25: "Cutting it by a quarter",
      act25m: "A 25% cut",
      actN: "Cutting it by {r}",
      actNm: "A {r} cut",
      and: " and ",
      listSep: ", ",
      listLast: ", and ",
      riskLabel: "Predicted accident risk",
      riskPending: "Calculating…",
      riskNone: "Not available for this scenario",
      riskIdle: "Select a behaviour to see a prediction",
      riskTip: "Predicted by {model}. Shown only when the model returns a validated result.",
      riskRange: "Range {lo} to {hi}.",
      live: "Potential annual savings {amount}, {pct} lower fines.",
      violations: function (n) {
        return n === 1 ? "1 violation" : n + " violations";
      }
    },
    ar: {
      title: "رؤى قيادتك",
      subtitle: "تغييرات بسيطة، توفير كبير.",
      reset: "إعادة ضبط المحاكاة",
      behaviour: "سلوكك في القيادة",
      colCount: "العدد",
      colFines: "الغرامات",
      colTrend: "الاتجاه",
      rowsLabel: "فئات المخالفات. اختر فئة أو أكثر للمحاكاة.",
      whatIfOne: "ماذا لو خفّضت {name} بنسبة",
      whatIfTwo: "ماذا لو خفّضت المخالفتين بنسبة",
      whatIfMany: "ماذا لو خفّضت هذه المخالفات بنسبة",
      whatIfNone: "اختر سلوكاً أعلاه لبدء المحاكاة",
      slider: "نسبة خفض المخالفات المختارة",
      quick: "خيارات الخفض السريع",
      eliminate: "تخلّص منها",
      savings: "التوفير السنوي المحتمل",
      savingsAbout: "عن هذا التقدير",
      savingsTip: "تقدير مبني على غراماتك خلال الفترة ({period})، بافتراض ثبات قيم الغرامات.",
      lowerFines: "خفض في الغرامات",
      avoided: "مخالفات تتجنّبها",
      remaining: "غرامات متبقية",
      lowerTip: "نسبة ما لن تدفعه من إجمالي غراماتك السنوية ({total}).",
      avoidedTip: "العدد التقديري للمخالفات التي تتجنّبها خلال عام بهذه النسبة.",
      remainingTip: "الغرامات التي ستبقى عليك خلال عام.",
      trendWorse: "في ازدياد: {d} أكثر من الأشهر الـ12 السابقة ({p}).",
      trendBetter: "في تحسّن: {d} أقل من الأشهر الـ12 السابقة ({p}).",
      trendSame: "مستقر: دون تغيير عن الأشهر الـ12 السابقة.",
      rowTip: "{share} من غراماتك، بمتوسط {avg} للمخالفة. انقر {act} المحاكاة.",
      actAdd: "لإضافتها إلى",
      actRemove: "لإزالتها من",
      selected: "مختارة",
      notSelected: "غير مختارة",
      represents: "{share} من غراماتك السنوية سببها {names}.",
      representsMany: "{share} من غراماتك السنوية سببها {names}.",
      habits: "هذه العادات",
      couldSave: "{action} قد يوفّر لك {amount} سنوياً.",
      tapToSee: "اختره أعلاه لترى ما يمكنك توفيره.",
      moveSlider: "حرّك المؤشر لترى ما يمكنك توفيره.",
      act100: "التخلّص من هذه العادة",
      act100m: "التخلّص من هذه العادات",
      act50: "خفضها إلى النصف",
      act50m: "خفضها إلى النصف",
      act25: "خفضها بمقدار الربع",
      act25m: "خفضها بمقدار الربع",
      actN: "خفضها بنسبة {r}",
      actNm: "خفضها بنسبة {r}",
      and: " و",
      listSep: "، ",
      listLast: "، و",
      riskLabel: "خطر الحوادث المتوقّع",
      riskPending: "جارٍ الحساب…",
      riskNone: "غير متاح لهذا السيناريو",
      riskIdle: "اختر سلوكاً لعرض التنبؤ",
      riskTip: "تنبؤ صادر عن {model}. يظهر فقط عند صدور نتيجة معتمدة من النموذج.",
      riskRange: "النطاق من {lo} إلى {hi}.",
      live: "التوفير السنوي المحتمل {amount}، وخفض الغرامات {pct}.",
      violations: function (n) {
        if (n === 1) return "مخالفة واحدة";
        if (n === 2) return "مخالفتان";
        if (n >= 3 && n <= 10) return n + " مخالفات";
        return n + " مخالفة";
      }
    }
  };

  var ICON = {
    reset:
      '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M2.8 8.6A5.3 5.3 0 1 0 4.4 4.1"/><path d="M2.6 1.9v3.2h3.2"/></svg>',
    check:
      '<svg width="9" height="9" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M2.4 6.3l2.4 2.4 4.8-5"/></svg>',
    up:
      '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 10V2.2M2.6 5.4L6 2l3.4 3.4"/></svg>',
    down:
      '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 2v7.8M2.6 6.6L6 10l3.4-3.4"/></svg>',
    flat:
      '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M2.5 6h7"/></svg>',
    info:
      '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" aria-hidden="true" focusable="false"><circle cx="8" cy="8" r="6.3"/><path d="M8 7.3v3.9"/><circle cx="8" cy="4.9" r=".45" fill="currentColor"/></svg>',
    bulb:
      '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M8 1.6a4.6 4.6 0 0 0-2.7 8.3c.45.33.7.8.7 1.3v.5h4v-.5c0-.5.25-.97.7-1.3A4.6 4.6 0 0 0 8 1.6z"/><path d="M6.3 14.3h3.4"/></svg>',
    shield:
      '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M8 1.6l5.2 2v3.9c0 3.2-2.2 5.7-5.2 7-3-1.3-5.2-3.8-5.2-7V3.6z"/></svg>'
  };

  /* ------------------------------------------------------------------ */
  /* Helpers                                                            */
  /* ------------------------------------------------------------------ */

  function esc(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function txt(v, lang) {
    if (v == null) return "";
    if (typeof v !== "object") return String(v);
    if (v[lang] != null) return String(v[lang]);
    if (v.en != null) return String(v.en);
    for (var k in v) if (Object.prototype.hasOwnProperty.call(v, k)) return String(v[k]);
    return "";
  }

  // Plain-text template fill.
  function fill(tpl, vals) {
    return String(tpl).replace(/\{(\w+)\}/g, function (m, k) {
      return vals && vals[k] != null ? String(vals[k]) : m;
    });
  }

  // HTML template fill: literal text is escaped, values must already be safe HTML.
  function fillHTML(tpl, vals) {
    var out = "";
    var re = /\{(\w+)\}/g;
    var last = 0;
    var m;
    tpl = String(tpl);
    while ((m = re.exec(tpl))) {
      out += esc(tpl.slice(last, m.index));
      out += vals && vals[m[1]] != null ? vals[m[1]] : esc(m[0]);
      last = re.lastIndex;
    }
    return out + esc(tpl.slice(last));
  }

  function cap(s) {
    return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
  }

  function sum(list, key) {
    var t = 0;
    for (var i = 0; i < list.length; i++) t += list[i][key];
    return t;
  }

  function num(v) {
    var n = Number(v);
    return isFinite(n) ? n : 0;
  }

  var nf = typeof Intl !== "undefined" ? new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }) : null;

  function fmtInt(n) {
    n = Math.round(n);
    return nf ? nf.format(n) : String(n);
  }

  function fmtPct(v) {
    if (v > 0 && v < 1) return "<1%";
    return Math.round(v) + "%";
  }

  function reduceMotion() {
    return !!(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function luminance(rgb) {
    var c = rgb.map(function (x) {
      x = x / 255;
      return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }

  function detectLang(el) {
    var n = el.parentElement && el.parentElement.closest ? el.parentElement.closest("[lang]") : null;
    var l = (n && n.getAttribute("lang")) || (doc.documentElement && doc.documentElement.lang) || "en";
    l = String(l).toLowerCase().split("-")[0];
    return STRINGS[l] ? l : "en";
  }

  /* Smooth number transition. */
  function Tween(el, format) {
    this.el = el;
    this.format = format;
    this.value = null;
    this.raf = 0;
  }

  Tween.prototype.to = function (target, instant) {
    var self = this;
    var raf = global.requestAnimationFrame;
    if (raf) global.cancelAnimationFrame(this.raf);
    if (this.value === null || instant || !raf || reduceMotion() || this.value === target) {
      this.value = target;
      this.el.textContent = this.format(target);
      return;
    }
    var from = this.value;
    var t0 = global.performance ? global.performance.now() : Date.now();
    var dur = 460;
    function step(now) {
      var p = Math.min(1, (now - t0) / dur);
      var e = 1 - Math.pow(1 - p, 3);
      self.value = from + (target - from) * e;
      self.el.textContent = self.format(p < 1 ? self.value : target);
      if (p < 1) self.raf = raf(step);
      else self.value = target;
    }
    this.raf = raf(step);
  };

  Tween.prototype.stop = function () {
    if (global.cancelAnimationFrame) global.cancelAnimationFrame(this.raf);
  };

  /* ------------------------------------------------------------------ */
  /* Data                                                               */
  /* ------------------------------------------------------------------ */

  function normalize(raw, max) {
    raw = raw || {};
    var all = (raw.categories || [])
      .filter(function (c) {
        return c && c.id != null;
      })
      .map(function (c) {
        return {
          id: String(c.id),
          label: c.label,
          phrase: c.phrase || c.label,
          count: Math.max(0, num(c.count)),
          fines: Math.max(0, num(c.fines)),
          previousCount: c.previousCount == null ? null : Math.max(0, num(c.previousCount)),
          trend: c.trend,
          tip: c.tip
        };
      });
    var top = all
      .slice()
      .sort(function (a, b) {
        return b.fines - a.fines || b.count - a.count;
      })
      .slice(0, max);
    var totals = raw.totals || {};
    var total = num(totals.fines) > 0 ? num(totals.fines) : sum(all, "fines");
    total = Math.max(total, sum(top, "fines"));
    var defaults = raw.defaults || {};
    var ids = top.map(function (c) {
      return c.id;
    });
    var defSel = (Array.isArray(defaults.selected) ? defaults.selected : top.length ? [top[0].id] : []).filter(function (id) {
      return ids.indexOf(String(id)) !== -1;
    });
    var defRed = defaults.reduction == null ? 50 : Math.min(100, Math.max(0, num(defaults.reduction)));
    return {
      raw: raw,
      driverId: raw.driver && raw.driver.id != null ? String(raw.driver.id) : null,
      months: num(raw.period && raw.period.months) || 12,
      periodLabel: raw.period ? raw.period.label : null,
      currency: raw.currency || { en: "AED", ar: "درهم" },
      cats: top,
      total: total,
      totalCount: num(totals.violations) > 0 ? num(totals.violations) : sum(all, "count"),
      defaults: { selected: defSel.map(String), reduction: defRed }
    };
  }

  function trendOf(c) {
    if (c.trend === "better" || c.trend === "worse" || c.trend === "same") return c.trend;
    if (c.previousCount == null) return null;
    if (c.count > c.previousCount) return "worse";
    if (c.count < c.previousCount) return "better";
    return "same";
  }

  /* ------------------------------------------------------------------ */
  /* Component                                                          */
  /* ------------------------------------------------------------------ */

  function Insights(el, opts) {
    if (!el || el.nodeType !== 1) throw new Error("DPDriverInsights: mount target must be an element");
    if (instances && instances.get(el)) instances.get(el).destroy();

    this.el = el;
    this.opts = opts || {};
    this.id = "dpdi-" + ++uid;
    this.max = this.opts.maxCategories || MAX_CATEGORIES;
    this.model = normalize(this.opts.data || global.DPDI_DATA, this.max);
    this.state = {
      selected: this.model.defaults.selected.slice(),
      reduction: this.model.defaults.reduction
    };
    this.lang = this.opts.lang && STRINGS[this.opts.lang] ? this.opts.lang : detectLang(el);
    this.variant = this.opts.variant === "glass" ? "glass" : "flat";
    this.riskModel = this.opts.riskModel || null;
    this.risk = { state: "off", result: null };
    this.riskSeq = 0;
    this._listeners = [];
    this._observers = [];

    el.classList.add("dpdi");
    this._applyVariant();
    this._build();
    this._bind();
    this._observe();
    this.refreshTheme();
    this.render(true);

    if (instances) instances.set(el, this);
  }

  var P = Insights.prototype;

  P._t = function () {
    var base = STRINGS[this.lang] || STRINGS.en;
    var over = this.opts.strings && this.opts.strings[this.lang];
    if (!over) return base;
    var merged = {};
    for (var k in base) merged[k] = base[k];
    for (var j in over) merged[j] = over[j];
    return merged;
  };

  P._money = function (n) {
    var cur = txt(this.model.currency, this.lang);
    return this.lang === "ar" ? fmtInt(n) + " " + cur : cur + " " + fmtInt(n);
  };

  P._label = function (c) {
    return txt(c.label, this.lang);
  };

  P._phrase = function (c) {
    return txt(c.phrase, this.lang);
  };

  P._names = function (list) {
    var L = this.t;
    var n = list.map(this._phrase, this);
    if (n.length < 2) return n[0] || "";
    if (n.length === 2) return n[0] + L.and + n[1];
    return n.slice(0, -1).join(L.listSep) + L.listLast + n[n.length - 1];
  };

  P._build = function () {
    var L = (this.t = this._t());
    var m = this.model;
    var id = this.id;
    var self = this;
    var rtl = this.lang === "ar";

    this.el.setAttribute("dir", rtl ? "rtl" : "ltr");
    this.el.setAttribute("lang", this.lang);
    this.el.setAttribute("role", "region");
    this.el.setAttribute("aria-labelledby", id + "-title");

    var period = txt(m.periodLabel, this.lang) || (rtl ? "آخر " + m.months + " شهراً" : "Last " + m.months + " months");

    var rows = m.cats
      .map(function (c) {
        var tr = trendOf(c);
        var trendHTML = '<span class="dpdi-trend"></span>';
        if (tr) {
          var d = c.previousCount == null ? null : Math.abs(c.count - c.previousCount);
          var tip =
            tr === "same"
              ? L.trendSame
              : fill(tr === "worse" ? L.trendWorse : L.trendBetter, { d: d == null ? "" : d, p: c.previousCount == null ? "" : c.previousCount });
          trendHTML =
            '<span class="dpdi-trend dpdi-trend--' +
            tr +
            '" data-dpdi-tip="' +
            esc(tip) +
            '">' +
            (tr === "worse" ? ICON.up : tr === "better" ? ICON.down : ICON.flat) +
            "<span>" +
            (d == null ? "" : d) +
            "</span></span>";
        }
        return (
          '<button type="button" class="dpdi-btn dpdi-grid dpdi-row" data-id="' +
          esc(c.id) +
          '" aria-pressed="false">' +
          '<span class="dpdi-chk" aria-hidden="true">' +
          ICON.check +
          "</span>" +
          '<span class="dpdi-name">' +
          esc(self._label(c)) +
          "</span>" +
          '<span class="dpdi-cnt">' +
          esc(fmtInt(c.count)) +
          "</span>" +
          '<span class="dpdi-amt">' +
          esc(self._money(c.fines)) +
          "</span>" +
          trendHTML +
          '<span class="dpdi-bar" aria-hidden="true"><span class="dpdi-bar-keep"></span><span class="dpdi-bar-save"></span></span>' +
          "</button>"
        );
      })
      .join("");

    var quick = [25, 50, 75, 100]
      .map(function (v) {
        return (
          '<button type="button" class="dpdi-btn" data-v="' +
          v +
          '" aria-pressed="false">' +
          (v === 100 ? esc(L.eliminate) : v + "%") +
          "</button>"
        );
      })
      .join("");

    var big = rtl
      ? '<span class="dpdi-num"></span><span class="dpdi-cur">' + esc(txt(m.currency, this.lang)) + "</span>"
      : '<span class="dpdi-cur">' + esc(txt(m.currency, this.lang)) + '</span><span class="dpdi-num"></span>';

    this.el.innerHTML =
      '<div class="dpdi-in">' +
      '<div class="dpdi-head"><div>' +
      '<div class="dpdi-title" role="heading" aria-level="3" id="' + id + '-title">' + esc(L.title) + "</div>" +
      '<p class="dpdi-sub">' + esc(L.subtitle) + "</p>" +
      "</div>" +
      '<button type="button" class="dpdi-btn dpdi-reset" aria-label="' + esc(L.reset) + '" data-dpdi-tip="' + esc(L.reset) + '">' + ICON.reset + "</button>" +
      "</div>" +
      '<div class="dpdi-beh">' +
      '<div class="dpdi-grid dpdi-cols" aria-hidden="true"><span>' + esc(L.behaviour) + ' <span class="dpdi-period">· ' + esc(period) + "</span></span>" +
      "<span>" + esc(L.colCount) + "</span><span>" + esc(L.colFines) + "</span><span>" + esc(L.colTrend) + "</span></div>" +
      '<div class="dpdi-rows" role="group" aria-label="' + esc(L.rowsLabel) + '">' + rows + "</div>" +
      "</div>" +
      '<div class="dpdi-sim">' +
      '<div class="dpdi-sim-head"><span class="dpdi-sim-label" id="' + id + '-sl"></span><span class="dpdi-sim-val" aria-hidden="true"></span></div>' +
      '<input class="dpdi-range" type="range" min="0" max="100" step="5" aria-labelledby="' + id + '-sl">' +
      '<div class="dpdi-quick" role="group" aria-label="' + esc(L.quick) + '"><span class="dpdi-quick-ind" aria-hidden="true"></span>' + quick + "</div>" +
      "</div>" +
      '<div class="dpdi-out">' +
      '<div class="dpdi-hero">' +
      '<div class="dpdi-k">' + esc(L.savings) +
      '<button type="button" class="dpdi-btn dpdi-info" aria-label="' + esc(L.savingsAbout) + '" data-dpdi-tip="' + esc(fill(L.savingsTip, { period: period })) + '">' + ICON.info + "</button></div>" +
      '<div class="dpdi-big">' + big + "</div>" +
      "</div>" +
      '<div class="dpdi-stats">' +
      '<span class="dpdi-stat-v" data-s="pct"></span><span class="dpdi-stat-k" data-dpdi-tip="' + esc(fill(L.lowerTip, { total: this._money(m.total) })) + '">' + esc(L.lowerFines) + "</span>" +
      '<span class="dpdi-stat-v" data-s="avoided"></span><span class="dpdi-stat-k" data-dpdi-tip="' + esc(L.avoidedTip) + '">' + esc(L.avoided) + "</span>" +
      '<span class="dpdi-stat-v" data-s="remaining"></span><span class="dpdi-stat-k" data-dpdi-tip="' + esc(L.remainingTip) + '">' + esc(L.remaining) + "</span>" +
      "</div>" +
      '<div class="dpdi-risk" hidden aria-live="polite">' + ICON.shield +
      '<span class="dpdi-risk-k">' + esc(L.riskLabel) + '</span><span class="dpdi-risk-v"></span><span class="dpdi-risk-src"></span></div>' +
      "</div>" +
      '<p class="dpdi-insight">' + ICON.bulb + '<span class="dpdi-insight-t"></span></p>' +
      '<div class="dpdi-sr" aria-live="polite" aria-atomic="true"></div>' +
      "</div>" +
      '<div class="dpdi-tip" role="tooltip" id="' + id + '-tip" hidden></div>';

    var q = function (s) {
      return self.el.querySelector(s);
    };
    this.$ = {
      rows: {},
      sim: q(".dpdi-sim"),
      simLabel: q(".dpdi-sim-label"),
      simVal: q(".dpdi-sim-val"),
      range: q(".dpdi-range"),
      quick: Array.prototype.slice.call(this.el.querySelectorAll(".dpdi-quick .dpdi-btn")),
      ind: q(".dpdi-quick-ind"),
      big: q(".dpdi-big"),
      num: q(".dpdi-num"),
      pct: q('[data-s="pct"]'),
      avoided: q('[data-s="avoided"]'),
      remaining: q('[data-s="remaining"]'),
      risk: q(".dpdi-risk"),
      riskV: q(".dpdi-risk-v"),
      riskSrc: q(".dpdi-risk-src"),
      insight: q(".dpdi-insight-t"),
      live: q(".dpdi-sr"),
      tip: q(".dpdi-tip")
    };
    Array.prototype.forEach.call(this.el.querySelectorAll(".dpdi-row"), function (r) {
      self.$.rows[r.getAttribute("data-id")] = r;
    });

    if (this.tweens) for (var k in this.tweens) this.tweens[k].stop();
    var approx = function () {
      return self._approx ? "≈ " : "";
    };
    this.tweens = {
      savings: new Tween(this.$.num, fmtInt),
      pct: new Tween(this.$.pct, fmtPct),
      avoided: new Tween(this.$.avoided, function (v) {
        return (Math.round(v) > 0 ? approx() : "") + fmtInt(v);
      }),
      remaining: new Tween(this.$.remaining, function (v) {
        return self._money(v);
      })
    };
  };

  P._on = function (target, type, fn, opt) {
    target.addEventListener(type, fn, opt);
    this._listeners.push([target, type, fn, opt]);
  };

  P._bind = function () {
    var self = this;
    var el = this.el;

    this._on(el, "click", function (e) {
      var t = e.target.closest ? e.target.closest("button") : null;
      if (!t || !el.contains(t)) return;
      if (t.classList.contains("dpdi-row")) {
        self._hideTip();
        self.toggle(t.getAttribute("data-id"));
      } else if (t.hasAttribute("data-v")) {
        if (!t.disabled) self.setState({ reduction: Number(t.getAttribute("data-v")) });
      } else if (t.classList.contains("dpdi-reset")) {
        self._hideTip();
        self.reset();
      } else if (t.classList.contains("dpdi-info")) {
        if (self._tipFor === t) self._hideTip();
        else self._showTip(t);
      }
    });

    this._on(el, "input", function (e) {
      if (e.target === self.$.range) self.setState({ reduction: Number(self.$.range.value) });
    });

    /* Tooltips: mouse hover and keyboard focus. Touch users get them by tapping the info icon. */
    /* Glass variant: a specular highlight that follows the pointer. */
    this._on(el, "pointermove", function (e) {
      if (self.variant !== "glass" || e.pointerType === "touch") return;
      self._px = e.clientX;
      self._py = e.clientY;
      if (self._sheenRaf) return;
      self._sheenRaf = (global.requestAnimationFrame || setTimeout)(function () {
        self._sheenRaf = 0;
        if (!self.$ || self.variant !== "glass") return;
        var r = el.getBoundingClientRect();
        el.style.setProperty("--dpdi-mx", Math.round(self._px - r.left) + "px");
        el.style.setProperty("--dpdi-my", Math.round(self._py - r.top) + "px");
        el.classList.add("dpdi-lit");
      });
    });
    this._on(el, "pointerleave", function () {
      el.classList.remove("dpdi-lit");
    });

    this._on(el, "pointerover", function (e) {
      if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      var t = e.target.closest ? e.target.closest("[data-dpdi-tip]") : null;
      if (!t || !el.contains(t) || t === self._tipFor) return;
      clearTimeout(self._tipTimer);
      self._tipTimer = setTimeout(function () {
        self._showTip(t);
      }, self._tipFor ? 60 : 320);
    });
    this._on(el, "pointerout", function (e) {
      var to = e.relatedTarget;
      var t = e.target.closest ? e.target.closest("[data-dpdi-tip]") : null;
      if (!t) return;
      if (to && t.contains(to)) return;
      clearTimeout(self._tipTimer);
      var next = to && to.closest ? to.closest("[data-dpdi-tip]") : null;
      if (!next || !el.contains(next)) self._hideTip();
    });
    this._on(el, "focusin", function (e) {
      var t = e.target;
      var v = false;
      try {
        v = t.matches(":focus-visible");
      } catch (err) {
        v = true;
      }
      if (v && t.hasAttribute("data-dpdi-tip")) self._showTip(t);
    });
    this._on(el, "focusout", function () {
      self._hideTip();
    });
    this._on(el, "keydown", function (e) {
      if (e.key === "Escape") self._hideTip();
    });
    this._on(doc, "pointerdown", function (e) {
      if (self._tipFor && !self._tipFor.contains(e.target)) self._hideTip();
    });
  };

  P._observe = function () {
    var self = this;
    var pending = 0;
    function schedule() {
      if (pending) return;
      pending = (global.requestAnimationFrame || setTimeout)(function () {
        pending = 0;
        if (!self.el) return;
        if (!self.opts.lang) {
          var l = detectLang(self.el);
          if (l !== self.lang) self.setLang(l, true);
        }
        self.refreshTheme();
      });
    }
    if (typeof MutationObserver === "function") {
      var mo = new MutationObserver(schedule);
      var opts = { attributes: true, attributeFilter: ["lang", "dir", "class", "style", "data-theme", "data-bs-theme"] };
      mo.observe(doc.documentElement, opts);
      if (doc.body) mo.observe(doc.body, opts);
      var host = this.el.parentElement && this.el.parentElement.closest("[lang]");
      if (host && host !== doc.documentElement) mo.observe(host, opts);
      this._observers.push(mo);
    }
    if (typeof ResizeObserver === "function") {
      var ro = new ResizeObserver(function () {
        self._placeIndicator(true);
      });
      ro.observe(this.el);
      this._observers.push(ro);
    }
    if (global.matchMedia) {
      var mq = global.matchMedia("(prefers-color-scheme: dark)");
      if (mq.addEventListener) {
        mq.addEventListener("change", schedule);
        this._listeners.push([mq, "change", schedule]);
      }
    }
  };

  /* ---------- Tooltip ---------- */

  P._showTip = function (target) {
    var tip = this.$.tip;
    var text = target.getAttribute("data-dpdi-tip");
    if (!text) return;
    clearTimeout(this._tipTimer);
    if (this._tipFor && this._tipFor !== target) this._tipFor.removeAttribute("aria-describedby");
    this._tipFor = target;
    tip.textContent = text;
    tip.hidden = false;
    tip.classList.remove("dpdi-show");
    if (!target.hasAttribute("aria-label") || target.classList.contains("dpdi-info")) target.setAttribute("aria-describedby", tip.id);

    var rr = this.el.getBoundingClientRect();
    var tr = target.getBoundingClientRect();
    var tw = tip.offsetWidth;
    var th = tip.offsetHeight;
    var anchor = target.classList.contains("dpdi-row") ? target.querySelector(".dpdi-name") || target : target;
    var ar = anchor === target ? tr : anchor.getBoundingClientRect();
    var left = ar.left - rr.left + ar.width / 2 - tw / 2;
    if (anchor !== target) left = this.lang === "ar" ? ar.right - rr.left - tw : ar.left - rr.left;
    left = Math.max(0, Math.min(left, rr.width - tw));
    var top = tr.top - rr.top - th - 6;
    if (top < 0 && tr.bottom - rr.top + 6 + th <= rr.height) top = tr.bottom - rr.top + 6;
    tip.style.left = Math.round(left) + "px";
    tip.style.top = Math.round(top) + "px";
    // next frame for the fade
    var raf = global.requestAnimationFrame || setTimeout;
    raf(function () {
      tip.classList.add("dpdi-show");
    });
  };

  P._hideTip = function () {
    clearTimeout(this._tipTimer);
    if (!this.$ || !this.$.tip) return;
    if (this._tipFor) this._tipFor.removeAttribute("aria-describedby");
    this._tipFor = null;
    this.$.tip.classList.remove("dpdi-show");
    this.$.tip.hidden = true;
  };

  /* ---------- State ---------- */

  P.toggle = function (id) {
    var sel = this.state.selected.slice();
    var i = sel.indexOf(id);
    if (i === -1) sel.push(id);
    else sel.splice(i, 1);
    this.setState({ selected: sel });
  };

  P.setState = function (patch) {
    patch = patch || {};
    var ids = this.model.cats.map(function (c) {
      return c.id;
    });
    if (patch.selected) {
      this.state.selected = patch.selected.map(String).filter(function (id, i, a) {
        return ids.indexOf(id) !== -1 && a.indexOf(id) === i;
      });
    }
    if (patch.reduction != null) {
      this.state.reduction = Math.min(100, Math.max(0, Math.round(num(patch.reduction))));
    }
    this.render(false);
    return this;
  };

  P.reset = function () {
    this.state = { selected: this.model.defaults.selected.slice(), reduction: this.model.defaults.reduction };
    this.render(false);
    return this;
  };

  P.update = function (data) {
    this.model = normalize(data, this.max);
    var ids = this.model.cats.map(function (c) {
      return c.id;
    });
    var kept = this.state.selected.filter(function (id) {
      return ids.indexOf(id) !== -1;
    });
    this.state.selected = kept.length ? kept : this.model.defaults.selected.slice();
    this._rebuild();
    return this;
  };

  P.setLang = function (lang, auto) {
    if (!STRINGS[lang]) return this;
    if (!auto) this.opts.lang = lang;
    if (lang === this.lang) return this;
    this.lang = lang;
    this._rebuild();
    return this;
  };

  P.setVariant = function (variant) {
    this.variant = variant === "glass" ? "glass" : "flat";
    this.opts.variant = this.variant;
    this._applyVariant();
    this._placeIndicator(true);
    return this;
  };

  P._applyVariant = function () {
    var glass = this.variant === "glass";
    this.el.classList.toggle("dpdi--glass", glass);
    if (!glass) {
      this.el.classList.remove("dpdi-lit");
      this.el.style.removeProperty("--dpdi-mx");
      this.el.style.removeProperty("--dpdi-my");
    }
  };

  /* Glass variant: slide the lens-shaped indicator under the active quick option. */
  P._placeIndicator = function (noAnim) {
    var $ = this.$;
    if (!$ || !$.ind || this.variant !== "glass") return;
    var s = this.state;
    var ind = $.ind;
    var btn = null;
    if (s.selected.length) {
      $.quick.forEach(function (b) {
        if (Number(b.getAttribute("data-v")) === s.reduction) btn = b;
      });
    }
    if (!btn || !btn.offsetWidth) {
      ind.classList.remove("dpdi-on");
      return;
    }
    var wasOn = ind.classList.contains("dpdi-on");
    var left = btn.offsetLeft;
    var moved = wasOn && parseFloat(ind.style.left) !== left;
    ind.classList.toggle("dpdi-noanim", !!noAnim || !wasOn);
    ind.style.left = left + "px";
    ind.style.width = btn.offsetWidth + "px";
    ind.classList.add("dpdi-on");
    if (moved && !noAnim && !reduceMotion()) {
      ind.classList.remove("dpdi-squish");
      void ind.offsetWidth;
      ind.classList.add("dpdi-squish");
    }
  };

  P.setRiskModel = function (model) {
    this.riskModel = model || null;
    this.risk = { state: "off", result: null };
    this.riskSeq++;
    this.render(true);
    return this;
  };

  P._rebuild = function () {
    this._hideTip();
    var hadRisk = this.risk;
    this._build();
    this.refreshTheme();
    this.risk = hadRisk;
    this.render(true);
  };

  P.refreshTheme = function () {
    var t = this.opts.theme;
    var dark = t === "dark";
    if (t !== "dark" && t !== "light" && global.getComputedStyle) {
      var parts = (global.getComputedStyle(this.el).color.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
      if (parts.length === 3) dark = luminance(parts) > 0.4;
    }
    this.el.classList.toggle("dpdi--dark", dark);
  };

  /* ---------- Calculation ---------- */

  P.getScenario = function () {
    var m = this.model;
    var s = this.state;
    var r = s.reduction / 100;
    var sel = m.cats.filter(function (c) {
      return s.selected.indexOf(c.id) !== -1;
    });
    var selFines = sum(sel, "fines");
    var savings = Math.round(selFines * r);
    var avoided = sum(sel, "count") * r;
    return {
      driverId: m.driverId,
      periodMonths: m.months,
      reduction: r,
      categories: m.cats.map(function (c) {
        var on = s.selected.indexOf(c.id) !== -1;
        return {
          id: c.id,
          count: c.count,
          fines: c.fines,
          selected: on,
          simulatedCount: on ? c.count * (1 - r) : c.count,
          simulatedFines: on ? c.fines * (1 - r) : c.fines
        };
      }),
      totals: { fines: m.total, violations: m.totalCount },
      savings: savings,
      savingsShare: m.total > 0 ? savings / m.total : 0,
      violationsAvoided: avoided,
      remainingFines: Math.max(0, m.total - savings)
    };
  };

  /* ---------- Render ---------- */

  P.render = function (instant) {
    var self = this;
    var L = this.t;
    var m = this.model;
    var s = this.state;
    var $ = this.$;
    var sc = this.getScenario();
    var r = sc.reduction;
    var sel = m.cats.filter(function (c) {
      return s.selected.indexOf(c.id) !== -1;
    });
    var off = sel.length === 0;

    // A. Rows and bars
    m.cats.forEach(function (c) {
      var row = $.rows[c.id];
      if (!row) return;
      var on = s.selected.indexOf(c.id) !== -1;
      var share = m.total > 0 ? (c.fines / m.total) * 100 : 0;
      var save = on ? share * r : 0;
      var keep = share - save;
      row.setAttribute("aria-pressed", on ? "true" : "false");
      var keepEl = row.querySelector(".dpdi-bar-keep");
      var saveEl = row.querySelector(".dpdi-bar-save");
      keepEl.style.inlineSize = keep.toFixed(2) + "%";
      saveEl.style.inlineSize = save.toFixed(2) + "%";
      saveEl.classList.toggle("dpdi-gap", save > 0 && keep > 0.01);
      var avg = c.count > 0 ? c.fines / c.count : 0;
      row.setAttribute(
        "data-dpdi-tip",
        fill(L.rowTip, { share: fmtPct(share), avg: self._money(avg), act: on ? L.actRemove : L.actAdd })
      );
      var trendEl = row.querySelector(".dpdi-trend");
      row.setAttribute(
        "aria-label",
        [
          self._label(c),
          L.violations(c.count),
          self._money(c.fines),
          trendEl && (trendEl.getAttribute("data-dpdi-tip") || "").replace(/\.\s*$/, ""),
          on ? L.selected : L.notSelected
        ]
          .filter(Boolean)
          .join(", ")
      );
    });

    // B. Simulator
    $.sim.classList.toggle("dpdi-off", off);
    $.simLabel.textContent = off
      ? L.whatIfNone
      : sel.length === 1
      ? fill(L.whatIfOne, { name: this._phrase(sel[0]) })
      : sel.length === 2
      ? L.whatIfTwo
      : fill(L.whatIfMany, { n: sel.length });
    $.simVal.textContent = off ? "" : s.reduction + "%";
    $.range.disabled = off;
    if (String($.range.value) !== String(s.reduction)) $.range.value = s.reduction;
    $.range.setAttribute("aria-valuetext", s.reduction + "%");
    $.range.style.setProperty("--dpdi-r", String(r));
    $.quick.forEach(function (b) {
      b.disabled = off;
      b.setAttribute("aria-pressed", !off && Number(b.getAttribute("data-v")) === s.reduction ? "true" : "false");
    });
    this._placeIndicator(instant);

    // C. Savings
    var pct = sc.savingsShare * 100;
    this._approx = Math.abs(sc.violationsAvoided - Math.round(sc.violationsAvoided)) > 1e-9;
    if (this.variant === "glass" && !instant && this._lastSavings != null && sc.savings !== this._lastSavings && !reduceMotion()) {
      $.big.classList.remove("dpdi-shine");
      void $.big.offsetWidth;
      $.big.classList.add("dpdi-shine");
    }
    this._lastSavings = sc.savings;
    this.tweens.savings.to(sc.savings, instant);
    this.tweens.pct.to(pct, instant);
    this.tweens.avoided.to(sc.violationsAvoided, instant);
    this.tweens.remaining.to(sc.remainingFines, instant);
    $.pct.classList.toggle("dpdi-pos", sc.savings > 0);

    // D. Insight
    this._renderInsight(sel, r, sc.savings);

    // Live summary for screen readers (debounced so slider drags do not chatter).
    clearTimeout(this._liveTimer);
    this._liveTimer = setTimeout(function () {
      if (self.$ && self.$.live) self.$.live.textContent = fill(L.live, { amount: self._money(sc.savings), pct: fmtPct(pct) });
    }, instant ? 0 : 700);

    // E. Optional SAS risk prediction
    this._renderRisk();
    if (!instant || this.risk.state === "off") this._requestRisk(sc);

    if (!instant) {
      var detail = sc;
      if (typeof this.opts.onChange === "function") {
        try {
          this.opts.onChange(detail);
        } catch (err) {
          /* host callback errors must not break the card */
        }
      }
      if (typeof global.CustomEvent === "function") {
        this.el.dispatchEvent(new CustomEvent("dpdi:change", { bubbles: true, detail: detail }));
      }
    }
  };

  P._renderInsight = function (sel, r, savings) {
    var L = this.t;
    var m = this.model;
    var el = this.$.insight;
    if (!m.cats.length) {
      el.textContent = "";
      return;
    }
    var list = sel.length ? sel : [m.cats[0]];
    var share = m.total > 0 ? (sum(list, "fines") / m.total) * 100 : 0;
    // Name up to two behaviours; summarise three or more so the sentence stays within two lines.
    var names = list.length > 2 ? fill(L.habits, { n: list.length }) : this._names(list);
    var fact = fillHTML(list.length > 1 ? L.representsMany : L.represents, {
      Names: esc(cap(names)),
      names: esc(names),
      share: "<b>" + esc(fmtPct(share)) + "</b>"
    });
    var next;
    var tip = "";
    if (!sel.length) next = esc(L.tapToSee);
    else if (r === 0) next = esc(L.moveSlider);
    else {
      var many = sel.length > 1 ? "m" : "";
      var pc = Math.round(r * 100);
      var key = pc === 100 ? "act100" : pc === 50 ? "act50" : pc === 25 ? "act25" : "actN";
      var action = fill(L[key + many], { r: pc + "%" });
      next = fillHTML(L.couldSave, {
        Action: esc(cap(action)),
        action: esc(action),
        amount: "<b>" + esc(this._money(savings)) + "</b>"
      });
      if (sel.length === 1 && sel[0].tip) tip = txt(sel[0].tip, this.lang);
    }
    var base = fact + " " + next;
    el.innerHTML = tip ? base + ' <span class="dpdi-tipline">' + esc(tip) + "</span>" : base;
    // Keep to two lines: drop the coaching tip if it would be clipped.
    if (tip && el.scrollHeight > el.clientHeight + 1) el.innerHTML = base;
    // If even the core sentence is clamped (very narrow hosts), expose it in full on hover.
    if (el.scrollHeight > el.clientHeight + 1) el.setAttribute("data-dpdi-tip", el.textContent);
    else el.removeAttribute("data-dpdi-tip");
  };

  /* ---------- Optional SAS Driver Risk Score integration ---------- */

  function validRisk(res) {
    return (
      !!res &&
      res.validated === true &&
      typeof res.relativeChange === "number" &&
      isFinite(res.relativeChange) &&
      !!res.model &&
      typeof res.model.name === "string" &&
      res.model.name.length > 0
    );
  }

  P._requestRisk = function (sc) {
    var model = this.riskModel;
    var self = this;
    if (!model || typeof model.predict !== "function") {
      this.risk = { state: "off", result: null };
      this._renderRisk();
      return;
    }
    clearTimeout(this._riskTimer);
    var seq = ++this.riskSeq;
    if (!sc.categories.some(function (c) { return c.selected; }) || sc.reduction === 0) {
      if (this._riskAbort) this._riskAbort.abort();
      this.risk = { state: "idle", result: null };
      this._renderRisk();
      return;
    }
    this.risk = { state: "pending", result: this.risk.result };
    this._renderRisk();
    this._riskTimer = setTimeout(function () {
      if (self._riskAbort) self._riskAbort.abort();
      var ac = typeof AbortController === "function" ? new AbortController() : null;
      self._riskAbort = ac;
      Promise.resolve()
        .then(function () {
          return model.predict(sc, { signal: ac ? ac.signal : null, lang: self.lang });
        })
        .then(
          function (res) {
            if (seq !== self.riskSeq || !self.$) return;
            self.risk = validRisk(res) ? { state: "ok", result: res } : { state: "none", result: null };
            self._renderRisk();
          },
          function () {
            if (seq !== self.riskSeq || !self.$) return;
            self.risk = { state: "none", result: null };
            self._renderRisk();
          }
        );
    }, model.debounce == null ? 350 : model.debounce);
  };

  P._renderRisk = function () {
    var $ = this.$;
    var L = this.t;
    var st = this.risk.state;
    if (!this.riskModel || st === "off") {
      $.risk.hidden = true;
      return;
    }
    $.risk.hidden = false;
    var res = this.risk.result;
    $.risk.setAttribute("data-state", st === "pending" && res ? "ok" : st);
    if (res && (st === "ok" || st === "pending")) {
      var pc = res.relativeChange * 100;
      var sign = pc < 0 ? "−" : pc > 0 ? "+" : "";
      $.risk.setAttribute("data-dir", pc > 0 ? "up" : "down");
      $.riskV.textContent = sign + Math.abs(pc).toFixed(Math.abs(pc) < 10 ? 1 : 0) + "%";
      var name = res.model.name + (res.model.version ? " " + res.model.version : "");
      $.riskSrc.textContent = name;
      var tip = fill(L.riskTip, { model: name });
      if (res.interval && isFinite(res.interval[0]) && isFinite(res.interval[1])) {
        var f = function (v) {
          v = v * 100;
          return (v < 0 ? "−" : v > 0 ? "+" : "") + Math.abs(v).toFixed(1) + "%";
        };
        tip += " " + fill(L.riskRange, { lo: f(res.interval[0]), hi: f(res.interval[1]) });
      }
      $.risk.setAttribute("data-dpdi-tip", tip);
      $.riskV.style.opacity = st === "pending" ? "0.5" : "";
    } else {
      $.riskV.style.opacity = "";
      $.riskV.textContent = "";
      $.riskSrc.textContent = st === "pending" ? L.riskPending : st === "idle" ? L.riskIdle : L.riskNone;
      $.risk.removeAttribute("data-dpdi-tip");
    }
  };

  /* ---------- Teardown ---------- */

  P.destroy = function () {
    this._hideTip();
    clearTimeout(this._liveTimer);
    clearTimeout(this._riskTimer);
    if (this._riskAbort) this._riskAbort.abort();
    this.riskSeq++;
    for (var k in this.tweens) this.tweens[k].stop();
    this._listeners.forEach(function (l) {
      l[0].removeEventListener(l[1], l[2], l[3]);
    });
    this._observers.forEach(function (o) {
      o.disconnect();
    });
    this._listeners = [];
    this._observers = [];
    this.el.innerHTML = "";
    this.el.classList.remove("dpdi", "dpdi--dark", "dpdi--glass", "dpdi-lit");
    this.el.style.removeProperty("--dpdi-mx");
    this.el.style.removeProperty("--dpdi-my");
    ["dir", "lang", "role", "aria-labelledby"].forEach(function (a) {
      this.el.removeAttribute(a);
    }, this);
    if (instances) instances.delete(this.el);
    this.$ = null;
  };

  /* ------------------------------------------------------------------ */
  /* Public API                                                         */
  /* ------------------------------------------------------------------ */

  function mount(el, opts) {
    if (typeof el === "string") el = doc.querySelector(el);
    return new Insights(el, opts);
  }

  function autoMount() {
    Array.prototype.forEach.call(doc.querySelectorAll("[data-dpdi]"), function (el) {
      if (instances && instances.get(el)) return;
      var src = el.getAttribute("data-dpdi-source") || "DPDI_DATA";
      mount(el, {
        data: global[src],
        lang: el.getAttribute("data-dpdi-lang") || undefined,
        variant: el.getAttribute("data-dpdi-variant") || undefined
      });
    });
  }

  global.DPDriverInsights = {
    version: VERSION,
    mount: mount,
    autoMount: autoMount,
    get: function (el) {
      return instances ? instances.get(el) || null : null;
    },
    strings: STRINGS
  };

  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", autoMount);
  else autoMount();
})(window, document);
