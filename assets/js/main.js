/* Shared behaviour: navigation, WhatsApp links, enquiry forms, reveal-on-scroll, hashing helper. */
(function () {
  "use strict";
  var H = window.HX;
  window.waLink = function (msg) { return "https://wa.me/" + H.phone + "?text=" + encodeURIComponent(msg); };
  window.openWA = function (msg) { window.open(window.waLink(msg), "_blank", "noopener"); };
  window.hxHash = function (s) {
    var b = new TextEncoder().encode(String(s).trim().toUpperCase());
    return crypto.subtle.digest("SHA-256", b).then(function (d) { return Array.from(new Uint8Array(d)).map(function (x) { return x.toString(16).padStart(2, "0"); }).join(""); });
  };
  window.fmtKES = function (n) { return "KES " + Math.round(n).toLocaleString("en-KE"); };
  window.hxStore = {
    get: function (k, d) { try { var v = localStorage.getItem("hx_" + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem("hx_" + k, JSON.stringify(v)); } catch (e) {} }
  };

  document.querySelectorAll("[data-wa]").forEach(function (el) {
    el.setAttribute("href", window.waLink(el.dataset.wa)); el.setAttribute("target", "_blank"); el.setAttribute("rel", "noopener");
  });
  document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  var btn = document.querySelector(".menu-toggle"), links = document.querySelector(".nav-links");
  if (btn && links) {
    btn.addEventListener("click", function () { var o = links.classList.toggle("open"); btn.setAttribute("aria-expanded", o); });
    links.addEventListener("click", function (e) { if (e.target.closest("a")) { links.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); } });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") { links.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); } });
  }

  document.querySelectorAll(".enquiry-form").forEach(function (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var d = new FormData(form), g = function (k) { return (d.get(k) || "").toString().trim(); };
      var msg = ["Hello Harmonix Energy, I would like to make an enquiry.", "Name: " + g("name"), "Phone: " + g("phone")];
      if (g("email")) msg.push("Email: " + g("email"));
      if (g("town")) msg.push("Location: " + g("town"));
      msg.push("Interested in: " + g("service"));
      if (g("details")) msg.push("Details: " + g("details"));
      window.openWA(msg.join("\n"));
      var s = form.querySelector(".form-status"); if (s) s.textContent = "Opening WhatsApp. Press send there to reach us.";
    });
  });

  /* Scroll reveal: headings, text, cards and steps fade in as they come into view.
     Content is only hidden once this script runs, and it is always revealed again by scrolling, so it can never stay invisible. */
  var SEL = ".section-head > *, .hero-grid > div:first-child > :not(h1), .hero-media, .page-hero .container > :not(h1), .two-col > .photo, .two-col > div:last-child > *, .two-col > .contact-card, .card, .step, .faq, .cta, .contact-card, .tool-head, .trust li, .check-list li, .footer-grid > div, .notice";
  var els = [];
  document.querySelectorAll(SEL).forEach(function (el) {
    if (el.closest(".drawer, .doc-wrap, .tool-body, .filters, #pr-grid") || el.classList.contains("pre")) return;
    var sib = Array.prototype.indexOf.call(el.parentElement.children, el);
    el.style.setProperty("--d", Math.min(sib, 6) * 90 + "ms");
    el.classList.add("reveal", "pre"); els.push(el);
  });
  function check() {
    var vh = window.innerHeight || document.documentElement.clientHeight;
    els = els.filter(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < vh * 0.92) { el.classList.add("in"); return false; }
      return true;
    });
    if (!els.length) { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); }
  }
  var tick = false;
  function onScroll() { if (tick) return; tick = true; requestAnimationFrame(function () { tick = false; check(); }); }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  window.addEventListener("hashchange", onScroll);
  window.addEventListener("load", check);
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) x.target.classList.add("in"); }); }, { rootMargin: "0px 0px -8% 0px" });
    els.forEach(function (el) { io.observe(el); });
  }
  requestAnimationFrame(function () { requestAnimationFrame(check); });

  /* Headline words rise in one by one */
  document.querySelectorAll(".hero h1, .page-hero h1").forEach(function (h) {
    var n = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var frag = document.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach(function (t) {
            if (!t) return;
            if (/^\s+$/.test(t)) { frag.appendChild(document.createTextNode(" ")); return; }
            var s = document.createElement("span"); s.className = "w"; s.style.setProperty("--i", n++); s.textContent = t; frag.appendChild(s);
          });
          node.replaceChild(frag, c);
        } else if (c.nodeType === 1) walk(c);
      });
    })(h);
  });
})();

/* ==========================================================
   Text size control: makes only the text bigger or smaller (backgrounds and layout stay the same).
   Use A- / A+, or type any percentage (1% up to the biggest size the browser can show).
   The saved size is restored on every page. Browsers limit text to 10,000 px.
   ========================================================== */
