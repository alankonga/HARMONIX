/* Excel export for the appliance load calculator. Builds a real .xlsx file (cells, formulas, drop-downs and a chart)
   from the loads the customer selected. No libraries and no internet are needed.
   The Harmonix "Solar load assessment" template is the guide for the layout; only the selected loads are exported. */
(function () {
  "use strict";
  var L = window.HXL;

  var zip = window.hxZip.zip;
  var download = function (filename, bytes) { window.hxZip.download(filename, bytes, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"); };

  var esc = function (s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); };
  var col = function (n) { var s = ""; n++; while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
  var serial = function (d) { return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(1899, 11, 30)) / 86400000); };

  /* ---------- styles: describe a look once, get a style number ---------- */
  function Styles() { this.fonts = []; this.fills = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>']; this.borders = ['<border><left/><right/><top/><bottom/><diagonal/></border>']; this.fmts = []; this.xfs = []; this.cache = {}; this.get({}); }
  var BUILTIN = { General: 0, "0": 1, "0.00": 2, "#,##0": 3, "#,##0.00": 4, "0%": 9 };
  Styles.prototype.idx = function (list, xml) { var i = list.indexOf(xml); if (i < 0) { list.push(xml); i = list.length - 1; } return i; };
  Styles.prototype.get = function (o) {
    var key = JSON.stringify(o); if (this.cache[key] !== undefined) return this.cache[key];
    var font = "<font>" + (o.b ? "<b/>" : "") + (o.i ? "<i/>" : "") + '<sz val="' + (o.sz || 10) + '"/><color rgb="FF' + (o.color || "000000") + '"/><name val="Arial"/></font>';
    var fill = o.fill ? '<fill><patternFill patternType="solid"><fgColor rgb="FF' + o.fill + '"/><bgColor indexed="64"/></patternFill></fill>' : null;
    var C = "C9D3E0", border = o.border === "all" ? '<border><left style="thin"><color rgb="FF' + C + '"/></left><right style="thin"><color rgb="FF' + C + '"/></right><top style="thin"><color rgb="FF' + C + '"/></top><bottom style="thin"><color rgb="FF' + C + '"/></bottom><diagonal/></border>'
      : o.border === "bottom" ? '<border><left/><right/><top/><bottom style="medium"><color rgb="FF0B1B33"/></bottom><diagonal/></border>' : null;
    var fmtId = 0; if (o.fmt) { fmtId = BUILTIN[o.fmt]; if (fmtId === undefined) { var fi = this.fmts.indexOf(o.fmt); if (fi < 0) { this.fmts.push(o.fmt); fi = this.fmts.length - 1; } fmtId = 164 + fi; } }
    var xf = '<xf numFmtId="' + fmtId + '" fontId="' + this.idx(this.fonts, font) + '" fillId="' + (fill ? this.idx(this.fills, fill) : 0) + '" borderId="' + (border ? this.idx(this.borders, border) : 0) + '" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="' + (o.h || "general") + '" vertical="' + (o.v || "center") + '"' + (o.wrap ? ' wrapText="1"' : "") + (o.indent ? ' indent="' + o.indent + '"' : "") + "/></xf>";
    this.xfs.push(xf); this.cache[key] = this.xfs.length - 1; return this.cache[key];
  };
  Styles.prototype.xml = function () {
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      (this.fmts.length ? '<numFmts count="' + this.fmts.length + '">' + this.fmts.map(function (f, i) { return '<numFmt numFmtId="' + (164 + i) + '" formatCode="' + esc(f) + '"/>'; }).join("") + "</numFmts>" : "") +
      '<fonts count="' + this.fonts.length + '">' + this.fonts.join("") + '</fonts><fills count="' + this.fills.length + '">' + this.fills.join("") + '</fills><borders count="' + this.borders.length + '">' + this.borders.join("") + "</borders>" +
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="' + this.xfs.length + '">' + this.xfs.join("") + '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  };

  /* ---------- one worksheet ---------- */
  function sheetXml(sh) {
    var merges = [], rows = "", maxC = 1;
    sh.rows.forEach(function (row, ri) {
      var r = ri + 1, cells = "", c = 0;
      (row.cells || []).forEach(function (cell) {
        if (!cell) { c++; return; }
        var ref = col(c) + r, st = cell.s || 0, span = cell.span || 1, body, num = typeof cell.v === "number" && isFinite(cell.v);
        if (cell.f !== undefined) body = '<c r="' + ref + '" s="' + st + '"' + (num ? "" : ' t="str"') + "><f>" + esc(cell.f) + "</f><v>" + (num ? cell.v : esc(cell.v === undefined || cell.v === null ? "" : cell.v)) + "</v></c>";
        else if (num) body = '<c r="' + ref + '" s="' + st + '"><v>' + cell.v + "</v></c>";
        else if (cell.v === undefined || cell.v === null || cell.v === "") body = '<c r="' + ref + '" s="' + st + '"/>';
        else body = '<c r="' + ref + '" s="' + st + '" t="inlineStr"><is><t xml:space="preserve">' + esc(cell.v) + "</t></is></c>";
        cells += body;
        for (var q = 1; q < span; q++) cells += '<c r="' + col(c + q) + r + '" s="' + st + '"/>';
        if (span > 1) merges.push(ref + ":" + col(c + span - 1) + r);
        c += span;
      });
      if (c > maxC) maxC = c;
      rows += '<row r="' + r + '"' + (row.h ? ' ht="' + row.h + '" customHeight="1"' : "") + ">" + cells + "</row>";
    });
    var cols = sh.cols.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join("");
    var view = '<sheetViews><sheetView showGridLines="0" workbookViewId="0"' + (sh.tab ? ' tabSelected="1"' : "") + ">" + (sh.freeze ? '<pane ySplit="' + sh.freeze + '" topLeftCell="A' + (sh.freeze + 1) + '" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft"/>' : "") + "</sheetView></sheetViews>";
    var dv = (sh.validations || []).map(function (v) { return v.xml; }).join("");
    var fo = sh.footer, hf = fo ? "<headerFooter><oddFooter>&amp;L" + esc(fo.left) + "&amp;C" + esc(fo.center) + "&amp;RPage &amp;P of &amp;N</oddFooter></headerFooter>" : "";
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>' +
      '<dimension ref="A1:' + col(maxC - 1) + sh.rows.length + '"/>' + view + '<sheetFormatPr defaultRowHeight="15"/><cols>' + cols + "</cols><sheetData>" + rows + "</sheetData>" +
      (merges.length ? '<mergeCells count="' + merges.length + '">' + merges.map(function (m) { return '<mergeCell ref="' + m + '"/>'; }).join("") + "</mergeCells>" : "") +
      (dv ? '<dataValidations count="' + sh.validations.length + '">' + dv + "</dataValidations>" : "") +
      '<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.9" header="0.3" footer="0.4"/><pageSetup paperSize="9" orientation="' + (sh.landscape ? "landscape" : "portrait") + '" fitToWidth="1" fitToHeight="0"/>' + hf + (sh.drawing ? '<drawing r:id="rId1"/>' : "") + "</worksheet>";
  }

  /* ---------- the workbook ---------- */
  function loadWorkbook(d) {
    var st = new Styles(), co = d.company, cl = d.client, s = d.settings, name = (cl.name || "").trim(), who = name ? " FOR " + name.toUpperCase() : "";
    var NAVY = "0B1B33", GREY = "F2F5F9", GREEN = "E3F4EC", BLUE = "1F4E9E";
    var S = {
      title: st.get({ b: 1, sz: 16, color: "FFFFFF", fill: NAVY, h: "left", indent: 1 }), sub: st.get({ sz: 10, color: "FFFFFF", fill: NAVY, h: "left", indent: 1 }), note: st.get({ i: 1, sz: 9, color: "51627A", wrap: 1, h: "left", v: "top" }),
      label: st.get({ b: 1, fill: GREY, border: "all", wrap: 1, h: "left", indent: 1 }), inText: st.get({ color: BLUE, border: "all", wrap: 1, h: "left", indent: 1 }), inTop: st.get({ color: BLUE, border: "all", wrap: 1, h: "left", v: "top", indent: 1 }),
      inDate: st.get({ color: BLUE, border: "all", fmt: "dd/mm/yyyy", h: "left", indent: 1 }), th: st.get({ b: 1, color: "FFFFFF", fill: NAVY, border: "all", wrap: 1, h: "center" }), text: st.get({ border: "all", wrap: 1, h: "left", indent: 1 }),
      center: st.get({ border: "all", h: "center" }), inName: st.get({ color: BLUE, border: "all", wrap: 1, h: "left", indent: 1 }), inInt: st.get({ color: BLUE, border: "all", fmt: "#,##0", h: "right" }), inHrs: st.get({ color: BLUE, border: "all", fmt: "0.0", h: "right" }),
      inCtr: st.get({ color: BLUE, border: "all", h: "center" }), int: st.get({ border: "all", fmt: "#,##0", h: "right" }), dec1: st.get({ border: "all", fmt: "0.0", h: "right" }), dec2: st.get({ border: "all", fmt: "#,##0.00", h: "right" }),
      totLabel: st.get({ b: 1, fill: GREY, border: "all", h: "left", indent: 1 }), totInt: st.get({ b: 1, fill: GREY, border: "all", fmt: "#,##0", h: "right" }), section: st.get({ b: 1, sz: 11, color: NAVY, border: "bottom", h: "left" }),
      keyInt: st.get({ b: 1, fill: GREEN, border: "all", fmt: "#,##0", h: "right" }), keyDec: st.get({ b: 1, fill: GREEN, border: "all", fmt: "#,##0.00", h: "right" }), keyText: st.get({ b: 1, fill: GREEN, border: "all", h: "right" }),
      pct: st.get({ color: BLUE, border: "all", fmt: "0%", h: "right" }), inDec: st.get({ color: BLUE, border: "all", fmt: "#,##0.00", h: "right" }), inDec1: st.get({ color: BLUE, border: "all", fmt: "0.0", h: "right" }), unit: st.get({ border: "all", h: "left", indent: 1, color: "51627A" }),
      band: st.get({ b: 1, color: "FFFFFF", fill: NAVY, h: "center", wrap: 1 }), bandText: st.get({ color: "FFFFFF", fill: NAVY, h: "center", wrap: 1 })
    };
    var sheets = [], cellN = function (v, sty, extra) { var o = { v: v, s: sty }; if (extra) for (var k in extra) o[k] = extra[k]; return o; };
    var footer = { left: co.name, center: co.phone + "  |  " + co.email };
    function band(rows, width) {
      rows.push({ h: 12, cells: [] });
      rows.push({ h: 24, cells: [cellN(co.name.toUpperCase(), S.band, { span: width })] });
      rows.push({ h: 22, cells: [cellN("Phone / WhatsApp: " + co.phone + "     |     Email: " + co.email + "     |     " + co.location, S.bandText, { span: width })] });
      rows.push({ h: 20, cells: [cellN(co.tagline, S.bandText, { span: width })] });
    }
    function head(rows, title, sub, width) { rows.push({ h: 34, cells: [cellN(title + who, S.title, { span: width })] }); rows.push({ h: 20, cells: [cellN(sub, S.sub, { span: width })] }); rows.push({ h: 8, cells: [] }); }

    /* the loads that were selected: only these go into the file */
    var all = d.items.map(function (a) { return { name: a.name, w: a.w, qty: a.qty, day: a.day, night: a.night, backed: a.backed !== false, surge: a.surge || 1 }; });
    var items = all.filter(function (a) { return a.backed; }), offGrid = all.filter(function (a) { return !a.backed; });   // loads left on the grid are not part of the sizing, so they are only named in a note
    var useSurge = !!s.useSurge, R = L.compute(items, s), n = items.length;
    var dateStr = d.date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

    /* --- Client Details --- */
    var cd = [], pairs = [["Client name", name, S.inText, 22], ["Phone", cl.phone || "", S.inText, 22], ["Email", cl.email || "", S.inText, 22], ["Site location", cl.site || "", S.inText, 22], ["Assessment date", serial(d.date), S.inDate, 22], ["Quotation number", cl.quote || "", S.inText, 22], ["Prepared by", cl.by || co.name, S.inText, 22], ["Site notes", cl.notes || "", S.inTop, 70], ["Client signature", "", S.inText, 40], ["Approval date", "", S.inText, 22]];
    head(cd, "SOLAR LOAD ASSESSMENT FORM", "Prepared by " + co.name + "   |   " + dateStr, 2);
    pairs.forEach(function (p) { cd.push({ h: p[3], cells: [cellN(p[0], S.label), cellN(p[1], p[2])] }); });
    band(cd, 2);
    sheets.push({ name: "Client Details", cols: [26, 58], rows: cd, footer: footer });

    /* --- Summary (written second, but needs the Load Schedule addresses first) --- */
    var c0 = { no: "A", name: "B", w: "C", qty: "D", day: "E", night: "F", back: "G" }, next = 7;
    if (useSurge) c0.surge = col(next++);
    c0.conn = col(next++); c0.dayWh = col(next++); c0.nightWh = col(next++); c0.totWh = col(next++); if (useSurge) c0.extra = col(next++);
    var width = next, r1 = 5, rN = 4 + n, T = rN + 1, LS = "'Load Schedule'!", rng = function (c) { return LS + c + r1 + ":" + c + rN; };

    var sm = [], rowOf = {}, line = function (key, label, cell, unit) { sm.push({ h: 20, cells: [cellN(label, S.text), cell, cellN(unit || "", S.unit)] }); rowOf[key] = sm.length; return sm.length; };
    head(sm, "SOLAR SYSTEM SUMMARY", "Preliminary sizing: a qualified installer should confirm before purchase.", 3);
    sm.push({ h: 22, cells: [cellN("Demand", S.th), cellN("Value", S.th), cellN("Unit", S.th)] });
    line("day", "Day energy", { f: LS + c0.dayWh + T + "/1000", v: R.dayK, s: S.dec2 }, "kWh/day");
    line("night", "Night energy", { f: LS + c0.nightWh + T + "/1000", v: R.nightK, s: S.dec2 }, "kWh/day");
    line("tot", "Total energy", { f: LS + c0.totWh + T + "/1000", v: R.totK, s: S.dec2 }, "kWh/day");
    line("grow", "Total incl. growth", { f: "B" + rowOf.tot + "*(1+Settings!B14)", v: R.totGrowK, s: S.dec2 }, "kWh/day");
    line("conn", "Connected load", { f: LS + c0.conn + T + "/1000", v: R.connK, s: S.dec2 }, "kW");
    line("run", "Running peak", { f: "B" + rowOf.conn + "*Settings!B15", v: R.runK, s: S.dec2 }, "kW");
    if (useSurge) line("surge", "Surge peak (motor starting)", { f: "B" + rowOf.run + "+MAX(" + rng(c0.extra) + ")/1000", v: R.surgeK, s: S.dec2 }, "kW");
    sm.push({ h: 10, cells: [] });
    sm.push({ h: 22, cells: [cellN("Recommended equipment", S.th), cellN("Value", S.th), cellN("Unit", S.th)] });
    var g = "IF($B$" + rowOf.conn + "=0,\"\",", has = R.hasLoad;
    line("panels", "Solar panels", { f: g + "ROUNDUP(B" + rowOf.grow + "/(Settings!B5*Settings!B8)/(Settings!B6/1000),0))", v: has ? R.panels : "", s: S.keyInt }, "panels");
    line("array", "Solar array", { f: g + "B" + rowOf.panels + "*Settings!B6/1000)", v: has ? R.arrayK : "", s: S.keyDec }, "kWp");
    line("area", "Panel area (panels only)", { f: g + "ROUNDUP(B" + rowOf.panels + "*Settings!B7,0))", v: has ? R.carport : "", s: S.int }, "m\u00B2");
    line("breq", "Battery energy required", { f: g + "B" + rowOf.night + "*(1+Settings!B14)*Settings!B13/(Settings!B11*Settings!B12))", v: has ? R.battReq : "", s: S.dec2 }, "kWh");
    line("mods", "Battery modules", { f: g + "ROUNDUP(B" + rowOf.breq + "/Settings!B9,0))", v: has ? R.modules : "", s: S.int }, "modules");
    line("binst", "Battery installed", { f: g + "B" + rowOf.mods + "*Settings!B9)", v: has ? R.battK : "", s: S.keyDec }, "kWh");
    line("bah", "Battery capacity", { f: g + "B" + rowOf.binst + "*1000/Settings!B10)", v: has ? R.battAh : "", s: S.int }, "Ah");
    var need = "B" + rowOf.run + "*(1+Settings!B16)";
    line("inv", "Inverter (continuous), recommended", { f: g + "IF(" + need + ">50,\"Over range\",LOOKUP(" + need + "-0.000001,{0,3,5,6,8,10,12,15,20,25,30,40},{3,5,6,8,10,12,15,20,25,30,40,50})))", v: has ? (R.inverter === null ? "Over range" : R.inverter) : "", s: S.keyText }, "kW");
    line("mppt", "MPPT charge current", { f: g + "ROUNDUP(B" + rowOf.array + "*1000/Settings!B10*(1+Settings!B17),0))", v: has ? R.mppt : "", s: S.int }, "A");
    sm.push({ h: 10, cells: [] });
    sm.push({ h: 22, cells: [cellN("Checks", S.th), cellN("Value", S.th), cellN("Unit", S.th)] });
    line("c24", "Rows over 24 h/day", { f: "SUMPRODUCT(--((" + rng("E") + "+" + rng("F") + ")>24))", v: R.checks.over24, s: S.int }, "rows");
    line("cmiss", "Rows with a Qty but missing data", { f: "SUMPRODUCT((" + rng("D") + "<>\"\")*(((" + rng("B") + "=\"\")+(" + rng("C") + "=\"\")+(" + rng("G") + "=\"\"))>0))", v: R.checks.missing, s: S.int }, "rows");
    band(sm, 3);
    var summary = { name: "Summary", cols: [38, 14, 12, 3, 12, 12, 12, 12, 12, 12, 12, 12], rows: sm, landscape: false, footer: footer, drawing: n > 0 };

    /* --- Load Schedule --- */
    var ls = [];
    head(ls, "ELECTRICAL LOAD SCHEDULE", "Only the loads selected for this assessment are listed. Change a quantity, wattage or hours and the Summary updates.", width);
    var hdr = ["No.", "Appliance", "Rated power (W)", "Qty", "Day use (h)", "Night use (h)", "Solar-backed?"]; if (useSurge) hdr.push("Surge factor"); hdr.push("Connected load (W)", "Day energy (Wh)", "Night energy (Wh)", "Total energy (Wh)"); if (useSurge) hdr.push("Extra surge (W)");
    ls.push({ h: 36, cells: hdr.map(function (h) { return cellN(h, S.th); }) });
    items.forEach(function (a, i) {
      var r = r1 + i, rr = R.rows[i], cells = [cellN(i + 1, S.center), cellN(a.name, S.inName), cellN(a.w, S.inInt), cellN(a.qty, S.inInt), cellN(a.day, S.inHrs), cellN(a.night, S.inHrs), cellN(a.backed ? "Yes" : "No", S.inCtr)];
      if (useSurge) cells.push(cellN(a.surge, S.inHrs));
      cells.push({ f: "(G" + r + "=\"Yes\")*C" + r + "*D" + r, v: rr.J, s: S.int }, { f: c0.conn + r + "*E" + r, v: rr.K, s: S.int }, { f: c0.conn + r + "*F" + r, v: rr.L, s: S.int }, { f: c0.dayWh + r + "+" + c0.nightWh + r, v: rr.M, s: S.int });
      if (useSurge) cells.push({ f: c0.conn + r + "*MAX(" + c0.surge + r + "-1,0)", v: rr.N, s: S.int });
      ls.push({ h: 20, cells: cells });
    });
    var tot = [cellN("TOTAL", S.totLabel, { span: 3 }), cellN(n ? items.reduce(function (t, a) { return t + a.qty; }, 0) : 0, S.totInt)]; tot[1].f = "SUM(D" + r1 + ":D" + rN + ")";
    tot.push(cellN("", S.totLabel), cellN("", S.totLabel), cellN("", S.totLabel)); if (useSurge) tot.push(cellN("", S.totLabel));
    [["conn", R.J], ["dayWh", R.K], ["nightWh", R.L], ["totWh", R.M]].forEach(function (p) { var cc = cellN(p[1], S.totInt); cc.f = "SUM(" + c0[p[0]] + r1 + ":" + c0[p[0]] + rN + ")"; tot.push(cc); });
    if (useSurge) tot.push(cellN("", S.totLabel));
    if (n) ls.push({ h: 22, cells: tot });
    ls.push({ h: 8, cells: [] });
    (offGrid.length ? ["Not included in this sizing (left on the grid): " + offGrid.map(function (a) { return a.qty + " x " + a.name + " (" + a.w + " W)"; }).join(", ") + "."] : []).concat(["Set \"Solar-backed\" to No for any load that stays on the grid, such as an instant shower or oven.", "Watts and hours are estimates unless taken from the appliance label: replace them with nameplate ratings and actual use."]).concat(useSurge ? ["Surge factors (fridge 3, freezer 3, pump 3, washing machine 2) are assumptions: confirm them with the supplier."] : []).forEach(function (t) { ls.push({ h: 26, cells: [cellN(t, S.note, { span: width })] }); });
    band(ls, width);
    var vals = [{ xml: '<dataValidation type="list" allowBlank="1" showErrorMessage="1" sqref="G' + r1 + ":G" + Math.max(rN, r1) + '"><formula1>"Yes,No"</formula1></dataValidation>' },
      { xml: '<dataValidation type="decimal" operator="greaterThanOrEqual" allowBlank="1" showErrorMessage="1" error="Enter a number of 0 or more." sqref="C' + r1 + ":F" + Math.max(rN, r1) + '"><formula1>0</formula1></dataValidation>' }];
    var lcols = [5, 30, 13, 7, 10, 10, 12]; if (useSurge) lcols.push(10); lcols.push(13, 13, 13, 13); if (useSurge) lcols.push(12);
    var sched = { name: "Load Schedule", cols: lcols, rows: ls, freeze: 4, landscape: true, footer: footer, validations: n ? vals : [] };

    /* --- Settings (the numbers used for the sizing; no equipment lists) --- */
    var se = [], pc = function (k) { return { v: s[k], s: S.pct }; };
    head(se, "DESIGN SETTINGS", "Blue numbers are the assumptions used. Check them against datasheets for each project.", 4);
    se.push({ h: 22, cells: [cellN("Setting", S.th), cellN("Value", S.th), cellN("Unit", S.th), cellN("Source / note", S.th)] });
    var note = "Set in the Harmonix load calculator";
    [["Peak sun hours", { v: s.sun, s: S.inDec1 }, "h/day"], ["Panel rating", { v: s.panel, s: S.inInt }, "W"], ["Panel area", { v: s.area, s: S.inDec1 }, "m\u00B2 each"], ["PV performance ratio", pc("pr"), ""], ["Battery module size", { v: s.module, s: S.inDec }, "kWh"], ["System voltage (nominal)", { v: s.volt, s: S.inInt }, "V"],
      ["Depth of discharge", pc("dod"), ""], ["Battery + inverter efficiency", pc("eff"), ""], ["Days of battery autonomy", { v: s.days, s: S.inDec1 }, "days"], ["Growth margin", pc("growth"), ""], ["Simultaneity factor", pc("simul"), ""], ["Inverter safety margin", pc("invM"), ""], ["MPPT safety margin", pc("mpptM"), ""]].forEach(function (p) {
      se.push({ h: 20, cells: [cellN(p[0], S.text), cellN(p[1].v, p[1].s), cellN(p[2], S.unit), cellN(note, S.unit)] });
    });
    se.push({ h: 20, cells: [cellN("Motor start-up surge", S.text), cellN(useSurge ? "Included" : "Not included", S.inCtr), cellN("", S.unit), cellN(note, S.unit)] });
    band(se, 4);
    var settings = { name: "Settings", cols: [34, 14, 12, 44], rows: se, footer: footer };

    /* --- Design Notes --- */
    var nt = [], notes = [["1", "Excluded / non-backed-up loads", "The solar system is not intended to supply the instant shower or the oven. These appliances must remain excluded from the solar-backed load schedule and must not be counted when sizing the inverter, battery bank or PV array."],
      ["2", "Panel mounting", "Mounting type (roof / carport / ground): ________. Confirm layout, orientation, tilt, shading, access and structural loading."], ["3", "Inverter and battery location", "Location: ________. Allow for protection equipment, ventilation, safe access, cable routes and maintenance clearances."]];
    head(nt, "SOLAR SYSTEM DESIGN NOTES", "Complete these on site.", 3);
    notes.forEach(function (x) { nt.push({ h: 48, cells: [cellN(Number(x[0]), S.center), cellN(x[1], S.label), cellN(x[2], S.text)] }); });
    nt.push({ h: 8, cells: [] }); nt.push({ h: 30, cells: [cellN("Upon customer approval of the quotation, finalise the mounting design, panel layout and equipment location against the manufacturers' requirements.", S.note, { span: 3 })] });
    band(nt, 3);
    var notesSheet = { name: "Design Notes", cols: [5, 32, 90], rows: nt, footer: footer };

    var all = [sheets[0], summary, sched, settings, notesSheet]; all[0].tab = true;

    /* --- parts --- */
    var X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', files = [], hasChart = n > 0;
    var ct = X + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>' +
      all.map(function (x, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join("") +
      (hasChart ? '<Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/><Override PartName="/xl/charts/chart1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>' : "") + "</Types>";
    files.push({ name: "[Content_Types].xml", data: ct });
    files.push({ name: "_rels/.rels", data: X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>' });
    files.push({ name: "docProps/core.xml", data: X + '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>' + esc("Solar load assessment" + (name ? " for " + name : "")) + "</dc:title><dc:creator>" + esc(co.name) + '</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">' + new Date().toISOString().replace(/\.\d+Z$/, "Z") + "</dcterms:created></cp:coreProperties>" });
    files.push({ name: "xl/workbook.xml", data: X + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView activeTab="0"/></bookViews><sheets>' + all.map(function (x, i) { return '<sheet name="' + esc(x.name) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join("") + '</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>' });
    files.push({ name: "xl/_rels/workbook.xml.rels", data: X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + all.map(function (x, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join("") + '<Relationship Id="rId' + (all.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' });
    all.forEach(function (x, i) { files.push({ name: "xl/worksheets/sheet" + (i + 1) + ".xml", data: sheetXml(x) }); });
    if (hasChart) {
      files.push({ name: "xl/worksheets/_rels/sheet2.xml.rels", data: X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing1.xml"/></Relationships>' });
      var rows2 = Math.max(18, n + 6);
      files.push({ name: "xl/drawings/drawing1.xml", data: X + '<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><xdr:twoCellAnchor><xdr:from><xdr:col>4</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>3</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:to><xdr:col>12</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>' + (3 + rows2) + '</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to><xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="2" name="Chart 1"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart"><c:chart xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:id="rId1"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor></xdr:wsDr>' });
      files.push({ name: "xl/drawings/_rels/drawing1.xml.rels", data: X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/chart" Target="../charts/chart1.xml"/></Relationships>' });
      var catC = items.map(function (a, i) { return '<c:pt idx="' + i + '"><c:v>' + esc(a.name) + "</c:v></c:pt>"; }).join(""), valC = R.rows.map(function (r, i) { return '<c:pt idx="' + i + '"><c:v>' + r.M + "</c:v></c:pt>"; }).join("");
      files.push({ name: "xl/charts/chart1.xml", data: X + '<c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><c:roundedCorners val="0"/><c:chart><c:title><c:tx><c:rich><a:bodyPr/><a:p><a:pPr><a:defRPr sz="1200" b="1"/></a:pPr><a:r><a:rPr lang="en-US" sz="1200" b="1"/><a:t>Daily energy by appliance (Wh)</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title><c:autoTitleDeleted val="0"/><c:plotArea><c:layout/><c:barChart><c:barDir val="bar"/><c:grouping val="clustered"/><c:varyColors val="0"/><c:ser><c:idx val="0"/><c:order val="0"/><c:tx><c:v>Total energy (Wh)</c:v></c:tx><c:spPr><a:solidFill><a:srgbClr val="2F6DB5"/></a:solidFill></c:spPr><c:invertIfNegative val="0"/><c:cat><c:strRef><c:f>' + LS + "$B$" + r1 + ":$B$" + rN + '</c:f><c:strCache><c:ptCount val="' + n + '"/>' + catC + '</c:strCache></c:strRef></c:cat><c:val><c:numRef><c:f>' + LS + "$" + c0.totWh + "$" + r1 + ":$" + c0.totWh + "$" + rN + '</c:f><c:numCache><c:formatCode>General</c:formatCode><c:ptCount val="' + n + '"/>' + valC + '</c:numCache></c:numRef></c:val></c:ser><c:gapWidth val="60"/><c:axId val="111111"/><c:axId val="222222"/></c:barChart><c:catAx><c:axId val="111111"/><c:scaling><c:orientation val="maxMin"/></c:scaling><c:delete val="0"/><c:axPos val="l"/><c:numFmt formatCode="General" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:crossAx val="222222"/><c:crosses val="autoZero"/><c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="0"/></c:catAx><c:valAx><c:axId val="222222"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="b"/><c:majorGridlines/><c:numFmt formatCode="#,##0" sourceLinked="0"/><c:majorTickMark val="out"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:crossAx val="111111"/><c:crosses val="max"/><c:crossBetween val="between"/></c:valAx></c:plotArea><c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart></c:chartSpace>' });
    }
    files.push({ name: "xl/styles.xml", data: st.xml() });
    return zip(files);
  }
  window.hxXlsx = { version: "3", loadWorkbook: loadWorkbook, download: download };
})();
