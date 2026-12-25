/* Excel export: fills the Harmonix "Solar load assessment" template (embedded in xlsx-template.js) with the
   customer's details, appliances and settings, and saves it as a real .xlsx file (cells, formulas, drop-downs, chart).
   No libraries and no internet are needed. hxXlsx.loadWorkbook(data) returns the file bytes; hxXlsx.download() saves it. */
(function () {
  "use strict";
  var enc = new TextEncoder(), T = window.HX_TEMPLATE, L = window.HXL;

  /* ---------- zip (stored, no compression) ---------- */
  var CRC = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC[n] = c >>> 0; }
  function crc32(b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zip(files) {
    var d = new Date(), time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    var parts = [], central = [], offset = 0;
    var u16 = function (v) { return [v & 255, (v >>> 8) & 255]; }, u32 = function (v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; };
    files.forEach(function (f) {
      var name = enc.encode(f.name), data = enc.encode(f.data), crc = crc32(data);
      var head = [].concat(u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(time), u16(date), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0));
      parts.push(new Uint8Array(head), name, data);
      central.push(new Uint8Array([].concat(u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(time), u16(date), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(offset))), name);
      offset += head.length + name.length + data.length;
    });
    var cd = central.reduce(function (a, p) { return a + p.length; }, 0);
    var end = new Uint8Array([].concat(u32(0x06054b50), u16(0), u16(0), u16(files.length), u16(files.length), u32(cd), u32(offset), u16(0)));
    var all = parts.concat(central, [end]), out = new Uint8Array(all.reduce(function (a, p) { return a + p.length; }, 0)), pos = 0;
    all.forEach(function (p) { out.set(p, pos); pos += p.length; });
    return out;
  }
  function download(filename, bytes) {
    var blob = new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = filename; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }

  /* ---------- small helpers for editing the template's sheet XML ---------- */
  var esc = function (s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); };
  var cellRe = function (ref) { return new RegExp('<c r="' + ref + '"([^>]*?)(?:/>|>[\\s\\S]*?</c>)'); };
  var styleOf = function (xml, ref) { var m = cellRe(ref).exec(xml), s = m && /\ss="(\d+)"/.exec(m[1]); return s ? s[1] : "0"; };
  function mk(ref, s, val) {
    if (val === null || val === undefined || val === "") return '<c r="' + ref + '" s="' + s + '"/>';
    if (typeof val === "number") return '<c r="' + ref + '" s="' + s + '"><v>' + val + "</v></c>";
    return '<c r="' + ref + '" s="' + s + '" t="inlineStr"><is><t xml:space="preserve">' + esc(val) + "</t></is></c>";
  }
  function put(xml, ref, val, s) {
    var re = cellRe(ref); if (!re.test(xml)) throw new Error("Template cell " + ref + " not found");
    var cell = mk(ref, s !== undefined ? s : styleOf(xml, ref), val); return xml.replace(re, function () { return cell; });
  }
  function cache(xml, ref, val) {                                     // store the calculated value next to a formula
    var re = cellRe(ref), m = re.exec(xml); if (!m) throw new Error("Template cell " + ref + " not found");
    var f = /<f>[\s\S]*?<\/f>/.exec(m[0])[0], num = typeof val === "number" && isFinite(val);
    var cell = '<c r="' + ref + '" s="' + styleOf(xml, ref) + '"' + (num ? "" : ' t="str"') + ">" + f + "<v>" + (num ? val : esc(val === null || val === undefined ? "" : val)) + "</v></c>";
    return xml.replace(re, function () { return cell; });
  }
  function serial(d) { return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(1899, 11, 30)) / 86400000); }
  var norm = function (s) { return String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "").replace(/s$/, ""); };
  var ALIAS = { securitylight: "securityfloodlight" };

  var COLS = "ABCDEFGHIJKLMN";
  function scheduleRow(r, no, a, v) {                                  // one row of the Load Schedule sheet (inputs + formulas)
    var o = '<row r="' + r + '">' + mk("A" + r, 7, no);
    var vals = a ? [a.name, a.C, a.D, a.E, a.F, a.G, a.H, a.I] : [];
    for (var i = 0; i < 8; i++) o += mk(COLS[i + 1] + r, 4, vals[i]);
    var f = ['(G' + r + '="Yes")*C' + r + '*D' + r, "J" + r + "*E" + r, "J" + r + "*F" + r, "K" + r + "+L" + r, "J" + r + "*MAX(H" + r + "-1,0)"], vv = v ? [v.J, v.K, v.L, v.M, v.N] : [0, 0, 0, 0, 0];
    for (var j = 0; j < 5; j++) o += '<c r="' + COLS[9 + j] + r + '" s="12"><f>' + f[j] + "</f><v>" + vv[j] + "</v></c>";
    return o + "</row>";
  }

  /* ---------- footer: Harmonix name and contact details (printed and shown in the sheet) ---------- */
  function addFooter(xml, startRow, lastCol, co) {
    var lines = [[co.name.toUpperCase(), 19, 24], ["Phone / WhatsApp: " + co.phone + "     |     Email: " + co.email + "     |     " + co.location, 20, 22], [co.tagline, 20, 20]], rows = "", merges = [];
    lines.forEach(function (l, i) {
      var r = startRow + i; rows += '<row r="' + r + '" ht="' + l[2] + '" customHeight="1">';
      for (var c = 0; c <= lastCol; c++) rows += mk(String.fromCharCode(65 + c) + r, l[1], c === 0 ? l[0] : "");
      rows += "</row>"; merges.push("A" + r + ":" + String.fromCharCode(65 + lastCol) + r);
    });
    xml = xml.replace("</sheetData>", function () { return rows + "</sheetData>"; });
    var existing = /<mergeCells count="(\d+)">/.exec(xml);
    if (existing) {
      xml = xml.replace(existing[0], '<mergeCells count="' + (+existing[1] + merges.length) + '">').replace("</mergeCells>", merges.map(function (m) { return '<mergeCell ref="' + m + '"/>'; }).join("") + "</mergeCells>");
    } else {
      var block = '<mergeCells count="' + merges.length + '">' + merges.map(function (m) { return '<mergeCell ref="' + m + '"/>'; }).join("") + "</mergeCells>";
      var at = xml.search(/<conditionalFormatting|<dataValidations|<pageMargins/); xml = xml.slice(0, at) + block + xml.slice(at);
    }
    var hf = "<headerFooter><oddFooter>&amp;L" + esc(co.name) + "&amp;C" + esc(co.phone + "  |  " + co.email) + "&amp;RPage &amp;P of &amp;N</oddFooter></headerFooter>";
    xml = xml.replace(/(<pageSetup[^>]*\/>)/, function (m) { return m + hf; });
    return xml.replace(/<dimension ref="A1:([A-Z]+)(\d+)"\/>/, function (m, c, r) { return '<dimension ref="A1:' + c + Math.max(+r, startRow + 2) + '"/>'; });
  }

  function loadWorkbook(d) {
    var P = {}; Object.keys(T).forEach(function (k) { P[k] = T[k]; });
    var s = d.settings, co = d.company, cl = d.client, name = (cl.name || "").trim(), who = name ? " FOR " + name.toUpperCase() : "";

    /* 1. match the customer's appliances to the template's list; the rest go in the spare rows */
    var rows = L.CATALOG.map(function (c) { return { name: c[0], C: c[1], D: null, E: c[2], F: c[3], G: "Yes", H: c[4], I: "Estimated" }; }), used = {}, extras = [];
    d.items.forEach(function (it) {
      var key = norm(it.name); key = ALIAS[key] || key; var idx = -1;
      for (var i = 0; i < rows.length; i++) if (!used[i] && norm(rows[i].name) === key) { idx = i; break; }
      var rec = { name: it.name, C: it.w, D: it.qty, E: it.day, F: it.night, G: it.backed === false ? "No" : "Yes", H: it.surge || 1, I: it.status || "Estimated" };
      if (idx >= 0) { used[idx] = true; rec.name = rows[idx].name; rows[idx] = rec; } else extras.push(rec);
    });
    rows = rows.concat(extras);
    var LAST = Math.max(57, 4 + rows.length), delta = LAST - 57;
    var items = rows.map(function (r) { return { name: r.name, w: r.C, qty: r.D || 0, day: r.E || 0, night: r.F || 0, backed: r.G === "Yes", surge: r.H || 1, status: r.I }; });
    var R = L.compute(items, s);
    var Rrows = R.rows;

    /* 2. Load Schedule sheet: rewrite rows 5 to LAST, then move the totals and notes down if more rows were needed */
    var sh = P["xl/worksheets/sheet3.xml"], a0 = sh.indexOf('<row r="5">'), a1 = sh.indexOf('<row r="58"'), b1 = sh.indexOf("</sheetData>");
    var body = ""; for (var i = 0; i < LAST - 4; i++) body += scheduleRow(i + 5, i + 1, rows[i], rows[i] ? Rrows[i] : null);
    var tail = sh.slice(a1, b1), rest = sh.slice(b1), head = sh.slice(0, a0);
    var shift = function (x) { return x.replace(/([A-Z]{1,2}\$?)(\d+)/g, function (m, c, r) { return c + (+r >= 57 ? +r + delta : r); }); };
    if (delta > 0) {
      tail = shift(tail).replace(/<row r="(\d+)"/g, function (m, r) { return '<row r="' + (+r + delta) + '"'; });
      rest = rest.replace(/ref="([^"]*)"/g, function (m, v) { return /^[A-Z]/.test(v) ? 'ref="' + shift(v) + '"' : m; }).replace(/sqref="([^"]*)"/g, function (m, v) { return 'sqref="' + shift(v) + '"'; });
      head = head.replace(/<dimension ref="A1:N62"\/>/, '<dimension ref="A1:N' + (62 + delta) + '"/>');
    }
    sh = head + body + tail + rest;
    var tr = 58 + delta;
    sh = cache(sh, "J" + tr, R.J); sh = cache(sh, "K" + tr, R.K); sh = cache(sh, "L" + tr, R.L); sh = cache(sh, "M" + tr, R.M);
    sh = put(sh, "A1", "ELECTRICAL LOAD SCHEDULE" + who);
    sh = addFooter(sh, tr + 7, 13, co);
    P["xl/worksheets/sheet3.xml"] = sh;
    if (delta > 0) {
      P["xl/workbook.xml"] = P["xl/workbook.xml"].replace("$N$57", "$N$" + LAST);
      var sm = P["xl/worksheets/sheet2.xml"].replace(/'Load Schedule'!([A-Z]+)(\d+)(:([A-Z]+)(\d+))?/g, function (m, c1, r1, r, c2, r2) { return "'Load Schedule'!" + c1 + (+r1 >= 57 ? +r1 + delta : r1) + (r ? ":" + c2 + (+r2 >= 57 ? +r2 + delta : r2) : ""); });
      P["xl/worksheets/sheet2.xml"] = sm;
    }

    /* 3. Summary sheet: calculated values, title and footer */
    var u = P["xl/worksheets/sheet2.xml"];
    var vals = { B5: R.dayK, B6: R.nightK, B7: R.totK, B8: R.totGrowK, B9: R.connK, B10: R.runK, B11: R.surgeK };
    var q = R.hasLoad ? { B14: R.panels, B15: R.arrayK, B16: R.carport, B17: R.battReq, B18: R.modules, B19: R.battK, B20: R.battAh, B21: R.inverter === null ? "Over range" : R.inverter, B22: R.mppt } : { B14: "", B15: "", B16: "", B17: "", B18: "", B19: "", B20: "", B21: "", B22: "" };
    Object.keys(vals).forEach(function (k) { u = cache(u, k, vals[k]); });
    Object.keys(q).forEach(function (k) { u = cache(u, k, q[k]); });
    u = cache(u, "B25", R.checks.estimated); u = cache(u, "B26", R.checks.over24); u = cache(u, "B27", R.checks.missing);
    u = put(u, "A1", "SOLAR SYSTEM SUMMARY" + who);
    P["xl/worksheets/sheet2.xml"] = addFooter(u, 31, 2, co);

    /* 4. Client Details sheet */
    var c1 = P["xl/worksheets/sheet1.xml"];
    c1 = put(c1, "A1", "SOLAR LOAD ASSESSMENT FORM" + who);
    c1 = c1.replace('<row r="3"></row>', function () { return '<row r="3" ht="22" customHeight="1">' + mk("A3", 3, "Client name") + mk("B3", 4, name) + "</row>"; });
    c1 = put(c1, "B4", cl.phone || ""); c1 = put(c1, "B5", cl.email || ""); c1 = put(c1, "B6", cl.site || ""); c1 = put(c1, "B7", serial(d.date));
    c1 = put(c1, "B8", cl.quote || ""); c1 = put(c1, "B9", cl.by || co.name); c1 = put(c1, "B10", cl.notes || "");
    P["xl/worksheets/sheet1.xml"] = addFooter(c1, 15, 1, co);

    /* 5. Settings sheet */
    var g = P["xl/worksheets/sheet4.xml"], map = { B5: s.sun, B6: s.panel, B7: s.area, B8: s.pr, B9: s.module, B10: s.volt, B11: s.dod, B12: s.eff, B13: s.days, B14: s.growth, B15: s.simul, B16: s.invM, B17: s.mpptM };
    Object.keys(map).forEach(function (k) { g = put(g, k, map[k]); g = put(g, "D" + k.slice(1), "Set in the Harmonix load calculator: confirm for each project"); });
    g = put(g, "A1", "DESIGN SETTINGS" + who);
    P["xl/worksheets/sheet4.xml"] = addFooter(g, 36, 3, co);

    /* 6. Design Notes sheet */
    var nt = P["xl/worksheets/sheet5.xml"]; nt = put(nt, "A1", "SOLAR SYSTEM DESIGN NOTES" + who);
    P["xl/worksheets/sheet5.xml"] = addFooter(nt, 10, 2, co);

    /* 7. footer styles, document title */
    P["xl/styles.xml"] = P["xl/styles.xml"].replace('<fonts count="9">', '<fonts count="10">').replace("</fonts>", '<font><name val="Arial"/><color rgb="00FFFFFF"/></font></fonts>')
      .replace('<cellXfs count="19">', '<cellXfs count="21">').replace("</cellXfs>", '<xf numFmtId="0" fontId="3" fillId="2" borderId="0" applyAlignment="1" xfId="0"><alignment horizontal="center" vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="9" fillId="2" borderId="0" applyAlignment="1" xfId="0"><alignment horizontal="center" vertical="center" wrapText="1"/></xf></cellXfs>');
    var now = new Date().toISOString().replace(/\.\d+Z$/, "Z");
    P["docProps/core.xml"] = P["docProps/core.xml"].replace("openpyxl", esc(co.name)).replace(/(<cp:coreProperties[^>]*>)/, "$1<dc:title xmlns:dc=\"http://purl.org/dc/elements/1.1/\">" + esc("Solar load assessment" + (name ? " for " + name : "")) + "</dc:title>").replace(/(<dcterms:modified[^>]*>)[^<]*/, "$1" + now);

    var order = ["[Content_Types].xml", "_rels/.rels"], files = [];
    Object.keys(P).forEach(function (k) { if (order.indexOf(k) < 0) order.push(k); });
    order.forEach(function (k) { files.push({ name: k, data: P[k] }); });
    return zip(files);
  }
  window.hxXlsx = { loadWorkbook: loadWorkbook, download: download };
})();