(function () {
  "use strict";
  var KEY = "hx_textzoom", html = document.documentElement, MIN = 0.01, MAX = 1000000;
  var STEPS = [0.01, 0.02, 0.05, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4, 5, 6, 8, 10, 12, 16, 20, 25, 32, 40, 50, 64, 80, 100, 125, 160, 200, 250, 320, 400, 500, 625, 800, 1000, 1250, 1600, 2000, 2500, 3200, 4000, 5000, 6400, 8000, 10000, 16000, 25000, 40000, 64000, 100000, 160000, 250000, 400000, 640000, 1000000];
  var z = 1;
  try { var s = parseFloat(localStorage.getItem(KEY)); if (s > 0) z = s; } catch (e) { /* ignore */ }

  function label(v) { var p = v * 100; return (p >= 100 ? Math.round(p) : Math.round(p * 100) / 100).toLocaleString("en-KE") + "%"; }
  function rootPx() { return parseFloat(getComputedStyle(html).fontSize) || 16; }
  var probe = document.createElement("span");
  probe.style.cssText = "position:absolute;visibility:hidden;left:-9999px;top:0;white-space:nowrap;font-size:calc(1rem*var(--tz,1))";
  probe.textContent = "A";

  function apply(v) {
    z = v;
    html.style.setProperty("--tz", v);
    html.classList.toggle("hx-big", v >= 1.25);
    try { if (v === 1) localStorage.removeItem(KEY); else localStorage.setItem(KEY, String(v)); } catch (e) { /* ignore */ }
  }
  // Does the browser really draw this size? (it caps font size at about 10,000 px)
  function allowed(v) { apply(v); return parseFloat(getComputedStyle(probe).fontSize) >= rootPx() * v * 0.98; }
  // The biggest size at or below v that the browser really draws.
  function clampToBrowser(v) {
    if (v <= 1 || allowed(v)) return v;
    var lo = 1, hi = v;
    for (var i = 0; i < 50; i++) { var mid = Math.sqrt(lo * hi); if (allowed(mid)) lo = mid; else hi = mid; }
    return Math.floor(lo * 100) / 100;
  }

  function build() {
    document.body.appendChild(probe);
    var box = document.createElement("div"); box.id = "tz";
    box.innerHTML = '<div id="tz-panel" hidden role="group" aria-label="Text size"><p>Text size</p><div id="tz-row"><button type="button" id="tz-down" aria-label="Smaller text">A\u2212</button><span id="tz-level" aria-live="polite"></span><button type="button" id="tz-up" aria-label="Bigger text">A+</button></div><label id="tz-custom-row" for="tz-custom">Any size, in %<span><input id="tz-custom" type="number" inputmode="decimal" min="1" step="any" placeholder="e.g. 37"><button type="button" id="tz-go">Set</button></span></label><button type="button" id="tz-reset">Reset to normal</button><p id="tz-msg" role="status"></p></div><button type="button" id="tz-btn" aria-expanded="false" aria-controls="tz-panel" aria-label="Text size">Aa</button>';
    document.body.appendChild(box);
    var panel = document.getElementById("tz-panel"), btn = document.getElementById("tz-btn"), lev = document.getElementById("tz-level"), msg = document.getElementById("tz-msg"), custom = document.getElementById("tz-custom");
    function show(m) { lev.textContent = label(z); msg.textContent = m || ""; }
    function setValue(v) {
      if (!(v > 0)) { show("Type a percentage, for example 37."); return; }
      v = Math.min(MAX, Math.max(MIN, v));
      var got = clampToBrowser(v);
      apply(got);
      show(got < v ? "This is the largest text your browser can show." : "");
    }
    function step(dir) {
      var next = null, i;
      if (dir > 0) { for (i = 0; i < STEPS.length; i++) if (STEPS[i] > z * 1.0001) { next = STEPS[i]; break; } if (next === null) next = MAX; }
      else { for (i = STEPS.length - 1; i >= 0; i--) if (STEPS[i] < z * 0.9999) { next = STEPS[i]; break; } if (next === null) next = MIN; }
      setValue(next);
    }
    document.getElementById("tz-up").onclick = function () { step(1); };
    document.getElementById("tz-down").onclick = function () { step(-1); };
    document.getElementById("tz-reset").onclick = function () { setValue(1); custom.value = ""; };
    function useCustom() { var p = parseFloat(custom.value); if (p > 0) { setValue(p / 100); custom.value = ""; } else show("Type a percentage, for example 37."); }
    document.getElementById("tz-go").onclick = useCustom;
    custom.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); useCustom(); } });
    btn.onclick = function () { var o = panel.hidden; panel.hidden = !o; btn.setAttribute("aria-expanded", String(o)); if (o) document.getElementById("tz-up").focus(); };
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !panel.hidden) { panel.hidden = true; btn.setAttribute("aria-expanded", "false"); btn.focus(); } });
    document.addEventListener("click", function (e) { if (!panel.hidden && !e.target.closest("#tz")) { panel.hidden = true; btn.setAttribute("aria-expanded", "false"); } });
    if (z !== 1) setValue(z);                                        // re-check a saved size
    show("");
  }
  if (document.body) build(); else document.addEventListener("DOMContentLoaded", build);
})();
