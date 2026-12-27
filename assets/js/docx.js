/* Word (.docx) export for the proposal builder. It reads the proposal as it is on the screen, including any edits
   to the wording, and writes real Word text, headings, lists and tables (not a picture). */
(function () {
  "use strict";
  var NAVY = "0B1B33", GREY = "586A82", LINE = "C9D3E0";
  var esc = function (s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); };

  /* ---- inline text: turn the text, bold, italic and line breaks of an element into Word runs ---- */
  function runs(node, st, out) {
    st = st || {}; out = out || [];
    node.childNodes.forEach(function (n) {
      if (n.nodeType === 3) { var t = n.nodeValue.replace(/\s+/g, " "); if (t) out.push({ t: t, b: st.b, i: st.i, u: st.u, c: st.c }); return; }
      if (n.nodeType !== 1) return;
      var tag = n.tagName.toLowerCase(), s = { b: st.b, i: st.i, u: st.u, c: st.c };
      if (tag === "br") { out.push({ br: true }); return; }
      if (tag === "strong" || tag === "b") s.b = true;
      if (tag === "em" || tag === "i") s.i = true;
      if (tag === "u") s.u = true;
      var style = n.getAttribute("style") || "", m = /(?:^|;)\s*color:\s*#?([0-9a-f]{6})/i.exec(style); if (m) s.c = m[1].toUpperCase();
      if (/font-weight:\s*(bold|[6-9]00)/i.test(style)) s.b = true;
      if (/font-style:\s*italic/i.test(style)) s.i = true;
      runs(n, s, out);
    });
    return out;
  }
  function runXml(r, base) {
    if (r.br) return "<w:r><w:br/></w:r>";
    var p = "";
    if (r.b || base.b) p += "<w:b/>"; if (r.i || base.i) p += "<w:i/>"; if (r.u) p += '<w:u w:val="single"/>';
    var c = r.c || base.c; if (c) p += '<w:color w:val="' + c + '"/>';
    if (base.sz) p += '<w:sz w:val="' + base.sz + '"/>';
    return "<w:r>" + (p ? "<w:rPr>" + p + "</w:rPr>" : "") + '<w:t xml:space="preserve">' + esc(r.t) + "</w:t></w:r>";
  }
  function para(rs, o) {
    o = o || {}; var base = o.base || {}, ppr = "";
    if (o.style) ppr += '<w:pStyle w:val="' + o.style + '"/>';
    if (o.keepNext) ppr += "<w:keepNext/>";
    if (o.pageBreak) ppr += "<w:pageBreakBefore/>";
    if (o.border) ppr += '<w:pBdr><w:' + o.border + ' w:val="single" w:sz="' + (o.borderSz || 6) + '" w:space="4" w:color="' + (o.borderColor || NAVY) + '"/></w:pBdr>';
    if (o.ind) ppr += '<w:ind w:left="' + o.ind + '" w:hanging="' + (o.hang || 0) + '"/>';
    if (o.spacing) ppr += '<w:spacing w:before="' + (o.spacing[0] || 0) + '" w:after="' + (o.spacing[1] || 0) + '"/>';
    if (o.jc) ppr += '<w:jc w:val="' + o.jc + '"/>';
    return "<w:p>" + (ppr ? "<w:pPr>" + ppr + "</w:pPr>" : "") + rs.map(function (r) { return runXml(r, base); }).join("") + "</w:p>";
  }
  var textOf = function (el) { return runs(el, {}, []); };
  var trim = function (rs) { // tidy leading and trailing spaces
    while (rs.length && rs[0].t !== undefined && !rs[0].t.trim()) rs.shift(); while (rs.length && rs[rs.length - 1].t !== undefined && !rs[rs.length - 1].t.trim()) rs.pop();
    if (rs.length && rs[0].t) rs[0].t = rs[0].t.replace(/^\s+/, ""); if (rs.length && rs[rs.length - 1].t) rs[rs.length - 1].t = rs[rs.length - 1].t.replace(/\s+$/, ""); return rs;
  };

  /* ---- tables ---- */
  function table(el) {
    var rows = [].slice.call(el.querySelectorAll("tr")), cols = 0;
    rows.forEach(function (tr) { var n = 0; [].forEach.call(tr.children, function (c) { n += parseInt(c.getAttribute("colspan")) || 1; }); if (n > cols) cols = n; });
    var W = 9638, widths = cols === 5 ? [0.06, 0.46, 0.1, 0.18, 0.2] : cols === 2 ? [0.38, 0.62] : null;
    var grid = ""; for (var i = 0; i < cols; i++) grid += '<w:gridCol w:w="' + Math.round(W * (widths ? widths[i] : 1 / cols)) + '"/>';
    var bd = '<w:tblBorders><w:top w:val="single" w:sz="4" w:color="' + LINE + '"/><w:left w:val="single" w:sz="4" w:color="' + LINE + '"/><w:bottom w:val="single" w:sz="4" w:color="' + LINE + '"/><w:right w:val="single" w:sz="4" w:color="' + LINE + '"/><w:insideH w:val="single" w:sz="4" w:color="' + LINE + '"/><w:insideV w:val="single" w:sz="4" w:color="' + LINE + '"/></w:tblBorders>';
    var x = '<w:tbl><w:tblPr><w:tblW w:w="' + W + '" w:type="dxa"/>' + bd + '<w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="50" w:type="dxa"/><w:left w:w="100" w:type="dxa"/><w:bottom w:w="50" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' + grid + "</w:tblGrid>";
    rows.forEach(function (tr) {
      var head = tr.parentNode.tagName.toLowerCase() === "thead", foot = tr.parentNode.tagName.toLowerCase() === "tfoot", col = 0;
      x += "<w:tr>" + (head ? "<w:trPr><w:tblHeader/></w:trPr>" : "");
      [].forEach.call(tr.children, function (c) {
        var span = parseInt(c.getAttribute("colspan")) || 1, w = 0; for (var k = 0; k < span; k++) w += Math.round(W * (widths ? widths[col + k] : 1 / cols)); col += span;
        var isTh = c.tagName.toLowerCase() === "th" || head, right = /\bnum\b/.test(c.className) || (foot && c === tr.lastElementChild);
        var rs = trim(textOf(c)), base = isTh ? { b: true, c: "FFFFFF", sz: 18 } : foot ? { b: true } : {};
        var shade = isTh ? '<w:shd w:val="clear" w:color="auto" w:fill="' + NAVY + '"/>' : foot ? '<w:shd w:val="clear" w:color="auto" w:fill="F2F5F9"/>' : "";
        x += '<w:tc><w:tcPr><w:tcW w:w="' + w + '" w:type="dxa"/>' + (span > 1 ? '<w:gridSpan w:val="' + span + '"/>' : "") + shade + "</w:tcPr>" + para(rs.length ? rs : [{ t: "" }], { base: base, jc: right ? "right" : "left" }) + "</w:tc>";
      });
      x += "</w:tr>";
    });
    return x + "</w:tbl>" + para([{ t: "" }], { spacing: [0, 60] });
  }

  /* ---- one block of the proposal ---- */
  function block(el, out, st) {
    var tag = el.tagName.toLowerCase(), cls = el.className || "";
    if (/\bdoc-head\b/.test(cls)) {                                 // letterhead: company name on the left, proposal details on the right
      var brand = el.querySelector(".brand"), meta = el.querySelector(".doc-meta");
      var bt = brand ? brand.textContent.replace(/\s+/g, " ").replace("HARMONIX ENERGY SOLUTIONS", "HARMONIX ENERGY SOLUTIONS").trim() : "";
      var name = bt.replace(/^HARMONIX\s*ENERGY SOLUTIONS$/i, "HARMONIX ENERGY SOLUTIONS");
      var left = para([{ t: /harmonix/i.test(name) ? "HARMONIX ENERGY SOLUTIONS" : name, b: true, c: NAVY }], { base: { sz: 30 }, spacing: [0, 40] });
      var mrs = meta ? trim(textOf(meta)) : [];
      out.push('<w:tbl><w:tblPr><w:tblW w:w="9638" w:type="dxa"/><w:tblBorders><w:bottom w:val="single" w:sz="18" w:color="' + NAVY + '"/></w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid><w:gridCol w:w="5000"/><w:gridCol w:w="4638"/></w:tblGrid><w:tr><w:tc><w:tcPr><w:tcW w:w="5000" w:type="dxa"/></w:tcPr>' + left + '</w:tc><w:tc><w:tcPr><w:tcW w:w="4638" w:type="dxa"/></w:tcPr>' + para(mrs, { base: { sz: 18, c: GREY }, jc: "right" }) + "</w:tc></w:tr></w:tbl>" + para([{ t: "" }], { spacing: [0, 80] }));
      return;
    }
    if (/\bsign\b/.test(cls)) {                                     // acceptance: two signature boxes
      var cells = [].slice.call(el.children).slice(0, 2);
      out.push('<w:tbl><w:tblPr><w:tblW w:w="9638" w:type="dxa"/><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid><w:gridCol w:w="4819"/><w:gridCol w:w="4819"/></w:tblGrid><w:tr>' + cells.map(function (c) {
        return '<w:tc><w:tcPr><w:tcW w:w="4819" w:type="dxa"/><w:tcBorders><w:bottom w:val="nil"/></w:tcBorders></w:tcPr>' + para([{ t: "" }], { spacing: [900, 0], border: "bottom", borderColor: NAVY, borderSz: 6 }) + para(trim(textOf(c)), { base: { sz: 18, c: GREY } }) + "</w:tc>";
      }).join("") + "</w:tr></w:tbl>" + para([{ t: "" }]));
      return;
    }
    if (tag === "h1") { out.push(para(trim(textOf(el)), { style: "Heading1", pageBreak: st.first })); st.first = false; return; }
    if (tag === "h2" || tag === "h3") { out.push(para(trim(textOf(el)), { style: "Heading2", keepNext: true, pageBreak: st.first })); st.first = false; return; }
    if (tag === "ul" || tag === "ol") {
      [].forEach.call(el.children, function (li, i) { out.push(para([{ t: (tag === "ol" ? (i + 1) + ".\u00A0" : "\u2022\u00A0\u00A0") }].concat(trim(textOf(li))), { ind: 360, hang: 360, spacing: [0, 60], pageBreak: st.first })); st.first = false; });
      return;
    }
    if (tag === "table") { if (st.first) { out.push(para([{ t: "" }], { pageBreak: true })); st.first = false; } out.push(table(el)); return; }
    if (tag === "p" && /border-top/.test(el.getAttribute("style") || "")) return;   // printed contact line: Word has its own page footer
    if (tag === "p" || tag === "div" || tag === "li") {
      var hasBlock = [].some.call(el.children, function (c) { return /^(p|div|ul|ol|table|h1|h2|h3)$/i.test(c.tagName); });
      if (hasBlock) { [].forEach.call(el.children, function (c) { block(c, out, st); }); return; }
      var rs = trim(textOf(el)); if (!rs.length) { out.push(para([{ t: "" }], { pageBreak: st.first })); st.first = false; return; }
      var grey = /color:\s*#586A82/i.test(el.getAttribute("style") || "");
      out.push(para(rs, { base: grey ? { c: GREY } : {}, spacing: [0, 100], pageBreak: st.first })); st.first = false; return;
    }
    [].forEach.call(el.children, function (c) { block(c, out, st); });
  }

  function build(articles, meta) {
    var body = [];
    [].forEach.call(articles, function (art, i) {
      if (i > 0) body.push('<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr><w:r><w:rPr><w:sz w:val="2"/></w:rPr><w:br w:type="page"/></w:r></w:p>');   // each page of the proposal starts on a new page
      var st = { first: false }; [].forEach.call(art.children, function (c) { block(c, body, st); });
    });
    var X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
    var contact = meta.company + "  |  " + meta.phone + "  |  " + meta.email + "  |  " + meta.location;
    var doc = X + "<w:document " + W + "><w:body>" + body.join("") + '<w:sectPr><w:footerReference w:type="default" r:id="rId2"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>';
    var footer = X + "<w:ftr " + W + '><w:p><w:pPr><w:pBdr><w:top w:val="single" w:sz="6" w:space="6" w:color="' + NAVY + '"/></w:pBdr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:b/><w:color w:val="' + NAVY + '"/><w:sz w:val="17"/></w:rPr><w:t xml:space="preserve">' + esc(contact) + '</w:t></w:r></w:p><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:color w:val="' + GREY + '"/><w:sz w:val="16"/></w:rPr><w:t xml:space="preserve">Page </w:t></w:r><w:fldSimple w:instr=" PAGE "><w:r><w:rPr><w:color w:val="' + GREY + '"/><w:sz w:val="16"/></w:rPr><w:t>1</w:t></w:r></w:fldSimple><w:r><w:rPr><w:color w:val="' + GREY + '"/><w:sz w:val="16"/></w:rPr><w:t xml:space="preserve"> of </w:t></w:r><w:fldSimple w:instr=" NUMPAGES "><w:r><w:rPr><w:color w:val="' + GREY + '"/><w:sz w:val="16"/></w:rPr><w:t>1</w:t></w:r></w:fldSimple></w:p></w:ftr>';
    var styles = X + "<w:styles " + W + '><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:sz w:val="20"/><w:szCs w:val="20"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="100" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>' +
      '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>' +
      '<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="120" w:after="80"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:color w:val="' + NAVY + '"/><w:sz w:val="40"/></w:rPr></w:style>' +
      '<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:pBdr><w:bottom w:val="single" w:sz="8" w:space="2" w:color="' + NAVY + '"/></w:pBdr><w:spacing w:before="280" w:after="100"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:color w:val="' + NAVY + '"/><w:sz w:val="26"/></w:rPr></w:style></w:styles>';
    var ct = X + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>';
    return window.hxZip.zip([
      { name: "[Content_Types].xml", data: ct },
      { name: "_rels/.rels", data: X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>' },
      { name: "docProps/core.xml", data: X + '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>' + esc(meta.title) + "</dc:title><dc:creator>" + esc(meta.company) + '</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">' + new Date().toISOString().replace(/\.\d+Z$/, "Z") + "</dcterms:created></cp:coreProperties>" },
      { name: "word/_rels/document.xml.rels", data: X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/></Relationships>' },
      { name: "word/document.xml", data: doc }, { name: "word/styles.xml", data: styles }, { name: "word/footer1.xml", data: footer }
    ]);
  }
  window.hxDocx = { build: build, download: function (name, bytes) { window.hxZip.download(name, bytes, "application/vnd.openxmlformats-officedocument.wordprocessingml.document"); } };
})();
