/* ==========================================================================
   Token activity — usage dashboard
   Vanilla JS. No dependencies, no build step.

   Styles:
     codex          — pitch-black profile, stats pill, contribution heatmap.
     codex-usage    — balance card with remaining limits and credits.
     claude-model   — charcoal usage card with limits, session and breakdown.
     claude-tokens  — terminal insights card with stat grid and activity matrix.
   ========================================================================== */
(function () {
  "use strict";

  /* ----------------------------- constants ----------------------------- */
  var YEAR = 2026;
  var DAYS = 365;
  var COLS = 53;
  var ROWS = 7;
  var CELL = 11;
  var GAP = 3;
  var OFFSET = new Date(YEAR, 0, 1).getDay(); // Thursday = 4
  var PEAK_IDX = Math.round((new Date(YEAR, 9, 14) - new Date(YEAR, 0, 1)) / 86400000);

  var THEMES = ["light", "dark"];
  var HEAT_COLORS = {
    dark: { 0: "#1C1C1E", 1: "#60A5FA", 2: "#3B82F6", 3: "#1D4ED8", 4: "#1E3A8A" },
    light: { 0: "#E1E4EA", 1: "#93C5FD", 2: "#3B82F6", 3: "#1D4ED8", 4: "#1E3A8A" }
  };
  var PALETTE = ["#B84A39", "#3B6E8C", "#3A7D5C", "#7A4988", "#B5652A", "#4C51BF"];
  var VIEWS = ["daily", "weekly", "cumulative"];
  var STYLES = ["codex", "codex-usage", "claude-model", "claude-tokens"];
  var RANGES = ["24h", "7d", "30d"];
  var FILTERS = ["All", "Opus", "Sonnet"];
  var RANGE_KEY = { "24h": "share24", "7d": "share7", "30d": "share30" };
  var MODEL_FACTOR = { All: 1, Opus: 1.12, Sonnet: 0.78 };

  var TK_TIMEFRAMES = ["7d", "30d", "all"];
  var TK_MODEL_FILTERS = ["All", "Sonnet", "Opus"];
  var TK_TIMEFRAME_MULT = {
    "7d": { total: 0.22, sessions: 0.2, messages: 0.21, days: 0.3 },
    "30d": { total: 1, sessions: 1, messages: 1, days: 1 },
    "all": { total: 3.6, sessions: 3.4, messages: 3.6, days: 3.9 }
  };
  var TK_MODEL_MULT = { All: 1, Sonnet: 0.62, Opus: 0.38 };
  var TK_MODELS = [
    { name: "Claude Sonnet 4", key: "Sonnet", share: 0.575, color: "#38BDF8" },
    { name: "Claude Opus 4", key: "Opus", share: 0.325, color: "#0284C7" },
    { name: "Claude Haiku 4", key: "", share: 0.1, color: "#7DD3FC" }
  ];
  var TK_COLORS = {
    dark: { 0: "#454542", 1: "#7DD3FC", 2: "#38BDF8", 3: "#0EA5E9", 4: "#0284C7" },
    light: { 0: "#D6D2C8", 1: "#38BDF8", 2: "#0284C7", 3: "#0369A1", 4: "#075985" }
  };
  var TK_MODEL_COLORS = {
    dark: { Sonnet: "#38BDF8", Opus: "#0284C7", "": "#7DD3FC" },
    light: { Sonnet: "#0284C7", Opus: "#0369A1", "": "#38BDF8" }
  };
  function tkModelColor(m) {
    var set = TK_MODEL_COLORS[state.theme] || TK_MODEL_COLORS.dark;
    return set[m.key] || m.color;
  }
  var TK_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  var TK_HOUR_WEIGHTS = [0.55, 0.42, 0.32, 0.26, 0.28, 0.38, 0.58, 0.84, 1.05, 1.24, 1.38, 1.42, 1.34, 1.3, 1.48, 1.46, 1.38, 1.26, 1.12, 1.0, 0.9, 0.8, 0.7, 0.6];
  var TK_HOUR_MEAN = TK_HOUR_WEIGHTS.reduce(function (a, b) { return a + b; }, 0) / 24;
  var WAR_AND_PEACE_TOKENS = 738000;

  var STORE_KEY = "token-activity:profile:v1";
  var EXPORT_FONT = '"Helvetica Neue", Helvetica, Arial, sans-serif';
  var MONO_FONT = 'Menlo, Consolas, "Courier New", monospace';

  var DEFAULTS = {
    name: "Your Name",
    handle: "@yourhandle",
    initials: "YN",
    color: "",
    style: "codex",
    theme: "dark",
    avatar: "",
    avatarZoom: 1,
    avatarX: 0,
    avatarY: 0,
    peak: 2418940120,
    lifetime: 248600000000,
    longest: 142,
    current: 48,
    density: 92,
    view: "daily",
    codexUsage: {
      limit5: 14,
      reset5: "Resets 1:10 PM",
      limitWeek: 74,
      resetWeek: "Resets Nov 13, 2025 8:10 AM",
      codeReview: 100,
      codeReviewInfo: "Monthly code review allowance remaining.",
      showCodeReview: true,
      credits: 4992,
      creditsHelp: "Use credits to send messages beyond your plan limit",
      creditsInfo: "Credits are used after your plan limit is reached.",
      showCredits: true
    },
    claude: {
      model: "Opus 5",
      limit5: 100,
      reset5: "Resets in 4 hr 23 min",
      limitWeek: 11,
      resetWeek: "Resets Tue 11:59 PM",
      cost: "$34.18",
      apiTime: "5m 12s",
      activeTime: "5m 21s",
      linesAdd: 935,
      linesRemove: 0,
      opusShare: 100,
      cacheHit: 61,
      input: "204",
      output: "75.5k",
      cacheRead: "17.5M",
      cacheWrite: "11M",
      share24: 89,
      share7: 76,
      share30: 64,
      range: "24h",
      modelFilter: "All"
    },
    tokens: {
      sessions: 148,
      messages: 3420,
      total: 42800000,
      activeDays: 24,
      peakHour: "2 PM",
      favoriteModel: "Claude Sonnet 4",
      density: 65,
      tab: "overview",
      modelFilter: "All",
      timeframe: "30d"
    }
  };

  /* ------------------------------ helpers ------------------------------ */
  function el(id) { return document.getElementById(id); }

  var nf = new Intl.NumberFormat("en-US");
  var fmtMD = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
  var fmtMDY = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });

  function clamp(n, min, max) { return Math.min(max, Math.max(min, n)); }

  function trim1(v) { return (Math.round(v * 10) / 10).toFixed(1).replace(/\.0$/, ""); }

  function fmtShort(n) {
    if (!isFinite(n) || n <= 0) return "0";
    if (n >= 1e12) return trim1(n / 1e12) + "T";
    if (n >= 1e9) return trim1(n / 1e9) + "B";
    if (n >= 1e6) return trim1(n / 1e6) + "M";
    if (n >= 1e3) return trim1(n / 1e3) + "K";
    return String(Math.round(n));
  }

  function parseTokens(raw) {
    if (raw == null) return null;
    var s = String(raw).trim().replace(/[,\s_]/g, "").toUpperCase();
    var m = s.match(/^(\d+(?:\.\d+)?)(K|M|B|T)?$/);
    if (!m) return null;
    var mult = { K: 1e3, M: 1e6, B: 1e9, T: 1e12 }[m[2]] || 1;
    var n = parseFloat(m[1]) * mult;
    return isFinite(n) ? Math.round(n) : null;
  }

  function toInt(raw) {
    var n = parseInt(String(raw).replace(/[^\d]/g, ""), 10);
    return isFinite(n) ? Math.max(0, n) : null;
  }

  function hashString(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function avatarColor() {
    if (state.color) return state.color;
    var seed = (state.name || "") + "|" + (state.initials || "");
    return PALETTE[hashString(seed) % PALETTE.length];
  }

  function deriveInitials(name) {
    var words = String(name || "").trim().split(/\s+/).filter(Boolean);
    if (!words.length) return "";
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return (words[0].charAt(0) + words[1].charAt(0)).toUpperCase();
  }

  function pctText(n) { return clamp(Math.round(n), 0, 100) + "%"; }

  function mulberry32(a) {
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* --------------------------- state loading --------------------------- */
  var state = null;
  var initialsAuto = true;

  function sanitizeCodexUsage(raw) {
    var d = DEFAULTS.codexUsage;
    var out = Object.assign({}, d, raw || {});

    // Card text is fixed. Stored or old custom text falls back to the defaults.
    ["reset5", "resetWeek", "codeReviewInfo", "creditsHelp", "creditsInfo"].forEach(function (key) {
      out[key] = d[key];
    });

    ["limit5", "limitWeek", "codeReview"].forEach(function (key) {
      var n = Number(out[key]);
      out[key] = isFinite(n) ? clamp(Math.round(n), 0, 100) : d[key];
    });

    var credits = Number(out.credits);
    out.credits = isFinite(credits) ? clamp(Math.round(credits), 0, 1e12) : d.credits;

    out.showCodeReview = out.showCodeReview !== false;
    out.showCredits = out.showCredits !== false;

    return out;
  }

  function sanitizeClaude(raw) {
    var d = DEFAULTS.claude;
    var out = Object.assign({}, d, raw || {});

    ["model", "reset5", "resetWeek", "cost", "apiTime", "activeTime", "input", "output", "cacheRead", "cacheWrite"].forEach(function (key) {
      if (typeof out[key] !== "string") out[key] = d[key];
    });

    ["limit5", "limitWeek", "opusShare", "cacheHit", "share24", "share7", "share30"].forEach(function (key) {
      var n = Number(out[key]);
      out[key] = isFinite(n) ? clamp(Math.round(n), 0, 100) : d[key];
    });

    ["linesAdd", "linesRemove"].forEach(function (key) {
      var n = Number(out[key]);
      out[key] = isFinite(n) ? Math.max(0, Math.round(n)) : d[key];
    });

    out.range = RANGES.indexOf(out.range) === -1 ? d.range : out.range;
    out.modelFilter = FILTERS.indexOf(out.modelFilter) === -1 ? d.modelFilter : out.modelFilter;

    return out;
  }

  function sanitizeTokens(raw) {
    var d = DEFAULTS.tokens;
    var out = Object.assign({}, d, raw || {});

    if (typeof out.peakHour !== "string") out.peakHour = d.peakHour;
    if (typeof out.favoriteModel !== "string") out.favoriteModel = d.favoriteModel;
    out.peakHour = out.peakHour.slice(0, 16);
    out.favoriteModel = out.favoriteModel.slice(0, 40);

    ["sessions", "messages", "activeDays"].forEach(function (key) {
      var n = Number(out[key]);
      out[key] = isFinite(n) ? clamp(Math.round(n), 0, 1e9) : d[key];
    });

    var total = Number(out.total);
    out.total = isFinite(total) ? clamp(total, 0, 1e15) : d.total;

    var density = Number(out.density);
    out.density = isFinite(density) ? clamp(Math.round(density), 20, 100) : d.density;

    out.tab = out.tab === "models" ? "models" : "overview";
    out.modelFilter = TK_MODEL_FILTERS.indexOf(out.modelFilter) === -1 ? d.modelFilter : out.modelFilter;
    out.timeframe = TK_TIMEFRAMES.indexOf(out.timeframe) === -1 ? d.timeframe : out.timeframe;

    return out;
  }

  function normalizeStyle(value) {
    if (value === "openai") return "codex";
    if (value === "claude") return "claude-model";
    return STYLES.indexOf(value) === -1 ? "codex" : value;
  }

  function sanitize(raw) {
    raw = raw || {};

    return {
      name: typeof raw.name === "string" ? raw.name : DEFAULTS.name,
      handle: typeof raw.handle === "string" ? raw.handle : DEFAULTS.handle,
      initials: typeof raw.initials === "string" ? raw.initials.slice(0, 3) : DEFAULTS.initials,
      color: typeof raw.color === "string" && /^#[0-9a-fA-F]{6}$/.test(raw.color) ? raw.color.toUpperCase() : "",
      style: normalizeStyle(raw.style),
      theme: raw.theme === "light" ? "light" : "dark",
      avatar: typeof raw.avatar === "string" && raw.avatar.indexOf("data:image/") === 0 ? raw.avatar : "",
      avatarZoom: clamp(Number(raw.avatarZoom) || 1, 1, 2.5),
      avatarX: clamp(Number(raw.avatarX) || 0, -50, 50),
      avatarY: clamp(Number(raw.avatarY) || 0, -50, 50),
      peak: clamp(Number(raw.peak) || DEFAULTS.peak, 1e6, 1e15),
      lifetime: clamp(Number(raw.lifetime) || DEFAULTS.lifetime, 0, 1e15),
      longest: raw.longest === undefined || raw.longest === null || raw.longest === "" ? DEFAULTS.longest : clamp(Math.round(Number(raw.longest) || 0), 0, 100000),
      current: raw.current === undefined || raw.current === null || raw.current === "" ? DEFAULTS.current : clamp(Math.round(Number(raw.current) || 0), 0, 100000),
      density: clamp(Math.round(Number(raw.density) || DEFAULTS.density), 50, 100),
      view: VIEWS.indexOf(raw.view) === -1 ? "daily" : raw.view,
      codexUsage: sanitizeCodexUsage(raw.codexUsage),
      claude: sanitizeClaude(raw.claude),
      tokens: sanitizeTokens(raw.tokens)
    };
  }

  function fromQuery(q) {
    var patch = {};
    var name = q.get("name");
    var handle = q.get("handle");
    var initials = q.get("initials");
    var color = q.get("color");
    var style = q.get("style");
    var theme = q.get("theme");
    var peak = parseTokens(q.get("peak"));
    var lifetime = parseTokens(q.get("lifetime"));
    var longest = toInt(q.get("longest"));
    var current = toInt(q.get("current"));
    var density = toInt(q.get("density"));
    var view = q.get("view");
    var tSessions = toInt(q.get("tSessions"));
    var tMessages = toInt(q.get("tMessages"));
    var tTotal = parseTokens(q.get("tTotal"));
    var tActiveDays = toInt(q.get("tActiveDays"));
    var tPeakHour = q.get("tPeakHour");
    var tFavorite = q.get("tFavorite");
    var tDensity = toInt(q.get("tDensity"));
    var tTab = q.get("tTab");
    var tModelFilter = q.get("tModelFilter");
    var tTimeframe = q.get("tTimeframe");

    if (name !== null) patch.name = name;
    if (handle !== null) patch.handle = handle;
    if (initials !== null) patch.initials = initials;
    if (color !== null) patch.color = color;
    if (style !== null) patch.style = style;
    if (theme === "light" || theme === "dark") patch.theme = theme;
    if (peak !== null) patch.peak = peak;
    if (lifetime !== null) patch.lifetime = lifetime;
    if (longest !== null) patch.longest = longest;
    if (current !== null) patch.current = current;
    if (density !== null) patch.density = density;
    if (view !== null) patch.view = view;

    var tokensPatch = {};
    if (tSessions !== null) tokensPatch.sessions = tSessions;
    if (tMessages !== null) tokensPatch.messages = tMessages;
    if (tTotal !== null) tokensPatch.total = tTotal;
    if (tActiveDays !== null) tokensPatch.activeDays = tActiveDays;
    if (tPeakHour !== null) tokensPatch.peakHour = tPeakHour;
    if (tFavorite !== null) tokensPatch.favoriteModel = tFavorite;
    if (tDensity !== null) tokensPatch.density = tDensity;
    if (tTab !== null) tokensPatch.tab = tTab;
    if (tModelFilter !== null) tokensPatch.modelFilter = tModelFilter;
    if (tTimeframe !== null) tokensPatch.timeframe = tTimeframe;
    if (Object.keys(tokensPatch).length) patch.tokens = tokensPatch;

    return patch;
  }

  function loadState() {
    var base = {};

    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) base = JSON.parse(raw) || {};
    } catch (e) { /* storage may be blocked */ }

    try {
      var q = new URLSearchParams(location.search);
      var hasParams = false;
      q.forEach(function () { hasParams = true; });
      if (hasParams) {
        var patch = fromQuery(q);
        if (patch.tokens) patch.tokens = Object.assign({}, base.tokens || {}, patch.tokens);
        base = Object.assign({}, base, patch);
      }
    } catch (e) { /* ignore malformed URLs */ }

    state = sanitize(base);
    initialsAuto = state.initials === deriveInitials(state.name);
  }

  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
    scheduleUrl();
  }

  var urlTimer = null;

  function scheduleUrl() {
    clearTimeout(urlTimer);
    urlTimer = setTimeout(writeUrl, 250);
  }

  // The URL carries the profile, the style and the Claude token usage stats.
  // Large values (the avatar image and the Claude model usage panel) stay in
  // localStorage only.
  function shareQuery() {
    var q = new URLSearchParams();
    q.set("name", state.name);
    q.set("handle", state.handle);
    q.set("initials", state.initials);
    q.set("peak", fmtShort(state.peak));
    q.set("lifetime", fmtShort(state.lifetime));
    q.set("longest", String(state.longest));
    q.set("current", String(state.current));
    q.set("density", String(state.density));
    q.set("view", state.view);
    q.set("style", state.style);
    q.set("theme", state.theme);
    if (state.color) q.set("color", state.color);
    var tk = state.tokens;
    q.set("tSessions", String(tk.sessions));
    q.set("tMessages", String(tk.messages));
    q.set("tTotal", fmtShort(tk.total));
    q.set("tActiveDays", String(tk.activeDays));
    q.set("tPeakHour", tk.peakHour);
    q.set("tFavorite", tk.favoriteModel);
    q.set("tDensity", String(tk.density));
    q.set("tTab", tk.tab);
    q.set("tModelFilter", tk.modelFilter);
    q.set("tTimeframe", tk.timeframe);
    return q.toString();
  }

  function writeUrl() {
    try {
      history.replaceState(null, "", location.pathname + "?" + shareQuery());
    } catch (e) { /* file:// or sandboxed contexts */ }
  }

  /* ---------------------------- data model ---------------------------- */
  var baseDays = (function () {
    var rnd = mulberry32(20260101);
    var out = [];
    for (var i = 0; i < DAYS; i++) {
      out.push({ date: new Date(YEAR, 0, 1 + i), r: rnd(), b: rnd(), t: rnd() });
    }
    return out;
  })();

  var EMPTY_ORDER = baseDays.map(function (_, i) { return i; }).sort(function (a, b) {
    return baseDays[a].r - baseDays[b].r;
  });

  var dailyCounts = [];
  var weeklySums = [];
  var cumulativeSeries = [];

  function colOf(i) { return Math.floor((i + OFFSET) / ROWS); }

  function colMonday(col) {
    for (var k = 0; k < ROWS; k++) {
      var i = col * ROWS - OFFSET + k;
      if (i >= 0 && i < DAYS && baseDays[i].date.getDay() === 1) return baseDays[i].date;
    }
    var first = Math.max(0, col * ROWS - OFFSET);
    return baseDays[Math.min(first, DAYS - 1)].date;
  }

  function colSunday(col) {
    var mon = colMonday(col);
    var d = new Date(mon.getTime());
    d.setDate(d.getDate() + 6);
    return d;
  }

  function buildCounts() {
    var counts = new Array(DAYS);
    var peakTop = Math.max(1.6e9 + 1, state.peak * 0.97);
    var quiet = clamp(Math.round(DAYS * (1 - state.density / 100)), 0, DAYS - 1);
    var isEmpty = new Uint8Array(DAYS);

    for (var k = 0; k < quiet; k++) isEmpty[EMPTY_ORDER[k]] = 1;

    for (var i = 0; i < DAYS; i++) {
      if (i === PEAK_IDX) { counts[i] = Math.round(state.peak); continue; }
      if (isEmpty[i]) { counts[i] = 0; continue; }

      var d = baseDays[i];
      var v;
      if (d.b < 0.4) v = 100e6 + d.t * 300e6;
      else if (d.b < 0.72) v = 400e6 + d.t * 500e6;
      else if (d.b < 0.92) v = 900e6 + d.t * 700e6;
      else v = 1.6e9 + d.t * (peakTop - 1.6e9);

      counts[i] = Math.round(v);
    }
    return counts;
  }

  function buildWeekly(counts) {
    var sums = new Array(COLS).fill(0);
    for (var i = 0; i < DAYS; i++) sums[colOf(i)] += counts[i];
    return sums;
  }

  function buildCumulative(counts) {
    var raw = new Array(DAYS).fill(0);
    var total = 0;
    for (var i = 0; i < DAYS; i++) { total += counts[i]; raw[i] = total; }
    var factor = total > 0 ? state.lifetime / total : 0;
    return raw.map(function (v) { return v * factor; });
  }

  function levelForDaily(value) {
    if (value <= 0) return 0;
    if (value >= 1.6e9) return 4;
    if (value >= 900e6) return 3;
    if (value >= 400e6) return 2;
    return 1;
  }

  /* ------------------------------ tooltip ------------------------------ */
  var tip = el("tip");
  var lastCell = null;
  var lastTkCell = null;

  function placeTip(x, y) {
    var pad = 8;
    var w = tip.offsetWidth;
    var h = tip.offsetHeight;
    var below = y - h - 14 < pad;

    tip.classList.toggle("below", below);
    tip.style.left = clamp(x, w / 2 + pad, window.innerWidth - w / 2 - pad) + "px";
    tip.style.top = (below ? y + 18 : y - 12) + "px";
  }

  function showTip(html, x, y) {
    tip.innerHTML = html;
    tip.classList.add("show");
    placeTip(x, y);
  }

  function hideTip() {
    tip.classList.remove("show");
    lastCell = null;
    lastTkCell = null;
  }

  /* ------------------------------- grid -------------------------------- */
  var grid = el("grid");
  var cells = [];

  function buildGrid() {
    for (var i = 0; i < COLS * ROWS; i++) {
      var cell = document.createElement("div");
      cell.className = "cell";
      var day = i - OFFSET;
      if (day >= 0 && day < DAYS) cell.dataset.day = String(day);
      else cell.classList.add("blank");
      grid.appendChild(cell);
      cells.push(cell);
    }

    var months = el("months");
    for (var m = 0; m < 12; m++) {
      var d = new Date(YEAR, m, 1);
      var idx = Math.round((d - new Date(YEAR, 0, 1)) / 86400000);
      var col = Math.floor((idx + OFFSET) / ROWS);
      var span = document.createElement("span");
      span.className = "month";
      span.textContent = d.toLocaleDateString("en-US", { month: "short" });
      span.style.left = col * (CELL + GAP) + "px";
      months.appendChild(span);
    }
  }

  function paintGrid() {
    var heat = HEAT_COLORS[state.theme] || HEAT_COLORS.dark;
    for (var i = 0; i < DAYS; i++) {
      var cell = cells[i + OFFSET];
      if (!cell) continue;
      cell.style.background = heat[levelForDaily(dailyCounts[i])];
      cell.classList.toggle("peak", i === PEAK_IDX);
    }
  }

  function dailyTipHTML(i) {
    var day = baseDays[i];
    var count = dailyCounts[i];
    var title = fmtMDY.format(day.date);
    var value = count > 0 ? nf.format(count) + " tokens" : "No activity";
    var html = '<div class="t">' + title + '</div><div class="v">' + value + "</div>";
    if (i === PEAK_IDX) html += '<div class="peak-note">Peak day</div>';
    return html;
  }

  grid.addEventListener("mousemove", function (e) {
    if (state.style !== "codex") return;
    var cell = e.target.closest(".cell[data-day]");
    if (!cell) { hideTip(); return; }
    if (cell !== lastCell) {
      lastCell = cell;
      showTip(dailyTipHTML(Number(cell.dataset.day)), e.clientX, e.clientY);
    } else {
      placeTip(e.clientX, e.clientY);
    }
  });

  grid.addEventListener("mouseleave", hideTip);

  /* ------------------------------ avatars ------------------------------ */
  function paintAvatar(boxId, imgId) {
    var box = el(boxId);
    var img = el(imgId);
    if (!box || !img) return;

    box.style.background = avatarColor();
    box.querySelector(".avatar-initials").textContent = (state.initials || "").toUpperCase() || "\u2014";

    if (state.avatar) {
      if (img.getAttribute("src") !== state.avatar) img.src = state.avatar;
      img.hidden = false;
      img.style.setProperty("--az", String(state.avatarZoom));
      img.style.setProperty("--ax", state.avatarX + "%");
      img.style.setProperty("--ay", state.avatarY + "%");
    } else {
      img.hidden = true;
      img.removeAttribute("src");
    }
  }

  function renderProfile() {
    el("name").textContent = state.name || "";
    el("handle").textContent = state.handle || "";
    paintAvatar("avatar", "avatarImg");
    paintAvatar("badgeAvatar", "badgeAvatarImg");
  }

  function renderStats() {
    el("s-lifetime").textContent = fmtShort(state.lifetime);

    var peakStat = el("s-peak");
    peakStat.textContent = peakExact ? nf.format(state.peak) : fmtShort(state.peak);
    peakStat.classList.toggle("exact", peakExact);
    peakStat.title = nf.format(state.peak) + " tokens";

    el("s-longest").textContent = state.longest + (state.longest === 1 ? " day" : " days");
    el("s-current").textContent = state.current + (state.current === 1 ? " day" : " days");
  }

  /* -------------------------- Codex usage render ----------------------- */
  // Remaining percentage drives the bar color. The hue moves smoothly from
  // coral red at 0% through orange and gold to green at 100%, while the
  // brightness stays about the same everywhere (CIELAB L* stays near 64-74).
  // Stops are evenly spaced every 5%, so there are no sudden color jumps.
  var BAR_STOPS = [
    [0, 251, 110, 111],
    [5, 251, 119, 104],
    [10, 251, 127, 97],
    [15, 251, 134, 90],
    [20, 251, 140, 81],
    [25, 252, 146, 70],
    [30, 252, 151, 54],
    [35, 250, 157, 34],
    [40, 243, 163, 35],
    [45, 236, 169, 35],
    [50, 228, 174, 35],
    [55, 219, 178, 35],
    [60, 209, 182, 35],
    [65, 198, 185, 35],
    [70, 186, 187, 35],
    [75, 171, 189, 34],
    [80, 154, 191, 34],
    [85, 133, 193, 33],
    [90, 110, 193, 53],
    [95, 83, 193, 71],
    [100, 44, 192, 86]
  ];

  function barColor(pct) {
    var p = clamp(Number(pct) || 0, 0, 100);
    var a = BAR_STOPS[0];
    var b = BAR_STOPS[BAR_STOPS.length - 1];
    for (var i = 0; i < BAR_STOPS.length - 1; i++) {
      if (p >= BAR_STOPS[i][0] && p <= BAR_STOPS[i + 1][0]) {
        a = BAR_STOPS[i];
        b = BAR_STOPS[i + 1];
        break;
      }
    }
    var t = b[0] === a[0] ? 0 : (p - a[0]) / (b[0] - a[0]);
    var r = Math.round(a[1] + (b[1] - a[1]) * t);
    var g = Math.round(a[2] + (b[2] - a[2]) * t);
    var bl = Math.round(a[3] + (b[3] - a[3]) * t);
    return "rgb(" + r + "," + g + "," + bl + ")";
  }

  function paintBar(id, pct) {
    var bar = el(id);
    if (!bar) return;
    bar.style.width = pctText(pct);
    bar.style.backgroundColor = barColor(pct);
  }

  function renderCodexUsage() {
    var u = state.codexUsage;

    el("cu-pct5").textContent = pctText(u.limit5);
    paintBar("cu-bar5", u.limit5);
    el("cu-reset5").textContent = u.reset5;

    el("cu-pctWeek").textContent = pctText(u.limitWeek);
    paintBar("cu-barWeek", u.limitWeek);
    el("cu-resetWeek").textContent = u.resetWeek;

    el("cu-tileReview").hidden = !u.showCodeReview;
    el("cu-pctReview").textContent = pctText(u.codeReview);
    paintBar("cu-barReview", u.codeReview);
    el("cu-infoReview").title = u.codeReviewInfo;
    el("cu-infoReview").setAttribute("aria-label", u.codeReviewInfo);

    el("cu-tileCredits").hidden = !u.showCredits;
    el("cu-credits").textContent = nf.format(u.credits);
    el("cu-help").textContent = u.creditsHelp;
    el("cu-infoCredits").title = u.creditsInfo;
    el("cu-infoCredits").setAttribute("aria-label", u.creditsInfo);
  }

  /* --------------------------- Claude render --------------------------- */
  function currentShare() {
    var c = state.claude;
    var base = c[RANGE_KEY[c.range]];
    return clamp(Math.round(base * MODEL_FACTOR[c.modelFilter]), 0, 100);
  }

  function rangeLabel(range) {
    return range === "24h" ? "24h" : range === "7d" ? "7d" : "30d";
  }

  function renderClaude() {
    var c = state.claude;

    el("c-name").textContent = state.name || "";
    el("c-handle").textContent = state.handle || "";

    el("c-reset5").textContent = c.reset5;
    el("c-pct5").textContent = pctText(c.limit5);
    el("c-bar5").style.width = pctText(c.limit5);

    el("c-resetWeek").textContent = c.resetWeek;
    el("c-pctWeek").textContent = pctText(c.limitWeek);
    el("c-barWeek").style.width = pctText(c.limitWeek);

    el("c-cost").textContent = c.cost;
    el("c-api").textContent = c.apiTime;
    el("c-active").textContent = c.activeTime;
    el("c-linesAdd").textContent = "+" + c.linesAdd;
    el("c-linesRemove").textContent = "-" + c.linesRemove;
    el("c-opus").textContent = pctText(c.opusShare);
    el("c-cache").textContent = pctText(c.cacheHit);

    el("c-model").textContent = c.model;
    el("c-input").textContent = c.input;
    el("c-output").textContent = c.output;
    el("c-cacheRead").textContent = c.cacheRead;
    el("c-cacheWrite").textContent = c.cacheWrite;
    el("c-volume").textContent = fmtShort(state.lifetime);

    el("c-contextSub").textContent =
      "Last " + rangeLabel(c.range) + " · approximate, overlapping measures · this machine only, excludes claude.ai";
    el("c-share").textContent = currentShare() + "%";

    el("rangeSelect").value = c.range;
    el("modelSelect").value = c.modelFilter;
  }

  /* ------------------------------- charts ------------------------------ */
  function chartWidth(id) {
    var box = el(id);
    return box ? Math.round(box.clientWidth) : 0;
  }

  function monthTicks() {
    var out = [];
    for (var m = 0; m < 12; m++) {
      var d = new Date(YEAR, m, 1);
      var idx = Math.round((d - new Date(YEAR, 0, 1)) / 86400000);
      out.push({ col: Math.floor((idx + OFFSET) / ROWS), label: d.toLocaleDateString("en-US", { month: "short" }) });
    }
    return out;
  }

  function renderWeekly() {
    var box = el("chart-weekly");
    var W = chartWidth("chart-weekly");
    if (!W) return;

    var H = 250, padL = 48, padR = 12, padT = 16, padB = 30;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;
    var baseline = padT + plotH;
    var max = Math.max.apply(null, weeklySums.concat([1]));
    var gap = 2;
    var barW = Math.max(2, (plotW - gap * (COLS - 1)) / COLS);

    var parts = ['<svg viewBox="0 0 ' + W + " " + H + '" width="' + W + '" height="' + H + '" role="presentation">'];

    [0, 0.5, 1].forEach(function (t) {
      var y = baseline - plotH * t;
      parts.push('<line class="gridline' + (t === 0 ? " baseline" : "") + '" x1="' + padL + '" x2="' + (padL + plotW) + '" y1="' + y + '" y2="' + y + '"/>');
      parts.push('<text class="axis-label" x="' + (padL - 8) + '" y="' + (y + 3.5) + '" text-anchor="end">' + (t === 0 ? "0" : fmtShort(max * t)) + "</text>");
    });

    weeklySums.forEach(function (v, i) {
      if (v <= 0) return;
      var h = Math.max(2, (v / max) * plotH);
      var x = padL + i * (barW + gap);
      parts.push('<rect class="bar" x="' + x.toFixed(2) + '" y="' + (baseline - h).toFixed(2) + '" width="' + barW.toFixed(2) + '" height="' + h.toFixed(2) + '" rx="2.5"/>');
    });

    monthTicks().forEach(function (m) {
      var x = padL + (m.col + 0.5) * (barW + gap);
      parts.push('<text class="axis-label" x="' + x.toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle">' + m.label + "</text>");
    });

    parts.push("</svg>");
    box.innerHTML = parts.join("");

    var svg = box.querySelector("svg");
    svg.addEventListener("mousemove", function (e) {
      var rect = svg.getBoundingClientRect();
      var x = (e.clientX - rect.left) * (W / rect.width);
      var idx = Math.floor((x - padL) / (barW + gap));

      if (idx < 0 || idx >= COLS || !weeklySums[idx]) { hideTip(); return; }

      var range = fmtMD.format(colMonday(idx)) + " \u2013 " + fmtMDY.format(colSunday(idx));
      var html = '<div class="t">' + range + '</div><div class="v">' + nf.format(Math.round(weeklySums[idx])) + " tokens</div>";
      showTip(html, e.clientX, e.clientY);
    });
    svg.addEventListener("mouseleave", hideTip);
  }

  function renderCumulative() {
    var box = el("chart-cumulative");
    var W = chartWidth("chart-cumulative");
    if (!W) return;

    var H = 250, padL = 48, padR = 12, padT = 16, padB = 30;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;
    var baseline = padT + plotH;
    var max = Math.max(state.lifetime, 1);

    var pts = cumulativeSeries.map(function (v, i) {
      return [padL + (i / (DAYS - 1)) * plotW, baseline - Math.min(1, v / max) * plotH];
    });

    var line = "M" + pts.map(function (p) { return p[0].toFixed(2) + " " + p[1].toFixed(2); }).join("L");
    var area = line + "L" + (padL + plotW).toFixed(2) + " " + baseline + "L" + padL + " " + baseline + "Z";

    var parts = ['<svg viewBox="0 0 ' + W + " " + H + '" width="' + W + '" height="' + H + '" role="presentation">'];
    parts.push('<defs><linearGradient id="cumGradient" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="#3B82F6" stop-opacity="0.32"/>' +
      '<stop offset="100%" stop-color="#3B82F6" stop-opacity="0"/>' +
      "</linearGradient></defs>");

    [0, 0.5, 1].forEach(function (t) {
      var y = baseline - plotH * t;
      parts.push('<line class="gridline' + (t === 0 ? " baseline" : "") + '" x1="' + padL + '" x2="' + (padL + plotW) + '" y1="' + y + '" y2="' + y + '"/>');
      parts.push('<text class="axis-label" x="' + (padL - 8) + '" y="' + (y + 3.5) + '" text-anchor="end">' + (t === 0 ? "0" : fmtShort(max * t)) + "</text>");
    });

    parts.push('<path class="area" d="' + area + '"/>');
    parts.push('<path class="line" d="' + line + '"/>');
    parts.push('<g class="hover-group"><line class="hover-line" y1="' + padT + '" y2="' + baseline + '"/><circle class="dot" r="3.5"/></g>');
    parts.push('<rect class="hit" x="' + padL + '" y="' + padT + '" width="' + plotW + '" height="' + plotH + '"/>');

    monthTicks().forEach(function (m) {
      var x = padL + (m.col / (COLS - 1)) * plotW;
      parts.push('<text class="axis-label" x="' + x.toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle">' + m.label + "</text>");
    });

    parts.push("</svg>");
    box.innerHTML = parts.join("");

    var svg = box.querySelector("svg");
    var group = svg.querySelector(".hover-group");
    var hoverLine = svg.querySelector(".hover-line");
    var dot = svg.querySelector(".dot");

    svg.addEventListener("mousemove", function (e) {
      var rect = svg.getBoundingClientRect();
      var x = (e.clientX - rect.left) * (W / rect.width);
      var i = clamp(Math.round(((x - padL) / plotW) * (DAYS - 1)), 0, DAYS - 1);

      var p = pts[i];
      hoverLine.setAttribute("x1", p[0].toFixed(2));
      hoverLine.setAttribute("x2", p[0].toFixed(2));
      dot.setAttribute("cx", p[0].toFixed(2));
      dot.setAttribute("cy", p[1].toFixed(2));
      group.classList.add("on");

      var html = '<div class="t">Through ' + fmtMDY.format(baseDays[i].date) + '</div><div class="v">' +
        nf.format(Math.round(cumulativeSeries[i])) + " tokens</div>";
      showTip(html, e.clientX, e.clientY);
    });

    svg.addEventListener("mouseleave", function () {
      group.classList.remove("on");
      hideTip();
    });
  }

  function renderCharts() {
    if (state.style !== "codex") return;
    if (state.view === "weekly") renderWeekly();
    else if (state.view === "cumulative") renderCumulative();
  }

  /* ------------------------- Claude token view -------------------------- */
  function formatHour(h) {
    if (h === 0) return "12 AM";
    if (h === 12) return "12 PM";
    return h < 12 ? h + " AM" : (h - 12) + " PM";
  }

  var tkCells = (function () {
    var rnd = mulberry32(20260314);
    var out = [];
    for (var d = 0; d < 7; d++) {
      for (var h = 0; h < 24; h++) {
        out.push({
          day: d,
          hour: h,
          r: rnd(),
          l: rnd(),
          v: rnd(),
          w: TK_HOUR_WEIGHTS[h] / TK_HOUR_MEAN
        });
      }
    }
    return out;
  })();

  var tkCellEls = [];
  var tkWeightSum = 1;

  function tkLevel(cell, density) {
    if (cell.r >= Math.min(0.98, density * cell.w)) return 0;
    if (cell.l < 0.32) return 1;
    if (cell.l < 0.62) return 2;
    if (cell.l < 0.86) return 3;
    return 4;
  }

  function tokenStats() {
    var t = state.tokens;
    var tf = TK_TIMEFRAME_MULT[t.timeframe];
    var mf = TK_MODEL_MULT[t.modelFilter];
    var days = Math.round(t.activeDays * tf.days * Math.sqrt(mf));
    if (t.timeframe === "7d") days = Math.min(days, 7);
    days = clamp(days, 0, 365);

    return {
      total: Math.max(0, t.total * tf.total * mf),
      sessions: Math.max(0, Math.round(t.sessions * tf.sessions * mf)),
      messages: Math.max(0, Math.round(t.messages * tf.messages * mf)),
      days: days,
      peakHour: t.peakHour,
      favoriteModel: t.favoriteModel
    };
  }

  function tkFooterText() {
    var mult = tokenStats().total / WAR_AND_PEACE_TOKENS;
    var multText = mult >= 10 ? String(Math.round(mult)) : trim1(mult);
    return "You've used ~" + multText + "\u00D7 more tokens than War and Peace.";
  }

  function buildTokensMatrix() {
    var box = el("tkMatrix");
    if (!box) return;
    tkCells.forEach(function (_, i) {
      var cell = document.createElement("div");
      cell.className = "tk-cell";
      cell.dataset.idx = String(i);
      box.appendChild(cell);
      tkCellEls.push(cell);
    });
  }

  function paintTokensMatrix() {
    var density = state.tokens.density / 100;
    tkWeightSum = 0;
    tkCells.forEach(function (cell, i) {
      var level = tkLevel(cell, density);
      cell.level = level;
      cell.weight = level ? (0.45 + cell.v) * (0.55 + level * 0.39) : 0;
      if (level) tkWeightSum += cell.weight;
      var node = tkCellEls[i];
      if (node) node.className = "tk-cell" + (level ? " lvl-" + level : "");
    });
  }

  function tkTipHTML(cell) {
    var title = TK_DAYS[cell.day] + " \u00B7 " + formatHour(cell.hour);
    var total = tokenStats().total;
    var value = cell.level && tkWeightSum > 0
      ? nf.format(Math.round(total * cell.weight / tkWeightSum)) + " tokens"
      : "No activity";
    return '<div class="t">' + title + '</div><div class="v">' + value + "</div>";
  }

  var tkMatrixEl = el("tkMatrix");
  tkMatrixEl.addEventListener("mousemove", function (e) {
    if (state.style !== "claude-tokens") return;
    var node = e.target.closest(".tk-cell");
    if (!node) { hideTip(); return; }
    if (node !== lastTkCell) {
      lastTkCell = node;
      showTip(tkTipHTML(tkCells[Number(node.dataset.idx)]), e.clientX, e.clientY);
    } else {
      placeTip(e.clientX, e.clientY);
    }
  });
  tkMatrixEl.addEventListener("mouseleave", hideTip);

  function renderTokens() {
    var t = state.tokens;
    var s = tokenStats();

    el("tkSessions").textContent = nf.format(s.sessions);
    el("tkMessages").textContent = nf.format(s.messages);
    el("tkTotal").textContent = fmtShort(s.total);
    el("tkActiveDays").textContent = String(s.days);
    el("tkPeakHour").textContent = s.peakHour;
    el("tkFavorite").textContent = s.favoriteModel;

    var modelFilter = el("tkModelFilter");
    modelFilter.textContent = "Model: " + t.modelFilter;
    modelFilter.setAttribute("aria-label", "Model filter: " + t.modelFilter + ". Click to change.");
    var tfLabel = t.timeframe === "all" ? "All time" : t.timeframe;
    var tfBtn = el("tkTimeframe");
    tfBtn.textContent = tfLabel;
    tfBtn.setAttribute("aria-label", "Timeframe: " + tfLabel + ". Click to change.");

    var overviewTab = el("ttab-overview");
    var modelsTab = el("ttab-models");
    var showModels = t.tab === "models";
    overviewTab.setAttribute("aria-selected", String(!showModels));
    overviewTab.tabIndex = showModels ? -1 : 0;
    modelsTab.setAttribute("aria-selected", String(showModels));
    modelsTab.tabIndex = showModels ? 0 : -1;
    el("tpanel-overview").hidden = showModels;
    el("tpanel-models").hidden = !showModels;

    var base = t.total * TK_TIMEFRAME_MULT[t.timeframe].total;
    var maxShare = TK_MODELS[0].share;
    el("tkModels").innerHTML = TK_MODELS.map(function (m) {
      var dimmed = t.modelFilter !== "All" && t.modelFilter !== m.key;
      var cls = "tk-model-row" + (dimmed ? " is-dim" : (t.modelFilter === m.key ? " is-focus" : ""));
      var barW = Math.max(2, (m.share / maxShare) * 100);
      return '<div class="' + cls + '">' +
        '<span class="tk-model-name">' + m.name + '</span>' +
        '<span class="tk-model-track"><span class="tk-model-fill" style="width:' + barW.toFixed(1) + '%;background:' + tkModelColor(m) + '"></span></span>' +
        '<span class="tk-model-value">' + fmtShort(base * m.share) + '</span>' +
        '<span class="tk-model-pct">' + trim1(m.share * 100) + '%</span>' +
      '</div>';
    }).join("");

    el("tkCompare").textContent = tkFooterText();
    paintTokensMatrix();
  }

  function setTokensTab(next) {
    state.tokens.tab = next === "models" ? "models" : "overview";
    hideTip();
    renderTokens();
    save();
  }

  el("ttab-overview").addEventListener("click", function () { setTokensTab("overview"); });
  el("ttab-models").addEventListener("click", function () { setTokensTab("models"); });
  [el("ttab-overview"), el("ttab-models")].forEach(function (btn) {
    btn.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      var next = state.tokens.tab === "models" ? "overview" : "models";
      setTokensTab(next);
      (next === "models" ? el("ttab-models") : el("ttab-overview")).focus();
    });
  });

  el("tkModelFilter").addEventListener("click", function () {
    var i = TK_MODEL_FILTERS.indexOf(state.tokens.modelFilter);
    state.tokens.modelFilter = TK_MODEL_FILTERS[(i + 1) % TK_MODEL_FILTERS.length];
    renderTokens();
    save();
  });

  el("tkTimeframe").addEventListener("click", function () {
    var i = TK_TIMEFRAMES.indexOf(state.tokens.timeframe);
    state.tokens.timeframe = TK_TIMEFRAMES[(i + 1) % TK_TIMEFRAMES.length];
    renderTokens();
    save();
  });

  /* -------------------------------- style ------------------------------- */
  var STYLE_TAB = { codex: "dtab-profile", "codex-usage": "dtab-codex-usage", "claude-model": "dtab-claude", "claude-tokens": "dtab-tokens" };

  function tabStyle(id) {
    if (id === "dtab-codex-usage") return "codex-usage";
    if (id === "dtab-claude") return "claude-model";
    if (id === "dtab-tokens") return "claude-tokens";
    return "codex";
  }

  function applyStyle() {
    document.body.dataset.style = state.style;
    el("view-openai").hidden = state.style !== "codex";
    el("view-codex-usage").hidden = state.style !== "codex-usage";
    el("view-claude").hidden = state.style !== "claude-model";
    el("view-claude-tokens").hidden = state.style !== "claude-tokens";

    Array.prototype.forEach.call(document.querySelectorAll("[data-style-btn]"), function (btn) {
      btn.setAttribute("aria-pressed", String(btn.dataset.styleBtn === state.style));
    });

    // On narrow screens the top bar style switcher scrolls sideways.
    // Keep the active style button in view.
    var sw = document.querySelector(".topbar .style-switch");
    if (sw && sw.scrollWidth > sw.clientWidth + 1) {
      var activeBtn = sw.querySelector('[data-style-btn="' + state.style + '"]');
      if (activeBtn) {
        var br = activeBtn.getBoundingClientRect();
        var sr = sw.getBoundingClientRect();
        sw.scrollTo({
          left: sw.scrollLeft + (br.left + br.width / 2) - (sr.left + sr.width / 2),
          behavior: "smooth"
        });
      }
    }

    hideTip();

    if (state.style === "codex") renderCharts();
    if (state.style === "codex-usage") renderCodexUsage();
    if (state.style === "claude-tokens") renderTokens();
    save();
  }

  function setStyle(next) {
    if (STYLES.indexOf(next) === -1) return;
    state.style = next;
    showDrawerTab(STYLE_TAB[next]);
    applyStyle();
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-style-btn]"), function (btn) {
    btn.addEventListener("click", function () { setStyle(btn.dataset.styleBtn); });
  });

  /* -------------------------------- theme ------------------------------- */
  function applyTheme() {
    document.body.dataset.theme = state.theme;
    document.documentElement.style.colorScheme = state.theme;

    Array.prototype.forEach.call(document.querySelectorAll("[data-theme-btn]"), function (btn) {
      btn.setAttribute("aria-pressed", String(btn.dataset.themeBtn === state.theme));
    });

    hideTip();
    if (dailyCounts.length) paintGrid();
    if (state.style === "claude-tokens") renderTokens();
  }

  function setTheme(next) {
    if (THEMES.indexOf(next) === -1) return;
    state.theme = next;
    applyTheme();
    save();
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-theme-btn]"), function (btn) {
    btn.addEventListener("click", function () { setTheme(btn.dataset.themeBtn); });
  });

  /* -------------------------------- view -------------------------------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".tab"));

  var PANELS = { daily: "panel-daily", weekly: "panel-weekly", cumulative: "panel-cumulative" };

  function applyView() {
    tabs.forEach(function (btn) {
      var active = btn.dataset.view === state.view;
      btn.setAttribute("aria-selected", String(active));
      btn.tabIndex = active ? 0 : -1;
    });

    Object.keys(PANELS).forEach(function (key) {
      var panel = el(PANELS[key]);
      if (panel) panel.hidden = key !== state.view;
    });
  }

  function setView(next) {
    if (VIEWS.indexOf(next) === -1) next = "daily";
    state.view = next;
    applyView();
    hideTip();
    renderCharts();
    save();
  }

  tabs.forEach(function (btn) {
    btn.addEventListener("click", function () { setView(btn.dataset.view); });
    btn.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      var i = VIEWS.indexOf(state.view);
      var next = VIEWS[(i + (e.key === "ArrowRight" ? 1 : VIEWS.length - 1)) % VIEWS.length];
      setView(next);
      var active = tabs.filter(function (b) { return b.dataset.view === next; })[0];
      if (active) active.focus();
    });
  });

  /* ------------------------------ rendering ----------------------------- */
  var peakExact = false;

  function render() {
    renderProfile();
    renderStats();
    renderCodexUsage();
    renderClaude();
    renderTokens();

    dailyCounts = buildCounts();
    weeklySums = buildWeekly(dailyCounts);
    cumulativeSeries = buildCumulative(dailyCounts);

    paintGrid();
    renderCharts();
    save();
  }

  /* --------------------------- peak exact toggle ------------------------ */
  var peakStat = el("s-peak");

  function togglePeak() {
    peakExact = !peakExact;
    renderStats();
  }

  peakStat.addEventListener("click", togglePeak);
  peakStat.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      togglePeak();
    }
  });

  /* ------------------------------ clipboard ----------------------------- */
  function legacyCopy(text) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-1000px";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    area.remove();
    return ok;
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () {
        return legacyCopy(text) ? null : Promise.reject(new Error("copy failed"));
      });
    }
    return legacyCopy(text) ? Promise.resolve() : Promise.reject(new Error("copy failed"));
  }

  function usageSummary() {
    var c = state.claude;
    return [
      "Claude usage — " + state.name + " · " + state.handle,
      "",
      "5-hour limit: " + pctText(c.limit5) + " (" + c.reset5 + ")",
      "Weekly · all models: " + pctText(c.limitWeek) + " (" + c.resetWeek + ")",
      "",
      "This session",
      "Cost " + c.cost + " | API " + c.apiTime + " | Active " + c.activeTime,
      "Lines +" + c.linesAdd + " / -" + c.linesRemove + " | Opus " + pctText(c.opusShare) + " | Cache hit " + pctText(c.cacheHit),
      "",
      "Breakdown (" + c.model + ")",
      "Input " + c.input,
      "Output " + c.output,
      "Cache read " + c.cacheRead,
      "Cache write " + c.cacheWrite,
      "30d volume " + fmtShort(state.lifetime),
      "",
      currentShare() + "% ran above 150k context (" + c.range + " · " + c.modelFilter + ")"
    ].join("\n");
  }

  /* ----------------------------- customizer ----------------------------- */
  var scrim = el("scrim");
  var drawer = el("drawer");
  var lastFocus = null;

  var nameInput = el("fName");
  var handleInput = el("fHandle");
  var initialsInput = el("fInitials");
  var colorInput = el("fColor");
  var peakInput = el("fPeak");
  var lifetimeInput = el("fLifetime");
  var longestInput = el("fLongest");
  var currentInput = el("fCurrent");
  var densityInput = el("fDensity");
  var avatarFile = el("fAvatarFile");
  var avatarZoomInput = el("fAvatarZoom");
  var avatarXInput = el("fAvatarX");
  var avatarYInput = el("fAvatarY");
  var statusLine = el("status");

  var modelInput = el("fModel");
  var reset5Input = el("fReset5");
  var resetWeekInput = el("fResetWeek");
  var costInput = el("fCost");
  var apiInput = el("fApi");
  var activeInput = el("fActive");
  var inputInput = el("fInput");
  var outputInput = el("fOutput");
  var cacheReadInput = el("fCacheRead");
  var cacheWriteInput = el("fCacheWrite");
  var limit5Input = el("fLimit5");
  var limitWeekInput = el("fLimitWeek");
  var cacheHitInput = el("fCacheHit");
  var opusShareInput = el("fOpusShare");
  var linesAddInput = el("fLinesAdd");
  var linesRemoveInput = el("fLinesRemove");
  var share24Input = el("fShare24");
  var share7Input = el("fShare7");
  var share30Input = el("fShare30");

  var tkSessionsInput = el("fTkSessions");
  var tkMessagesInput = el("fTkMessages");
  var tkTotalInput = el("fTkTotal");
  var tkActiveDaysInput = el("fTkActiveDays");
  var tkPeakHourInput = el("fTkPeakHour");
  var tkFavoriteInput = el("fTkFavorite");
  var tkDensityInput = el("fTkDensity");

  var cuLimit5Input = el("fCuLimit5");
  var cuLimitWeekInput = el("fCuLimitWeek");
  var cuReviewInput = el("fCuReview");
  var cuCreditsInput = el("fCuCredits");
  var cuShowReviewInput = el("fCuShowReview");
  var cuShowCreditsInput = el("fCuShowCredits");

  function setStatus(message) {
    statusLine.textContent = message;
    clearTimeout(setStatus.timer);
    setStatus.timer = setTimeout(function () { statusLine.textContent = ""; }, 2600);
  }

  function syncFields() {
    var c = state.claude;

    nameInput.value = state.name;
    handleInput.value = state.handle;
    initialsInput.value = state.initials;
    peakInput.value = fmtShort(state.peak);
    lifetimeInput.value = fmtShort(state.lifetime);
    longestInput.value = state.longest;
    currentInput.value = state.current;
    densityInput.value = state.density;
    el("densityVal").textContent = state.density + "%";
    el("peakHint").textContent = nf.format(state.peak) + " tokens";
    el("lifetimeHint").textContent = nf.format(state.lifetime) + " tokens";

    colorInput.value = avatarColor();
    colorInput.title = state.color ? "Custom color" : "Automatic color";

    avatarZoomInput.value = state.avatarZoom;
    avatarXInput.value = state.avatarX;
    avatarYInput.value = state.avatarY;
    el("avatarZoomVal").textContent = Math.round(state.avatarZoom * 100) + "%";
    el("avatarXVal").textContent = state.avatarX + "%";
    el("avatarYVal").textContent = state.avatarY + "%";
    el("frameControls").hidden = !state.avatar;
    el("avatarHint").textContent = state.avatar
      ? "Image set. Drag the sliders to reframe it."
      : "JPG or PNG. Stored on this device only.";

    modelInput.value = c.model;
    reset5Input.value = c.reset5;
    resetWeekInput.value = c.resetWeek;
    limit5Input.value = c.limit5;
    limitWeekInput.value = c.limitWeek;
    costInput.value = c.cost;
    apiInput.value = c.apiTime;
    activeInput.value = c.activeTime;
    linesAddInput.value = c.linesAdd;
    linesRemoveInput.value = c.linesRemove;
    opusShareInput.value = c.opusShare;
    cacheHitInput.value = c.cacheHit;
    inputInput.value = c.input;
    outputInput.value = c.output;
    cacheReadInput.value = c.cacheRead;
    cacheWriteInput.value = c.cacheWrite;
    share24Input.value = c.share24;
    share7Input.value = c.share7;
    share30Input.value = c.share30;

    var tk = state.tokens;
    tkSessionsInput.value = tk.sessions;
    tkMessagesInput.value = tk.messages;
    tkTotalInput.value = fmtShort(tk.total);
    el("tkTotalHint").textContent = nf.format(tk.total) + " tokens";
    tkActiveDaysInput.value = tk.activeDays;
    tkPeakHourInput.value = tk.peakHour;
    tkFavoriteInput.value = tk.favoriteModel;
    tkDensityInput.value = tk.density;
    el("tkDensityVal").textContent = tk.density + "%";

    var cu = state.codexUsage;
    cuLimit5Input.value = cu.limit5;
    cuLimitWeekInput.value = cu.limitWeek;
    cuReviewInput.value = cu.codeReview;
    cuCreditsInput.value = cu.credits;
    cuShowReviewInput.checked = cu.showCodeReview;
    cuShowCreditsInput.checked = cu.showCredits;
  }

  /* profile fields */
  nameInput.addEventListener("input", function () {
    state.name = nameInput.value;
    if (initialsAuto) {
      state.initials = deriveInitials(state.name);
      initialsInput.value = state.initials;
    }
    render();
    if (!state.color) colorInput.value = avatarColor();
  });

  handleInput.addEventListener("input", function () {
    state.handle = handleInput.value;
    render();
  });

  initialsInput.addEventListener("input", function () {
    initialsAuto = false;
    state.initials = initialsInput.value.slice(0, 3);
    render();
    if (!state.color) colorInput.value = avatarColor();
  });

  colorInput.addEventListener("input", function () {
    state.color = colorInput.value.toUpperCase();
    colorInput.title = "Custom color";
    renderProfile();
    save();
  });

  el("colorAuto").addEventListener("click", function () {
    state.color = "";
    renderProfile();
    colorInput.value = avatarColor();
    colorInput.title = "Automatic color";
    save();
  });

  peakInput.addEventListener("input", function () {
    var v = parseTokens(peakInput.value);
    if (v && v >= 1e6) {
      state.peak = v;
      el("peakHint").textContent = nf.format(v) + " tokens";
      render();
    }
  });

  lifetimeInput.addEventListener("input", function () {
    var v = parseTokens(lifetimeInput.value);
    if (v !== null && v >= 1e6) {
      state.lifetime = v;
      el("lifetimeHint").textContent = nf.format(v) + " tokens";
      render();
    }
  });

  function bindInt(input, key) {
    input.addEventListener("input", function () {
      var n = toInt(input.value);
      if (n !== null) {
        state[key] = n;
        render();
      }
    });
  }

  bindInt(longestInput, "longest");
  bindInt(currentInput, "current");

  densityInput.addEventListener("input", function () {
    state.density = clamp(Number(densityInput.value) || DEFAULTS.density, 50, 100);
    el("densityVal").textContent = state.density + "%";
    render();
  });

  /* avatar image */
  function loadAvatarFile(file) {
    if (!file) return;
    if (!/^image\//.test(file.type)) { setStatus("Choose an image file."); return; }
    if (file.size > 8 * 1024 * 1024) { setStatus("Image is larger than 8 MB."); return; }

    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var size = 256;
        var canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        var ctx = canvas.getContext("2d");
        var scale = Math.max(size / img.width, size / img.height);
        var w = img.width * scale;
        var h = img.height * scale;
        ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);

        state.avatar = canvas.toDataURL("image/jpeg", 0.86);
        state.avatarZoom = 1;
        state.avatarX = 0;
        state.avatarY = 0;
        syncFields();
        render();
        setStatus("Image added.");
      };
      img.onerror = function () { setStatus("Could not read that image."); };
      img.src = String(reader.result);
    };
    reader.onerror = function () { setStatus("Could not read that file."); };
    reader.readAsDataURL(file);
  }

  avatarFile.addEventListener("change", function () {
    loadAvatarFile(avatarFile.files && avatarFile.files[0]);
    avatarFile.value = "";
  });

  el("removeAvatar").addEventListener("click", function () {
    state.avatar = "";
    state.avatarZoom = 1;
    state.avatarX = 0;
    state.avatarY = 0;
    syncFields();
    render();
    setStatus("Image removed.");
  });

  avatarZoomInput.addEventListener("input", function () {
    state.avatarZoom = clamp(Number(avatarZoomInput.value) || 1, 1, 2.5);
    el("avatarZoomVal").textContent = Math.round(state.avatarZoom * 100) + "%";
    renderProfile();
    save();
  });

  avatarXInput.addEventListener("input", function () {
    state.avatarX = clamp(Number(avatarXInput.value) || 0, -50, 50);
    el("avatarXVal").textContent = state.avatarX + "%";
    renderProfile();
    save();
  });

  avatarYInput.addEventListener("input", function () {
    state.avatarY = clamp(Number(avatarYInput.value) || 0, -50, 50);
    el("avatarYVal").textContent = state.avatarY + "%";
    renderProfile();
    save();
  });

  /* Claude fields */
  function bindClaudeText(input, key) {
    input.addEventListener("input", function () {
      state.claude[key] = input.value;
      render();
    });
  }

  function bindClaudePct(input, key) {
    input.addEventListener("input", function () {
      var n = toInt(input.value);
      if (n === null) return;
      state.claude[key] = clamp(n, 0, 100);
      render();
    });
  }

  function bindClaudeInt(input, key) {
    input.addEventListener("input", function () {
      var n = toInt(input.value);
      if (n === null) return;
      state.claude[key] = n;
      render();
    });
  }

  bindClaudeText(modelInput, "model");
  bindClaudeText(reset5Input, "reset5");
  bindClaudeText(resetWeekInput, "resetWeek");
  bindClaudeText(costInput, "cost");
  bindClaudeText(apiInput, "apiTime");
  bindClaudeText(activeInput, "activeTime");
  bindClaudeText(inputInput, "input");
  bindClaudeText(outputInput, "output");
  bindClaudeText(cacheReadInput, "cacheRead");
  bindClaudeText(cacheWriteInput, "cacheWrite");

  bindClaudePct(limit5Input, "limit5");
  bindClaudePct(limitWeekInput, "limitWeek");
  bindClaudePct(opusShareInput, "opusShare");
  bindClaudePct(cacheHitInput, "cacheHit");
  bindClaudePct(share24Input, "share24");
  bindClaudePct(share7Input, "share7");
  bindClaudePct(share30Input, "share30");

  bindClaudeInt(linesAddInput, "linesAdd");
  bindClaudeInt(linesRemoveInput, "linesRemove");

  /* Claude token fields */
  function bindTokensInt(input, key) {
    input.addEventListener("input", function () {
      var n = toInt(input.value);
      if (n !== null) {
        state.tokens[key] = n;
        render();
      }
    });
  }

  bindTokensInt(tkSessionsInput, "sessions");
  bindTokensInt(tkMessagesInput, "messages");
  bindTokensInt(tkActiveDaysInput, "activeDays");

  tkTotalInput.addEventListener("input", function () {
    var v = parseTokens(tkTotalInput.value);
    if (v !== null) {
      state.tokens.total = v;
      el("tkTotalHint").textContent = nf.format(v) + " tokens";
      render();
    }
  });

  tkPeakHourInput.addEventListener("input", function () {
    state.tokens.peakHour = tkPeakHourInput.value;
    render();
  });

  tkFavoriteInput.addEventListener("input", function () {
    state.tokens.favoriteModel = tkFavoriteInput.value;
    render();
  });

  tkDensityInput.addEventListener("input", function () {
    state.tokens.density = clamp(Math.round(Number(tkDensityInput.value) || DEFAULTS.tokens.density), 20, 100);
    el("tkDensityVal").textContent = state.tokens.density + "%";
    render();
  });

  /* Codex usage fields */
  function bindCodexUsagePct(input, key) {
    input.addEventListener("input", function () {
      var n = toInt(input.value);
      if (n === null) return;
      state.codexUsage[key] = clamp(n, 0, 100);
      render();
    });
  }

  bindCodexUsagePct(cuLimit5Input, "limit5");
  bindCodexUsagePct(cuLimitWeekInput, "limitWeek");
  bindCodexUsagePct(cuReviewInput, "codeReview");

  cuCreditsInput.addEventListener("input", function () {
    var n = toInt(cuCreditsInput.value);
    if (n === null) return;
    state.codexUsage.credits = n;
    render();
  });

  cuShowReviewInput.addEventListener("change", function () {
    state.codexUsage.showCodeReview = cuShowReviewInput.checked;
    render();
  });

  cuShowCreditsInput.addEventListener("change", function () {
    state.codexUsage.showCredits = cuShowCreditsInput.checked;
    render();
  });

  el("rangeSelect").addEventListener("change", function () {
    state.claude.range = RANGES.indexOf(this.value) === -1 ? "24h" : this.value;
    renderClaude();
    save();
  });

  el("modelSelect").addEventListener("change", function () {
    state.claude.modelFilter = FILTERS.indexOf(this.value) === -1 ? "All" : this.value;
    renderClaude();
    save();
  });

  el("copyStats").addEventListener("click", function () {
    copyText(usageSummary()).then(function () {
      setStatus("Usage summary copied.");
    }, function () {
      setStatus("Copy failed. Your browser blocked it.");
    });
  });

  /* drawer */
  var drawerTabs = [el("dtab-profile"), el("dtab-codex-usage"), el("dtab-claude"), el("dtab-tokens")];

  function showDrawerTab(id) {
    drawerTabs.forEach(function (btn) {
      var active = btn.id === id;
      btn.setAttribute("aria-selected", String(active));
      btn.tabIndex = active ? 0 : -1;
      el(btn.getAttribute("aria-controls")).hidden = !active;
    });
  }

  drawerTabs.forEach(function (btn) {
    btn.addEventListener("click", function () { setStyle(tabStyle(btn.id)); });
    btn.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      var i = drawerTabs.indexOf(btn);
      var next = drawerTabs[(i + (e.key === "ArrowRight" ? 1 : drawerTabs.length - 1)) % drawerTabs.length];
      setStyle(tabStyle(next.id));
      next.focus();
    });
  });

  function openDrawer() {
    lastFocus = document.activeElement;
    hideTip();
    var tabId = STYLE_TAB[state.style] || "dtab-profile";
    showDrawerTab(tabId);
    scrim.removeAttribute("inert");
    drawer.removeAttribute("inert");
    scrim.classList.add("open");
    drawer.classList.add("open");
    el("gear").setAttribute("aria-expanded", "true");

    var target = state.style === "claude-model" ? modelInput : state.style === "claude-tokens" ? tkSessionsInput : state.style === "codex-usage" ? cuLimit5Input : nameInput;
    target.focus();
    if (target.select) target.select();
  }

  function closeDrawer() {
    var back = (lastFocus && lastFocus.focus && lastFocus !== document.body) ? lastFocus : el("gear");
    back.focus();
    scrim.classList.remove("open");
    drawer.classList.remove("open");
    scrim.setAttribute("inert", "");
    drawer.setAttribute("inert", "");
    el("gear").setAttribute("aria-expanded", "false");
  }

  el("gear").addEventListener("click", openDrawer);
  el("closeBtn").addEventListener("click", closeDrawer);
  el("doneBtn").addEventListener("click", closeDrawer);
  scrim.addEventListener("mousedown", closeDrawer);

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && drawer.classList.contains("open")) closeDrawer();
  });

  el("resetBtn").addEventListener("click", function () {
    state = sanitize({});
    initialsAuto = true;
    peakExact = false;
    showDrawerTab("dtab-profile");
    syncFields();
    applyView();
    applyStyle();
    applyTheme();
    render();
    setStatus("Defaults restored.");
  });

  /* ------------------------------ PNG export ---------------------------- */
  function roundRect(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function strokeLine(ctx, x1, y1, x2, y2, color) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  var EXPORT_PALETTES = {
    codex: {
      dark: {
        canvas: "#000000", pillFill: "#000000", pillStroke: "#262626", divider: "#1F1F1F",
        title: "#FFFFFF", secondary: "#8E8E93", avatarInk: "#FFFFFF",
        peakStroke: "rgba(96,165,250,0.75)", peakGlow: "rgba(37,99,235,0.65)"
      },
      light: {
        canvas: "#F4F5F7", pillFill: "#EBEDF0", pillStroke: "#D8DCE3", divider: "#DFE3EA",
        title: "#111318", secondary: "#5C6470", avatarInk: "#FAF9F6",
        peakStroke: "rgba(29,78,216,0.8)", peakGlow: "rgba(59,130,246,0.45)"
      }
    },
    "codex-usage": {
      dark: {
        canvas: "#1B1B1B", cardFill: "#202020", cardStroke: "#2E2E2E",
        title: "#FFFFFF", label: "#A1A1AA", value: "#FFFFFF", valueSoft: "#DEDEDE",
        muted: "#A1A1AA", track: "#E6E6E6", info: "#A1A1AA",
        plusBg: "#FFFFFF", plusFg: "#1B1B1B"
      },
      light: {
        canvas: "#F4F4F2", cardFill: "#FFFFFF", cardStroke: "#E2E2DD",
        title: "#1A1A18", label: "#6B6B66", value: "#1A1A18", valueSoft: "#33332F",
        muted: "#6B6B66", track: "#E7E7E3", info: "#6B6B66",
        plusBg: "#1A1A18", plusFg: "#FFFFFF"
      }
    },
    "claude-model": {
      dark: {
        canvas: "#141413", cardFill: "#1E1E1D", cardStroke: "#2E2E2C", divider: "#2A2A28",
        title: "#F5F5F4", label: "#E7E7E4", secondary: "#9CA3AF", faint: "#6F6F6B", metaLabel: "#8B8B86",
        badgeFill: "#232322", badgeStroke: "#2E2E2C", badgeText: "#D6D6D2", bodySoft: "#D6D6D2",
        innerFill: "#232322", innerStroke: "#2E2E2C", track: "#2D2D2B",
        crimson: "#DC2626", azure: "#3B82F6", plus: "#4ADE80", minus: "#F87171",
        tagText: "#B4B4AE", selectFill: "#232322", selectStroke: "#2E2E2C", selectText: "#D6D6D2", chevron: "#9CA3AF",
        avatarInk: "#FFFFFF"
      },
      light: {
        canvas: "#F5F3EE", cardFill: "#EDEAE2", cardStroke: "#DDD8CC", divider: "#D8D2C5",
        title: "#1C1B18", label: "#1C1B18", secondary: "#6B675E", faint: "#857F73", metaLabel: "#6B675E",
        badgeFill: "#E4E0D5", badgeStroke: "#D8D2C5", badgeText: "#1C1B18", bodySoft: "#3F3C35",
        innerFill: "#E4E0D5", innerStroke: "#D8D2C5", track: "#D8D2C5",
        crimson: "#C83E2B", azure: "#2563EB", plus: "#15803D", minus: "#B91C1C",
        tagText: "#5E5A51", selectFill: "#E4E0D5", selectStroke: "#D8D2C5", selectText: "#1C1B18", chevron: "#6B675E",
        avatarInk: "#FAF9F6"
      }
    },
    "claude-tokens": {
      dark: {
        canvas: "#141413", cardFill: "#262624", cardStroke: "#363633", divider: "#363633",
        title: "#FFFFFF", soft: "#E5E5E0", secondary: "#9CA3AF", label: "#B5B5B0",
        pillFill: "#333330", pillStroke: "#42423F", pillText: "#FFFFFF",
        filterFill: "#454542", filterStroke: "#55554F", filterText: "#FFFFFF",
        boxFill: "#333330", boxStroke: "#42423F", track: "#454542",
        avatarInk: "#FFFFFF"
      },
      light: {
        canvas: "#F2F0EB", cardFill: "#E9E6DF", cardStroke: "#D6D1C7", divider: "#D6D1C7",
        title: "#1A1917", soft: "#1A1917", secondary: "#636058", label: "#636058",
        pillFill: "#2C2B28", pillStroke: "#3B3935", pillText: "#F5F3EE",
        filterFill: "#2C2B28", filterStroke: "#3B3935", filterText: "#F5F3EE",
        boxFill: "#DFDCD3", boxStroke: "#CFC9BD", track: "#CFC9BD",
        avatarInk: "#FAF9F6"
      }
    }
  };

  function exportPalette(style) {
    var set = EXPORT_PALETTES[style] || EXPORT_PALETTES.codex;
    return set[state.theme] || set.dark;
  }

  function drawAvatar(ctx, cx, cy, r) {
    var initials = (state.initials || "").toUpperCase() || "\u2014";
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = avatarColor();
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

    var img = el("avatarImg");
    if (state.avatar && img && img.complete && img.naturalWidth) {
      var s = ((r * 2) / Math.min(img.naturalWidth, img.naturalHeight)) * state.avatarZoom;
      var w = img.naturalWidth * s;
      var h = img.naturalHeight * s;
      var dx = cx - w / 2 + (state.avatarX / 100) * r;
      var dy = cy - h / 2 + (state.avatarY / 100) * r;
      ctx.drawImage(img, dx, dy, w, h);
    } else {
      ctx.fillStyle = exportPalette(state.style).avatarInk;
      ctx.font = "500 " + Math.round(r * 0.64) + "px " + EXPORT_FONT;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(initials, cx, cy + 1);
    }
    ctx.restore();
  }

  function exportOpenAIPNG() {
    var W = 900;
    var H = 530;
    var scale = 2;

    var canvas = document.createElement("canvas");
    canvas.width = W * scale;
    canvas.height = H * scale;
    var ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);

    var pal = exportPalette("codex");
    var heat = HEAT_COLORS[state.theme] || HEAT_COLORS.dark;

    ctx.fillStyle = pal.canvas;
    ctx.fillRect(0, 0, W, H);
    ctx.textBaseline = "middle";

    var cx = W / 2;
    drawAvatar(ctx, cx, 100, 44);

    ctx.fillStyle = pal.title;
    ctx.textAlign = "center";
    ctx.font = "600 20px " + EXPORT_FONT;
    ctx.fillText(state.name || "", cx, 186, 620);
    ctx.font = "400 14px " + EXPORT_FONT;
    ctx.fillStyle = pal.secondary;
    ctx.fillText(state.handle || "", cx, 210, 620);

    var pillX = 70, pillY = 240, pillW = 760, pillH = 78;
    roundRect(ctx, pillX + 0.5, pillY + 0.5, pillW - 1, pillH - 1, 16);
    ctx.fillStyle = pal.pillFill;
    ctx.fill();
    ctx.strokeStyle = pal.pillStroke;
    ctx.lineWidth = 1;
    ctx.stroke();

    var stats = [
      { value: fmtShort(state.lifetime), label: "Lifetime tokens" },
      { value: fmtShort(state.peak), label: "Peak tokens" },
      { value: state.longest + (state.longest === 1 ? " day" : " days"), label: "Longest streak" },
      { value: state.current + (state.current === 1 ? " day" : " days"), label: "Current streak" }
    ];

    var colW = pillW / stats.length;
    stats.forEach(function (s, i) {
      var center = pillX + colW * i + colW / 2;
      if (i > 0) strokeLine(ctx, pillX + colW * i, pillY, pillX + colW * i, pillY + pillH, pal.divider);
      ctx.fillStyle = pal.title;
      ctx.font = "500 16px " + EXPORT_FONT;
      ctx.fillText(s.value, center, pillY + 30, colW - 16);
      ctx.fillStyle = pal.secondary;
      ctx.font = "400 13px " + EXPORT_FONT;
      ctx.fillText(s.label, center, pillY + 53, colW - 16);
    });

    var gridW = COLS * CELL + (COLS - 1) * GAP;
    var gridX = Math.round((W - gridW) / 2);
    var gridY = 382;

    ctx.textAlign = "left";
    ctx.fillStyle = pal.title;
    ctx.font = "600 16px " + EXPORT_FONT;
    ctx.fillText("Token activity", gridX, 362);

    for (var i = 0; i < COLS * ROWS; i++) {
      var day = i - OFFSET;
      if (day < 0 || day >= DAYS) continue;
      var col = Math.floor(i / ROWS);
      var row = i % ROWS;
      var x = gridX + col * (CELL + GAP);
      var y = gridY + row * (CELL + GAP);

      roundRect(ctx, x, y, CELL, CELL, 3);
      ctx.fillStyle = heat[levelForDaily(dailyCounts[day])];
      ctx.fill();

      if (day === PEAK_IDX) {
        ctx.save();
        ctx.shadowColor = pal.peakGlow;
        ctx.shadowBlur = 8;
        roundRect(ctx, x + 0.5, y + 0.5, CELL - 1, CELL - 1, 3);
        ctx.strokeStyle = pal.peakStroke;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      }
    }

    ctx.font = "400 11px " + EXPORT_FONT;
    ctx.fillStyle = pal.secondary;
    for (var m = 0; m < 12; m++) {
      var d = new Date(YEAR, m, 1);
      var idx = Math.round((d - new Date(YEAR, 0, 1)) / 86400000);
      var mCol = Math.floor((idx + OFFSET) / ROWS);
      ctx.fillText(d.toLocaleDateString("en-US", { month: "short" }), gridX + mCol * (CELL + GAP), gridY + ROWS * (CELL + GAP) + 12);
    }

    return canvas;
  }

  function drawLimitCard(ctx, x, y, w, label, reset, pct, color, fraction, pal) {
    roundRect(ctx, x, y, w, 76, 12);
    ctx.fillStyle = pal.innerFill;
    ctx.fill();
    ctx.strokeStyle = pal.innerStroke;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = pal.label;
    ctx.font = "400 13px " + EXPORT_FONT;
    ctx.fillText(label, x + 16, y + 27, w - 190);

    ctx.textAlign = "right";
    ctx.fillStyle = pal.title;
    ctx.font = "600 13px " + EXPORT_FONT;
    ctx.fillText(pct, x + w - 16, y + 27);
    var pctW = ctx.measureText(pct).width;

    ctx.fillStyle = pal.secondary;
    ctx.font = "400 11.5px " + EXPORT_FONT;
    ctx.fillText(reset, x + w - 16 - pctW - 10, y + 27, w - 210);

    roundRect(ctx, x + 16, y + 46, w - 32, 8, 4);
    ctx.fillStyle = pal.track;
    ctx.fill();

    var fillW = (w - 32) * clamp(fraction, 0, 1);
    if (fillW > 0) {
      roundRect(ctx, x + 16, y + 46, Math.max(fillW, 8), 8, 4);
      ctx.fillStyle = color;
      ctx.fill();
    }
  }

  function drawPill(ctx, rightX, centerY, text, pal) {
    ctx.font = "400 11.5px " + EXPORT_FONT;
    var textW = ctx.measureText(text).width;
    var w = textW + 34;
    var h = 24;
    var x = rightX - w;

    roundRect(ctx, x, centerY - h / 2, w, h, h / 2);
    ctx.fillStyle = pal.selectFill;
    ctx.fill();
    ctx.strokeStyle = pal.selectStroke;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = pal.selectText;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x + 11, centerY + 1);

    ctx.fillStyle = pal.chevron;
    ctx.font = "400 11px " + EXPORT_FONT;
    ctx.fillText("\u2304", x + w - 15, centerY);

    return w;
  }

  function exportClaudePNG() {
    var c = state.claude;
    var W = 900;
    var H = 568;
    var scale = 2;

    var canvas = document.createElement("canvas");
    canvas.width = W * scale;
    canvas.height = H * scale;
    var ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);

    var pal = exportPalette("claude-model");

    ctx.fillStyle = pal.canvas;
    ctx.fillRect(0, 0, W, H);

    var card = { x: 24, y: 20, w: 852, h: 528 };
    roundRect(ctx, card.x + 0.5, card.y + 0.5, card.w - 1, card.h - 1, 16);
    ctx.fillStyle = pal.cardFill;
    ctx.fill();
    ctx.strokeStyle = pal.cardStroke;
    ctx.lineWidth = 1;
    ctx.stroke();

    var x = 52;
    var right = 848;
    var innerW = right - x;

    /* header */
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = pal.title;
    ctx.font = "600 20px " + EXPORT_FONT;
    ctx.fillText("Usage", x, 62);
    var titleW = ctx.measureText("Usage").width;

    var badgeText = (state.name || "") + " \u00b7 " + (state.handle || "");
    ctx.font = "400 12px " + EXPORT_FONT;
    var badgeX = x + titleW + 16;
    var badgeW = Math.min(innerW - (badgeX - x) - 44, ctx.measureText(badgeText).width + 44);
    roundRect(ctx, badgeX, 46, badgeW, 26, 13);
    ctx.fillStyle = pal.badgeFill;
    ctx.fill();
    ctx.strokeStyle = pal.badgeStroke;
    ctx.stroke();

    drawAvatar(ctx, badgeX + 14, 59, 9);
    ctx.save();
    ctx.beginPath();
    ctx.rect(badgeX + 26, 46, badgeW - 32, 26);
    ctx.clip();
    ctx.fillStyle = pal.badgeText;
    ctx.font = "400 12px " + EXPORT_FONT;
    ctx.textBaseline = "middle";
    ctx.fillText(badgeText, badgeX + 26, 60);
    ctx.restore();

    strokeLine(ctx, x, 84, right, 84, pal.divider);

    /* limit cards */
    var gap = 16;
    var cardW = (innerW - gap) / 2;
    drawLimitCard(ctx, x, 100, cardW, "5-hour limit", c.reset5, pctText(c.limit5), pal.crimson, c.limit5 / 100, pal);
    drawLimitCard(ctx, x + cardW + gap, 100, cardW, "Weekly \u00b7 all models", c.resetWeek, pctText(c.limitWeek), pal.azure, c.limitWeek / 100, pal);

    /* split */
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = pal.title;
    ctx.font = "600 13px " + EXPORT_FONT;
    ctx.fillText("This session", x, 204);
    ctx.fillText("Breakdown", 520, 204);

    ctx.font = "400 10.5px " + EXPORT_FONT;
    var modelTextW = Math.min(ctx.measureText(c.model).width, 150);
    var tagW = modelTextW + 16;
    roundRect(ctx, right - tagW, 188, tagW, 21, 6);
    ctx.fillStyle = pal.innerFill;
    ctx.fill();
    ctx.strokeStyle = pal.innerStroke;
    ctx.stroke();
    ctx.fillStyle = pal.tagText;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(c.model, right - tagW / 2, 199, tagW - 12);

    /* session metadata: 3 x 2 */
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    var metaX = [x, x + 146, x + 292];
    var labels = [["Cost", "API", "Active"], ["Lines", "Opus", "Cache hit"]];

    [0, 1].forEach(function (row) {
      var labelY = row === 0 ? 236 : 288;
      var valueY = labelY + 18;
      labels[row].forEach(function (label, i) {
        ctx.fillStyle = pal.metaLabel;
        ctx.font = "400 10.5px " + EXPORT_FONT;
        ctx.fillText(label.toUpperCase(), metaX[i], labelY);
        ctx.fillStyle = pal.title;
        ctx.font = "400 13px " + MONO_FONT;
        if (label === "Lines") {
          ctx.fillStyle = pal.plus;
          ctx.fillText("+" + c.linesAdd, metaX[i], valueY);
          var plusW = ctx.measureText("+" + c.linesAdd).width;
          ctx.fillStyle = pal.minus;
          ctx.fillText("-" + c.linesRemove, metaX[i] + plusW + 8, valueY);
        } else if (label === "Cost") {
          ctx.fillText(c.cost, metaX[i], valueY);
        } else if (label === "API") {
          ctx.fillText(c.apiTime, metaX[i], valueY);
        } else if (label === "Active") {
          ctx.fillText(c.activeTime, metaX[i], valueY);
        } else if (label === "Opus") {
          ctx.fillText(pctText(c.opusShare), metaX[i], valueY);
        } else if (label === "Cache hit") {
          ctx.fillText(pctText(c.cacheHit), metaX[i], valueY);
        }
      });
    });

    /* breakdown rows */
    var rows = [
      ["Input", c.input],
      ["Output", c.output],
      ["Cache read", c.cacheRead],
      ["Cache write", c.cacheWrite]
    ];

    rows.forEach(function (row, i) {
      var y = 234 + i * 30;
      if (i > 0) strokeLine(ctx, 520, y - 22, right, y - 22, pal.divider);
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = pal.secondary;
      ctx.font = "400 12.5px " + EXPORT_FONT;
      ctx.fillText(row[0], 520, y);
      ctx.textAlign = "right";
      ctx.fillStyle = pal.title;
      ctx.font = "400 12.5px " + MONO_FONT;
      ctx.fillText(row[1], right, y, 200);
    });

    ctx.textAlign = "left";
    ctx.fillStyle = pal.faint;
    ctx.font = "400 10.5px " + EXPORT_FONT;
    ctx.fillText("30d volume \u00b7 " + fmtShort(state.lifetime), 520, 352);

    /* context */
    strokeLine(ctx, x, 372, right, 372, pal.divider);

    ctx.fillStyle = pal.title;
    ctx.font = "600 13px " + EXPORT_FONT;
    ctx.textBaseline = "alphabetic";
    ctx.fillText("What's using your limits?", x, 398);

    ctx.font = "400 11.5px " + EXPORT_FONT;
    var modelPillW = ctx.measureText(c.modelFilter).width + 34;
    drawPill(ctx, right, 390, c.modelFilter, pal);
    drawPill(ctx, right - modelPillW - 8, 390, rangeLabel(c.range), pal);

    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = pal.secondary;
    ctx.font = "400 11.5px " + EXPORT_FONT;
    ctx.fillText("Last " + rangeLabel(c.range) + " \u00b7 approximate, overlapping measures \u00b7 this machine only, excludes claude.ai", x, 424);

    ctx.font = "600 12.5px " + EXPORT_FONT;
    ctx.fillStyle = pal.title;
    var shareText = currentShare() + "%";
    ctx.fillText(shareText, x, 450);
    var shareW = ctx.measureText(shareText).width;

    ctx.font = "400 12.5px " + EXPORT_FONT;
    ctx.fillStyle = pal.bodySoft;
    var rest = "ran above 150k context";
    ctx.fillText(rest, x + shareW + 6, 450);
    var restW = ctx.measureText(rest).width;
    ctx.beginPath();
    ctx.setLineDash([2, 2]);
    ctx.strokeStyle = pal.secondary;
    ctx.lineWidth = 1;
    ctx.moveTo(x + shareW + 6, 454.5);
    ctx.lineTo(x + shareW + 6 + restW, 454.5);
    ctx.stroke();
    ctx.setLineDash([]);

    /* tip */
    strokeLine(ctx, x, 476, right, 476, pal.divider);
    ctx.fillStyle = pal.title;
    ctx.font = "600 12px " + EXPORT_FONT;
    ctx.fillText("Tip", x, 498);
    ctx.fillStyle = pal.secondary;
    ctx.font = "400 11.5px " + EXPORT_FONT;
    ctx.fillText("Longer sessions are more expensive even when cached. /compact mid-task, /clear when switching to new tasks.", x, 518, innerW);

    return canvas;
  }

  function exportClaudeTokensPNG() {
    var t = state.tokens;
    var s = tokenStats();
    var scale = 2;
    var W = 900;
    var cardX = 24, cardY = 20, cardW = 852;
    var isModels = t.tab === "models";
    var cardH = isModels ? 484 : 588;
    var H = cardH + 40;

    var canvas = document.createElement("canvas");
    canvas.width = W * scale;
    canvas.height = H * scale;
    var ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);

    var pal = exportPalette("claude-tokens");
    var tkPal = TK_COLORS[state.theme] || TK_COLORS.dark;

    ctx.fillStyle = pal.canvas;
    ctx.fillRect(0, 0, W, H);

    roundRect(ctx, cardX + 0.5, cardY + 0.5, cardW - 1, cardH - 1, 16);
    ctx.fillStyle = pal.cardFill;
    ctx.fill();
    ctx.strokeStyle = pal.cardStroke;
    ctx.lineWidth = 1;
    ctx.stroke();

    var x = 52;
    var right = 848;
    var innerW = right - x;

    /* navigation */
    ctx.textBaseline = "middle";
    var pillH = 32;
    var pillY = 44;
    ctx.font = "600 13.5px " + EXPORT_FONT;
    var ovW = ctx.measureText("Overview").width + 32;
    if (!isModels) {
      roundRect(ctx, x, pillY, ovW, pillH, pillH / 2);
      ctx.fillStyle = pal.pillFill;
      ctx.fill();
      ctx.strokeStyle = pal.pillStroke;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.fillStyle = isModels ? pal.secondary : pal.pillText;
    ctx.textAlign = "center";
    ctx.fillText("Overview", x + ovW / 2, pillY + pillH / 2 + 1);

    ctx.font = "500 13.5px " + EXPORT_FONT;
    var modX = x + ovW + 18;
    var modW = ctx.measureText("Models").width + 32;
    if (isModels) {
      roundRect(ctx, modX, pillY, modW, pillH, pillH / 2);
      ctx.fillStyle = pal.pillFill;
      ctx.fill();
      ctx.strokeStyle = pal.pillStroke;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.fillStyle = isModels ? pal.pillText : pal.secondary;
    ctx.textAlign = "center";
    ctx.fillText("Models", modX + modW / 2, pillY + pillH / 2 + 1);

    /* filter pills */
    var tfLabel = t.timeframe === "all" ? "All time" : t.timeframe;
    var pills = ["Model: " + t.modelFilter, tfLabel];
    ctx.font = "500 12.5px " + EXPORT_FONT;
    var px = right;
    for (var p = pills.length - 1; p >= 0; p--) {
      var pW = ctx.measureText(pills[p]).width + 26;
      var pX = px - pW;
      roundRect(ctx, pX, 46, pW, 28, 14);
      ctx.fillStyle = pal.filterFill;
      ctx.fill();
      ctx.strokeStyle = pal.filterStroke;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = pal.filterText;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(pills[p], pX + pW / 2, 61);
      px = pX - 8;
    }

    if (!isModels) {
      /* stat cards */
      var stats = [
        ["Sessions", nf.format(s.sessions)],
        ["Messages", nf.format(s.messages)],
        ["Total tokens", fmtShort(s.total)],
        ["Active days", String(s.days)],
        ["Peak hour", s.peakHour],
        ["Favorite model", s.favoriteModel]
      ];
      var gap = 14;
      var boxW = (innerW - gap * 2) / 3;
      var boxH = 74;
      stats.forEach(function (st, i) {
        var col = i % 3;
        var row = Math.floor(i / 3);
        var bx = x + col * (boxW + gap);
        var by = 98 + row * (boxH + gap);

        roundRect(ctx, bx + 0.5, by + 0.5, boxW - 1, boxH - 1, 10);
        ctx.fillStyle = pal.boxFill;
        ctx.fill();
        ctx.strokeStyle = pal.boxStroke;
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.textAlign = "left";
        ctx.textBaseline = "alphabetic";
        ctx.fillStyle = pal.label;
        ctx.font = "400 13px " + EXPORT_FONT;
        ctx.fillText(st[0], bx + 16, by + 27, boxW - 32);
        ctx.fillStyle = pal.title;
        ctx.font = "700 22px " + EXPORT_FONT;
        ctx.fillText(st[1], bx + 16, by + 56, boxW - 32);
      });

      /* activity matrix */
      var mGap = 4, mCell = 29;
      var mW = 24 * mCell + 23 * mGap;
      var mX = x + (innerW - mW) / 2;
      var mY = 288;
      var density = t.density / 100;
      tkCells.forEach(function (cell, i) {
        var d = Math.floor(i / 24);
        var h = i % 24;
        var level = tkLevel(cell, density);
        roundRect(ctx, mX + h * (mCell + mGap), mY + d * (mCell + mGap), mCell, mCell, 4);
        ctx.fillStyle = tkPal[level];
        ctx.fill();
      });
    } else {
      /* per-model breakdown */
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = pal.soft;
      ctx.font = "600 13px " + EXPORT_FONT;
      ctx.fillText("Per-model token breakdown", x, 122);
      ctx.textAlign = "right";
      ctx.fillStyle = pal.secondary;
      ctx.font = "400 12px " + EXPORT_FONT;
      ctx.fillText(tfLabel, right, 122);

      var base = t.total * TK_TIMEFRAME_MULT[t.timeframe].total;
      var maxShare = TK_MODELS[0].share;
      var rowH = 84, rowGap = 14;
      TK_MODELS.forEach(function (m, i) {
        var ry = 140 + i * (rowH + rowGap);
        var dimmed = t.modelFilter !== "All" && t.modelFilter !== m.key;
        ctx.save();
        ctx.globalAlpha = dimmed ? 0.4 : 1;
        roundRect(ctx, x + 0.5, ry + 0.5, innerW - 1, rowH - 1, 10);
        ctx.fillStyle = pal.boxFill;
        ctx.fill();
        ctx.strokeStyle = pal.boxStroke;
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.textAlign = "left";
        ctx.textBaseline = "alphabetic";
        ctx.fillStyle = pal.title;
        ctx.font = "600 15px " + EXPORT_FONT;
        ctx.fillText(m.name, x + 18, ry + 33);

        ctx.textAlign = "right";
        ctx.fillStyle = pal.title;
        ctx.font = "600 15px " + EXPORT_FONT;
        var valText = fmtShort(base * m.share);
        ctx.fillText(valText, right - 18, ry + 33);
        var valW = ctx.measureText(valText).width;
        ctx.fillStyle = pal.secondary;
        ctx.font = "400 12.5px " + EXPORT_FONT;
        ctx.fillText(trim1(m.share * 100) + "%", right - 18 - valW - 12, ry + 33);

        roundRect(ctx, x + 18, ry + 52, innerW - 36, 8, 4);
        ctx.fillStyle = pal.track;
        ctx.fill();
        var fillW = (innerW - 36) * Math.max(0.02, m.share / maxShare);
        roundRect(ctx, x + 18, ry + 52, fillW, 8, 4);
        ctx.fillStyle = tkModelColor(m);
        ctx.fill();
        ctx.restore();
      });
    }

    /* footer comparison */
    var cardBottom = cardY + cardH;
    strokeLine(ctx, x, cardBottom - 64, right, cardBottom - 64, pal.divider);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = pal.soft;
    ctx.font = "400 14px " + EXPORT_FONT;
    ctx.fillText(tkFooterText(), x, cardBottom - 30, innerW);

    return canvas;
  }

  function drawInfoDot(ctx, cx, cy, r, color) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = "600 " + Math.round(r * 1.3) + "px " + EXPORT_FONT;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("i", cx, cy + 0.5);
    ctx.restore();
  }

  function drawPlusBadge(ctx, cx, cy, r, pal) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = pal.plusBg;
    ctx.fill();
    ctx.strokeStyle = pal.plusFg;
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    var arm = r * 0.42;
    ctx.beginPath();
    ctx.moveTo(cx - arm, cy);
    ctx.lineTo(cx + arm, cy);
    ctx.moveTo(cx, cy - arm);
    ctx.lineTo(cx, cy + arm);
    ctx.stroke();
  }

  // Fixed landscape canvas. The export never reads the viewport or screen
  // size: it is always 960 logical px wide with a 2-column tile grid, so a
  // phone and a desktop get the same picture. Only the number of rows follows
  // the hidden tiles. Card height matches the on-screen tile (164px).
  function exportCodexUsagePNG() {
    var u = state.codexUsage;
    var scale = 2;
    var W = 960;
    var padX = 24;
    var gap = 16;
    var cardH = 164;
    var gridW = W - padX * 2;
    var cardW = (gridW - gap) / 2;

    var cards = [
      { kind: "limit", label: "5 hour usage limit", pct: u.limit5, reset: u.reset5 },
      { kind: "limit", label: "Weekly usage limit", pct: u.limitWeek, reset: u.resetWeek }
    ];
    if (u.showCodeReview) cards.push({ kind: "review", label: "Code review", pct: u.codeReview, info: u.codeReviewInfo });
    if (u.showCredits) cards.push({ kind: "credits", label: "Credits remaining", credits: u.credits, help: u.creditsHelp, info: u.creditsInfo });

    var rows = Math.ceil(cards.length / 2);
    var gridTop = 78;
    var H = gridTop + rows * cardH + Math.max(0, rows - 1) * gap + 28;

    var canvas = document.createElement("canvas");
    canvas.width = W * scale;
    canvas.height = H * scale;
    var ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);

    var pal = exportPalette("codex-usage");
    ctx.fillStyle = pal.canvas;
    ctx.fillRect(0, 0, W, H);

    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = pal.title;
    ctx.font = "700 22px " + EXPORT_FONT;
    ctx.fillText("Balance", padX, 54);

    cards.forEach(function (card, i) {
      var col = i % 2;
      var row = Math.floor(i / 2);
      var x = padX + col * (cardW + gap);
      var y = gridTop + row * (cardH + gap);

      roundRect(ctx, x + 0.5, y + 0.5, cardW - 1, cardH - 1, 16);
      ctx.fillStyle = pal.cardFill;
      ctx.fill();
      ctx.strokeStyle = pal.cardStroke;
      ctx.lineWidth = 1;
      ctx.stroke();

      var px = x + 26;
      var right = x + cardW - 26;
      var innerW = right - px;

      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = pal.label;
      ctx.font = "400 14px " + EXPORT_FONT;
      ctx.fillText(card.label, px, y + 42, innerW);

      if (card.kind === "credits") {
        drawPlusBadge(ctx, right - 17, y + 40, 17, pal);

        ctx.textAlign = "left";
        ctx.textBaseline = "alphabetic";
        ctx.fillStyle = pal.value;
        ctx.font = "700 26px " + EXPORT_FONT;
        ctx.fillText(nf.format(card.credits), px, y + 88, innerW - 40);

        ctx.fillStyle = pal.muted;
        ctx.font = "400 12.5px " + EXPORT_FONT;
        var maxW = innerW - 24;
        ctx.fillText(card.help, px, y + 132, maxW);
        var helpW = Math.min(ctx.measureText(card.help).width, maxW);
        drawInfoDot(ctx, px + helpW + 14, y + 128, 7, pal.info);
      } else {
        var pctStr = pctText(card.pct);
        ctx.fillStyle = pal.value;
        ctx.font = "700 26px " + EXPORT_FONT;
        var pctW = ctx.measureText(pctStr).width;
        ctx.fillText(pctStr, px, y + 84);
        ctx.fillStyle = pal.valueSoft;
        ctx.font = "400 18px " + EXPORT_FONT;
        ctx.fillText("remaining", px + pctW + 9, y + 84);
        if (card.kind === "review") {
          var remW = ctx.measureText("remaining").width;
          drawInfoDot(ctx, px + pctW + 9 + remW + 18, y + 77.5, 8, pal.info);
        }

        var barY = y + 100;
        roundRect(ctx, px, barY, innerW, 10, 5);
        ctx.fillStyle = pal.track;
        ctx.fill();
        var fillW = innerW * clamp(card.pct, 0, 100) / 100;
        if (fillW > 0.5) {
          roundRect(ctx, px, barY, Math.max(fillW, 10), 10, 5);
          ctx.fillStyle = barColor(card.pct);
          ctx.fill();
        }

        if (card.kind === "limit") {
          ctx.fillStyle = pal.muted;
          ctx.font = "400 12.5px " + EXPORT_FONT;
          ctx.fillText(card.reset, px, y + 138, innerW);
        }
      }
    });

    return canvas;
  }

  function exportPNG() {
    if (state.style === "codex-usage") return exportCodexUsagePNG();
    if (state.style === "claude-model") return exportClaudePNG();
    if (state.style === "claude-tokens") return exportClaudeTokensPNG();
    return exportOpenAIPNG();
  }

  function triggerDownload(href, name) {
    var a = document.createElement("a");
    a.href = href;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  el("downloadPng").addEventListener("click", function () {
    try {
      var canvas = exportPNG();
      var name = "token-activity-" + ((state.handle || "profile").replace(/^@/, "").replace(/[^\w.-]/g, "") || "profile") + ".png";

      // Some mobile browsers fail to encode a large canvas to a blob.
      // Fall back to a data URL so the same image still downloads.
      var saveDataUrl = function () {
        try {
          triggerDownload(canvas.toDataURL("image/png"), name);
          setStatus("PNG downloaded.");
        } catch (e) {
          setStatus("PNG export failed.");
        }
      };

      if (canvas.toBlob) {
        canvas.toBlob(function (blob) {
          if (!blob) { saveDataUrl(); return; }
          var url = URL.createObjectURL(blob);
          triggerDownload(url, name);
          setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
          setStatus("PNG downloaded.");
        }, "image/png");
      } else {
        saveDataUrl();
      }
    } catch (e) {
      setStatus("PNG export failed.");
    }
  });

  /* ----------------------------- window events -------------------------- */
  var resizeTimer = null;

  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      hideTip();
      renderCharts();
    }, 150);
  });

  window.addEventListener("scroll", hideTip, { passive: true });

  /* -------------------------------- boot -------------------------------- */
  loadState();
  buildGrid();
  buildTokensMatrix();
  syncFields();
  applyView();
  applyStyle();
  applyTheme();
  render();
  writeUrl();
})();
