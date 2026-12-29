/* Calculators: appliance load + system sizing, and solar savings estimator. All maths runs in the browser. */
(function () {
  "use strict";
  var H = window.HX, $ = function (id) { return document.getElementById(id); };
  var SIZES = [1, 1.5, 2, 3, 3.6, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 80, 100, 150, 200];
  var nextSize = function (kw) { for (var i = 0; i < SIZES.length; i++) if (SIZES[i] >= kw) return SIZES[i]; return Math.ceil(kw / 10) * 10; };
  var halfUp = function (x) { return Math.ceil(x * 2) / 2; };
  var f1 = function (x) { return (Math.round(x * 10) / 10).toLocaleString("en-KE", { maximumFractionDigits: 1 }); };
  var f2 = function (x) { return (Math.round(x * 100) / 100).toLocaleString("en-KE", { maximumFractionDigits: 2 }); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var PR = 0.75, AREA550 = 2.6;
  var DOD = { lfp: 0.9, lead: 0.5 };
  function copy(text, btn) {
    var done = function () { if (btn) { var t = btn.textContent; btn.textContent = "Copied"; setTimeout(function () { btn.textContent = t; }, 1500); } };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, done); else done();
  }
  function printTool(el) {
    document.querySelectorAll(".tool").forEach(function (t) { t.classList.remove("print-area"); });
    el.classList.add("print-area"); window.print();
  }

  /* ---------- 1. Appliance load calculator ---------- */
  /* Uses the Harmonix "Solar load assessment" method (assets/js/loadmodel.js), the same as the Excel template. */
  var lcEl = $("lc-body");
  if (lcEl && window.HXL) {
    var L = window.HXL, CATALOG = L.CATALOG, DEF = L.DEFAULTS;
    var CHIPS = ["Fridge", "Freezer", "TV", "LED bulbs", "Laptop", "Phone chargers", "Wi-Fi router", "Standing fans", "Microwave", "Electric kettle", "Iron box", "Washing machine", "Water pump", "Security floodlights", "Desktop computer", "Printer"];
    var byName = {}; CATALOG.forEach(function (c) { byName[c[0]] = c; });
    var SET = [["sun", "lc-sun", false], ["panel", "lc-panel", false], ["area", "lc-area", false], ["pr", "lc-pr", true], ["module", "lc-module", false], ["volt", "lc-volt", false], ["dod", "lc-dod", true], ["eff", "lc-eff", true], ["days", "lc-days", false], ["growth", "lc-growth", true], ["simul", "lc-simul", true], ["invM", "lc-invm", true], ["mpptM", "lc-mpptm", true]];
    var ZERO_OK = { growth: 1, invM: 1, mpptM: 1 };
    // The appliance list and customer details live only in this browser tab: a refresh keeps them, a new visit starts empty.
    // Only the system settings are remembered on the device.
    var SESSION = "hx_load_session", ss = null;
    try { ss = JSON.parse(sessionStorage.getItem(SESSION) || "null"); } catch (e) { ss = null; }
    var S = ss || { items: [], s: window.hxStore.get("load_settings", {}), c: {} };
    var items = S.items, st = Object.assign({}, DEF, S.s), cust = S.c || {}, last = null;
    var save = function () { try { sessionStorage.setItem(SESSION, JSON.stringify({ items: items, s: st, c: cust })); } catch (e) { /* ignore */ } window.hxStore.set("load_settings", st); };

    [["lc-cust", "name"], ["lc-site", "site"], ["lc-phone", "phone"], ["lc-email", "email"], ["lc-quote", "quote"], ["lc-by", "by"], ["lc-notes", "notes"]].forEach(function (p) {
      var el = $(p[0]); el.value = cust[p[1]] || ""; el.addEventListener("input", function () { cust[p[1]] = el.value; save(); });
    });
    $("lc-presets").innerHTML = CHIPS.map(function (n, i) { return '<button type="button" class="chip" data-p="' + i + '">+ ' + esc(n) + '</button>'; }).join("");
    $("lc-more").innerHTML = '<option value="">More appliances...</option>' + CATALOG.filter(function (c) { return CHIPS.indexOf(c[0]) < 0; }).map(function (c) { return '<option value="' + esc(c[0]) + '">' + esc(c[0]) + " (" + c[1] + " W)</option>"; }).join("");
    function fillSettings() { SET.forEach(function (p) { $(p[1]).value = p[2] ? Math.round(st[p[0]] * 10000) / 100 : st[p[0]]; }); $("lc-usesurge").checked = !!st.useSurge; surgeUI(); }
    // Motor start-up surge is optional: its field, column and results only appear when it is switched on.
    function surgeUI() { var on = !!st.useSurge; $("lc-surge-wrap").hidden = !on; $("lc-surge-hint").hidden = !on; $("lc-th-surge").hidden = !on; }
    $("lc-usesurge").addEventListener("change", function () { st.useSurge = this.checked; surgeUI(); save(); draw(); calc(); });
    SET.forEach(function (p) {
      $(p[1]).addEventListener("input", function () {
        var v = parseFloat(this.value); if (p[2]) v = v / 100;
        if (!isFinite(v) || v < 0 || (v === 0 && !ZERO_OK[p[0]])) return;
        st[p[0]] = v; save(); calc();
      });
    });
    fillSettings();
    // Wipes everything: appliances, customer details, settings and results.
    $("lc-defaults").addEventListener("click", function () {
      if (!confirm("Clear everything (appliances, customer details and settings) and start again?")) return;
      items.length = 0; Object.keys(cust).forEach(function (k) { delete cust[k]; }); Object.assign(st, DEF);
      ["lc-cust", "lc-site", "lc-phone", "lc-email", "lc-quote", "lc-by", "lc-notes"].forEach(function (id) { $(id).value = ""; });
      $("lc-form").reset(); $("lc-qty").value = 1; $("lc-day").value = 2; $("lc-night").value = 2; $("lc-surge").value = 1; $("lc-backed").checked = true; $("lc-more").value = "";
      fillSettings(); save(); draw(); calc();
    });

    var add = function (name, w, qty, d, n, surge, preset, backed) {
      var ex = items.filter(function (i) { return i.name.toLowerCase() === name.toLowerCase() && (preset || i.w === w); })[0];
      if (ex) ex.qty += qty; else items.push({ name: name, w: w, qty: qty, day: d, night: n, backed: backed !== false, surge: surge || 1, status: preset ? "Estimated" : "Confirmed" });
      save(); draw(); calc();
    };
    $("lc-presets").addEventListener("click", function (e) { var b = e.target.closest("[data-p]"); if (!b) return; var c = byName[CHIPS[+b.dataset.p]]; add(c[0], c[1], 1, c[2], c[3], c[4], true); });
    // Choosing from the list adds nothing until "Add" is pressed, so browsing the list with the keyboard or scrolling never adds an appliance by accident.
    $("lc-more-add").addEventListener("click", function () { var sel = $("lc-more"), c = byName[sel.value]; if (c) { add(c[0], c[1], 1, c[2], c[3], c[4], true); sel.value = ""; } });
    $("lc-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var n = $("lc-name").value.trim(), w = parseFloat($("lc-w").value);
      if (!n || !(w > 0)) return;
      add(n, w, Math.max(1, parseInt($("lc-qty").value) || 1), Math.min(24, Math.max(0, parseFloat($("lc-day").value) || 0)), Math.min(24, Math.max(0, parseFloat($("lc-night").value) || 0)), Math.min(10, Math.max(1, parseFloat($("lc-surge").value) || 1)), false, $("lc-backed").checked);
      e.target.reset(); $("lc-qty").value = 1; $("lc-day").value = 2; $("lc-night").value = 2; $("lc-surge").value = 1; $("lc-backed").checked = true; $("lc-name").focus();
    });
    var whOf = function (a) { return a.backed === false ? 0 : a.w * a.qty * (a.day + a.night); };
    function draw() {
      if (!items.length) { lcEl.innerHTML = '<tr><td colspan="8" class="hint" style="padding:1.2rem;text-align:center">No appliances yet. Tap a quick-add button above or enter your own.</td></tr>'; return; }
      lcEl.innerHTML = items.map(function (a, i) {
        var num = function (k, min, max, step, lab) { return '<td data-l="' + lab + '"><input type="number" min="' + min + '"' + (max ? ' max="' + max + '"' : "") + ' step="' + step + '" value="' + a[k] + '" data-k="' + k + '" aria-label="' + lab + ' for ' + esc(a.name) + '"></td>'; };
        return '<tr data-i="' + i + '"><td data-l="Appliance"><strong>' + esc(a.name) + '</strong>' + (a.status === "Estimated" ? ' <span class="tag" data-est title="Typical value: change it to the label on your appliance">typical</span>' : '') + '</td>' +
          num("w", 1, 0, "any", "Watts (W)") + num("qty", 1, 0, "1", "Qty") + num("day", 0, 24, "0.5", "Day hours") + num("night", 0, 24, "0.5", "Night hours") + (st.useSurge ? num("surge", 1, 10, "0.5", "Surge factor") : "") +
          '<td data-l="Solar-backed"><input type="checkbox" data-k="backed"' + (a.backed === false ? "" : " checked") + ' aria-label="Solar-backed: ' + esc(a.name) + '" title="Untick if this appliance stays on the grid"></td>' +
          '<td class="num" data-l="Wh per day" data-wh>' + Math.round(whOf(a)).toLocaleString() + '</td>' +
          '<td data-l=""><button type="button" class="link" data-rm aria-label="Remove ' + esc(a.name) + '" title="Remove">&times;</button></td></tr>';
      }).join("");
    }
    lcEl.addEventListener("input", function (e) {
      var tr = e.target.closest("tr[data-i]"); if (!tr) return; var a = items[+tr.dataset.i], k = e.target.dataset.k; if (!k) return;
      if (k === "backed") a.backed = e.target.checked;
      else {
        var v = parseFloat(e.target.value);
        a[k] = k === "qty" ? Math.max(1, Math.floor(v) || 1) : k === "w" ? Math.max(1, v || 1) : k === "surge" ? Math.min(10, Math.max(1, v || 1)) : Math.min(24, Math.max(0, v || 0));
        if (k === "w" || k === "day" || k === "night") { a.status = "Confirmed"; var t = tr.querySelector("[data-est]"); if (t) t.remove(); }
      }
      tr.querySelector("[data-wh]").textContent = Math.round(whOf(a)).toLocaleString(); save(); calc();
    });
    lcEl.addEventListener("click", function (e) { var b = e.target.closest("[data-rm]"); if (!b) return; items.splice(+b.closest("tr").dataset.i, 1); save(); draw(); calc(); });
    $("lc-clear").addEventListener("click", function () { if (items.length && !confirm("Remove all appliances?")) return; items.length = 0; save(); draw(); calc(); });

    function calc() {
      var out = $("lc-out");
      if (!items.length) { last = null; out.innerHTML = '<div class="out-empty"><strong>Your results will appear here</strong><br>Add the appliances you want to power and we will size the solar array, battery and inverter for you.</div>'; toggleBtns(true); return; }
      var R = L.compute(items, st);
      if (!R.hasLoad) { last = null; out.innerHTML = '<div class="out-empty"><strong>No solar-backed load yet</strong><br>Tick "Solar" for at least one appliance to see the system size.</div>'; toggleBtns(true); return; }
      var mx = Math.max(R.dayK, R.nightK, 0.001), tot = R.totK, whTot = R.M || 1;
      var inv = R.inverter !== null ? R.inverter : Math.ceil(R.runK * (1 + st.invM)), invTxt = R.inverter !== null ? R.inverter + " kW" : "over " + L.SIZES[L.SIZES.length - 1] + " kW";
      var top = items.map(function (a) { return { n: a.name, wh: whOf(a) }; }).filter(function (t) { return t.wh > 0; }).sort(function (x, y) { return y.wh - x.wh; }).slice(0, 3);
      var est = R.checks.estimated, pct = function (x) { return Math.round(x * 1000) / 10; };
      last = { kind: "load", dailyKwh: tot, peakKw: R.runK, pvKwp: R.arrayK, panels: R.panels, panelW: st.panel, inverterKw: inv, batteryKwh: R.battK, batteryV: st.volt, systemType: R.battK > 0 ? "hybrid" : "grid-tied", date: new Date().toISOString() };
      last.summary = ["Load calculator summary (Harmonix Energy)", "Daily energy: " + f1(tot) + " kWh (day " + f1(R.dayK) + ", night " + f1(R.nightK) + "), " + f1(R.totGrowK) + " kWh with " + pct(st.growth) + "% growth", "Connected load: " + f1(R.connK) + " kW; running peak " + f1(R.runK) + " kW" + (st.useSurge ? "; surge peak " + f1(R.surgeK) + " kW" : "") + "; inverter " + invTxt,
        "Solar array: " + f1(R.arrayK) + " kWp = " + R.panels + " x " + st.panel + " W panels (about " + R.carport + " m2)", "Battery: " + R.modules + " x " + st.module + " kWh = " + f2(R.battK) + " kWh at " + st.volt + " V (" + Math.round(R.battAh) + " Ah)", "Charge controller: about " + R.mppt + " A MPPT (if not built into the inverter)",
        "Appliances: " + items.map(function (a) { return a.qty + " x " + a.name + " " + a.w + "W"; }).join(", ")].join("\n");
      out.innerHTML = '<div class="kpis"><div class="kpi hl"><small>Solar array</small><strong>' + f1(R.arrayK) + ' kWp</strong></div><div class="kpi"><small>Panels (' + st.panel + ' W)</small><strong>' + R.panels + '</strong></div><div class="kpi"><small>Battery installed</small><strong>' + f1(R.battK) + ' kWh</strong></div><div class="kpi"><small>Inverter</small><strong>' + invTxt + '</strong></div></div>' +
        '<h3 style="font-size:1rem">Energy use per day</h3><div class="bars"><div class="bar"><span>Daytime</span><div class="bar-track"><i style="width:' + (R.dayK / mx * 100) + '%"></i></div><b>' + f2(R.dayK) + ' kWh</b></div><div class="bar"><span>Night</span><div class="bar-track"><i class="n" style="width:' + (R.nightK / mx * 100) + '%"></i></div><b>' + f2(R.nightK) + ' kWh</b></div></div>' +
        '<table class="mini"><tr><th>Item</th><th>Result</th></tr><tr><td>Total energy per day</td><td><strong>' + f1(tot) + ' kWh</strong> (+' + pct(st.growth) + '% growth = ' + f1(R.totGrowK) + ' kWh)</td></tr><tr><td>Connected solar-backed load</td><td>' + f1(R.connK) + ' kW</td></tr><tr><td>Running peak (' + pct(st.simul) + '% on together)</td><td>' + f1(R.runK) + ' kW</td></tr>' + (st.useSurge ? '<tr><td>Surge peak (motor starting)</td><td>' + f1(R.surgeK) + ' kW</td></tr>' : '') + '<tr><td>Panel area</td><td>about ' + R.carport + ' m&sup2;</td></tr>' +
        '<tr><td>Battery</td><td>' + R.modules + ' &times; ' + st.module + ' kWh modules = ' + f2(R.battK) + ' kWh (' + Math.round(R.battAh) + ' Ah at ' + st.volt + ' V)</td></tr><tr><td>MPPT charge controller</td><td>about ' + R.mppt + ' A at ' + st.volt + ' V</td></tr></table>' +
        '<p class="hint"><strong>Biggest users:</strong> ' + top.map(function (t) { return esc(t.n) + ' (' + Math.round(t.wh / whTot * 100) + '%)'; }).join(", ") + '. Reducing these cuts the system size the most.</p>' +
        (est ? '<p class="hint">' + est + ' appliance' + (est > 1 ? "s use" : " uses") + ' typical values. Replace them with the figures on your appliance labels for a more accurate size.</p>' : '') +
        (R.checks.over24 ? '<p class="hint" style="color:#b42318">' + R.checks.over24 + ' appliance(s) have day + night hours over 24. Please check them.</p>' : '');
      toggleBtns(false);
    }
    function toggleBtns(dis) { ["lc-save", "lc-wa", "lc-copy", "lc-print", "lc-xlsx"].forEach(function (id) { $(id).disabled = dis; $(id).style.opacity = dis ? .5 : 1; }); }
    $("lc-xlsx").parentNode.insertAdjacentHTML("afterend", '<p class="hint" style="margin:.6rem 0 0;font-size:.75rem">Excel export version 3 (only the appliances you add are exported)</p>');
    $("lc-save").addEventListener("click", function () { if (!last) return; window.hxStore.set("design", last); this.textContent = "Saved for your proposal"; var b = this; setTimeout(function () { b.textContent = "Use in a proposal"; }, 2000); });
    $("lc-wa").addEventListener("click", function () { if (last) window.openWA(last.summary + "\n\nPlease prepare a quotation for this."); });
    $("lc-copy").addEventListener("click", function () { if (last) copy(last.summary, this); });
    $("lc-print").addEventListener("click", function () { if (last) printTool($("tool-load")); });

    /* Export: fills the Harmonix "Solar load assessment" Excel template (client details, load schedule, summary, settings, notes). */
    $("lc-xlsx").addEventListener("click", function () {
      if (!last) return;
      // Safety check: stops an old copy of the export files from quietly producing the old spreadsheet.
      if (!window.hxXlsx || window.hxXlsx.version !== "3" || window.hxXlsx.loadWorkbook.length !== 1) {
        alert("The Excel export files on this website are out of date, so the export was stopped.\n\nUpload every file from the latest update (including assets/js/xlsx.js and assets/js/zip.js), delete assets/js/xlsx-template.js if it is there, wait a minute, then refresh this page with Ctrl+F5.");
        return;
      }
      var name = (cust.name || "").trim();
      if (!name) {
        name = (window.prompt("Customer name for the title of the spreadsheet:", "") || "").trim();
        if (name) { cust.name = name; $("lc-cust").value = name; save(); }
      }
      var now = new Date();
      var bytes = window.hxXlsx.loadWorkbook({ client: { name: name, phone: cust.phone, email: cust.email, site: cust.site, quote: cust.quote, by: cust.by, notes: cust.notes }, date: now, items: items, settings: st,
        company: { name: H.company, phone: H.phoneDisplay, email: H.email, location: H.location, tagline: "Solar \u2022 Electrical \u2022 Security solutions across Kenya" } });
      var slug = name.replace(/[^a-z0-9]+/gi, "-").replace(/^-+|-+$/g, "") || "Customer";
      window.hxXlsx.download("Harmonix-Load-Schedule-" + slug + "-" + now.toISOString().slice(0, 10) + ".xlsx", bytes);
    });
    draw(); calc();
  }

  
/* ---------- 2. Solar savings and sizing estimator ---------- */
  var seOut = $("se-out");
  if (seOut) {
    var mode = "bill", lastS = null;
    ["se-tariff", "se-sun", "se-panel"].forEach(function (id) { $(id).value = { "se-tariff": H.tariff, "se-sun": H.sunHours, "se-panel": H.panelWatts }[id]; });
    document.querySelectorAll("[data-mode]").forEach(function (b) { b.addEventListener("click", function () { mode = b.dataset.mode; document.querySelectorAll("[data-mode]").forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); $("se-bill-wrap").classList.toggle("hidden", mode !== "bill"); $("se-units-wrap").classList.toggle("hidden", mode !== "units"); est(); }); });
    var syncType = function () { var off = $("se-type").value === "grid"; $("se-backup-wrap").classList.toggle("hidden", off); $("se-batt-wrap").classList.toggle("hidden", off); };
    $("se-type").addEventListener("change", syncType); syncType();
    document.querySelectorAll("#tool-solar input, #tool-solar select").forEach(function (el) { el.addEventListener("input", est); el.addEventListener("change", est); });
    function est() {
      var tariff = parseFloat($("se-tariff").value) || 0, bill = parseFloat($("se-bill").value) || 0, units = parseFloat($("se-units").value) || 0;
      var monthly = mode === "bill" ? (tariff ? bill / tariff : 0) : units;
      var cover = Math.min(100, Math.max(10, parseFloat($("se-cover").value) || 80)) / 100, sun = parseFloat($("se-sun").value) || H.sunHours, pw = parseFloat($("se-panel").value) || H.panelWatts;
      var roof = parseFloat($("se-roof").value) || 0, cost = parseFloat($("se-cost").value) || 0, type = $("se-type").value;
      if (!(monthly > 0)) { seOut.innerHTML = '<div class="out-empty"><strong>Your estimate will appear here</strong><br>Enter your monthly electricity bill or units to see the system size, expected savings and payback.</div>'; lastS = null; ["se-wa", "se-copy", "se-print", "se-save"].forEach(function (id) { $(id).disabled = true; $(id).style.opacity = .5; }); return; }
      var size = function (c) { var daily = monthly / 30 * c, kwp = daily / (sun * PR), n = Math.max(1, Math.ceil(kwp * 1000 / pw)); var a = n * pw / 1000, gen = a * sun * 365 * PR / 12, sav = Math.min(gen, monthly) * tariff; return { c: c, kwp: a, n: n, gen: gen, sav: sav, daily: daily }; };
      var r = size(cover), area = r.n * pw / 550 * AREA550, inv = nextSize(r.kwp / 1.15), annual = r.sav * 12;
      var bk = parseFloat($("se-backup").value) || 0, batt = $("se-batt").value, avg = monthly / 30 / 24, nominal = type === "grid" ? 0 : halfUp(avg * bk / DOD[batt] / 0.95);
      var fit = roof ? (area <= roof ? "Fits in your " + roof + " m&sup2; roof space." : "Needs more than your " + roof + " m&sup2;. About " + Math.floor(roof / (pw / 550 * AREA550)) + " panels fit, so choose higher-watt panels or a lower coverage.") : "";
      var pay = cost && annual ? (cost / annual) : 0;
      lastS = { kind: "solar", dailyKwh: monthly / 30, pvKwp: r.kwp, panels: r.n, panelW: pw, inverterKw: inv, batteryKwh: nominal, batteryV: 48, systemType: type, date: new Date().toISOString() };
      lastS.summary = ["Solar estimate (Harmonix Energy)", "Usage: about " + f1(monthly) + " kWh/month" + (mode === "bill" ? " (from a KES " + bill.toLocaleString() + " bill at KES " + tariff + "/kWh)" : ""), "Target solar share: " + Math.round(cover * 100) + "%", "System: " + f1(r.kwp) + " kWp = " + r.n + " x " + pw + " W panels, inverter about " + inv + " kW" + (nominal ? ", battery about " + nominal + " kWh" : ""), "Expected solar output: about " + Math.round(r.gen) + " kWh/month", "Estimated saving: about KES " + Math.round(r.sav).toLocaleString() + "/month (KES " + Math.round(annual).toLocaleString() + "/year)" + (pay ? "; simple payback about " + f1(pay) + " years" : "")].join("\n");
      var rows = [0.5, 0.7, 0.9, 1].map(function (c) { var x = size(c); return '<tr' + (Math.abs(c - cover) < .01 ? ' style="font-weight:800"' : '') + '><td>' + Math.round(c * 100) + '%</td><td>' + f1(x.kwp) + ' kWp</td><td>' + x.n + '</td><td>KES ' + Math.round(x.sav).toLocaleString() + '</td></tr>'; }).join("");
      seOut.innerHTML = '<div class="kpis"><div class="kpi hl"><small>System size</small><strong>' + f1(r.kwp) + ' kWp</strong></div><div class="kpi"><small>Panels (' + pw + ' W)</small><strong>' + r.n + '</strong></div><div class="kpi"><small>Saving per month</small><strong>' + window.fmtKES(r.sav) + '</strong></div><div class="kpi"><small>Saving per year</small><strong>' + window.fmtKES(annual) + '</strong></div></div>' +
        '<table class="mini"><tr><td>Estimated usage</td><td><strong>' + f1(monthly) + ' kWh / month</strong></td></tr><tr><td>Solar output</td><td>about ' + Math.round(r.gen) + ' kWh / month</td></tr><tr><td>Inverter</td><td>about ' + inv + ' kW</td></tr>' + (nominal ? '<tr><td>Backup battery (' + bk + ' h)</td><td>about ' + nominal + ' kWh</td></tr>' : '') + '<tr><td>Roof space needed</td><td>about ' + Math.round(area) + ' m&sup2;</td></tr>' + (pay ? '<tr><td>Simple payback</td><td><strong>' + f1(pay) + ' years</strong></td></tr>' : '') + '</table>' + (fit ? '<p class="notice" style="margin-top:.5rem">' + fit + '</p>' : '') +
        '<h3 style="font-size:1rem;margin-top:1rem">Compare solar share</h3><table class="mini"><tr><th>Share</th><th>Size</th><th>Panels</th><th>Saving / month</th></tr>' + rows + '</table><p class="hint">Bills also include fixed charges and levies, so use the units (kWh) from your bill for the most accurate result.</p>';
      ["se-wa", "se-copy", "se-print", "se-save"].forEach(function (id) { $(id).disabled = false; $(id).style.opacity = 1; });
    }
    $("se-save").addEventListener("click", function () { if (!lastS) return; window.hxStore.set("design", lastS); var b = this; b.textContent = "Saved for your proposal"; setTimeout(function () { b.textContent = "Use in a proposal"; }, 2000); });
    $("se-wa").addEventListener("click", function () { if (lastS) window.openWA(lastS.summary + "\n\nPlease prepare a quotation for this."); });
    $("se-copy").addEventListener("click", function () { if (lastS) copy(lastS.summary, this); });
    $("se-print").addEventListener("click", function () { if (lastS) printTool($("tool-solar")); });
    est();
  }
})();
