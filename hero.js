/* Hero slideshow + product cards. Edit HERO_SLIDES to change the background photos. */
(function () {
    "use strict";
    var HERO_SLIDES = [
        { img: "images/battery-storage.jpg", pos: "center 62%" },     // pos = which part of the photo stays in view
        { img: "images/solar-maintenance.jpg", pos: "center 32%" },   // add as many as you like
        { img: "images/solar-installation.jpg", pos: "center 28%" }
    ];
    var wrap = document.getElementById("hero-slides"), dots = document.getElementById("hero-dots"), idx = 0, timer;
    if (wrap) {
        wrap.innerHTML = HERO_SLIDES.map(function (s) { return '<div style="background-image:url(\'' + s.img + '\');' + (s.mode === "right" ? 'left:auto;width:auto;aspect-ratio:554/287;background-size:100% 100%;background-position:right center' : 'background-size:cover;background-position:' + (s.pos || 'center')) + '"' + (s.mode === "right" ? ' class="r"' : '') + '></div>'; }).join("");
        dots.innerHTML = HERO_SLIDES.map(function (s, i) { return '<button type="button" class="dt" data-i="' + i + '" aria-label="Show slide ' + (i + 1) + '"></button>'; }).join("");
        var show = function (n) {
            idx = (n + HERO_SLIDES.length) % HERO_SLIDES.length;
            [].forEach.call(wrap.children, function (e, i) { e.classList.toggle("on", i === idx); });
            [].forEach.call(dots.children, function (e, i) { e.classList.toggle("on", i === idx); });
        };
        var play = function () {
            clearInterval(timer);
            if (HERO_SLIDES.length > 1 && !matchMedia("(prefers-reduced-motion:reduce)").matches) timer = setInterval(function () { show(idx + 1); }, 6000);
        };
        document.getElementById("hero-prev").onclick = function () { show(idx - 1); play(); };
        document.getElementById("hero-next").onclick = function () { show(idx + 1); play(); };
        dots.onclick = function (e) { var i = e.target.getAttribute("data-i"); if (i !== null) { show(+i); play(); } };
        var hero = document.getElementById("home");
        hero.onmouseenter = function () { clearInterval(timer); }; hero.onmouseleave = play;
        show(0); play();
    }

    /* Product cards, filled from data.js */
    var grid = document.getElementById("product-cards"), tabs = document.getElementById("product-tabs");
    if (!grid || typeof SITE_DATA === "undefined") return;
    var ALL = typeof PRODUCT_CATEGORIES !== "undefined" ? PRODUCT_CATEGORIES : [];
    var canon = typeof canonCategory === "function" ? canonCategory : function (p) { return p.category; };
    var CATS = [["all", "All Products", "i-cart"]].concat(ALL.map(function (c) { return [c.id, c.label, c.icon]; }));
    var UNIT = {}; ALL.forEach(function (c) { UNIT[c.id] = c.unit; });
    var active = "all";
    try {
        var wantedCat = new URLSearchParams(location.search).get("cat");
        if (wantedCat && CATS.some(function (c) { return c[0] === wantedCat; })) active = wantedCat;
    } catch (e) { /* ignore */ }
    var phone = typeof WHATSAPP_NUMBER !== "undefined" ? WHATSAPP_NUMBER : "254729608222";
    var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
    var icon = function (id) { return '<svg class="i" aria-hidden="true"><use href="#' + id + '"/></svg>'; };
    // Tabs: All, every category that has products, and the one being viewed.
    function visibleCats() {
        var items = SITE_DATA.products || [];
        return CATS.filter(function (c) {
            return c[0] === "all" || c[0] === active || items.some(function (p) { return canon(p) === c[0]; });
        });
    }
    // Menu links like "Solar Panels" jump straight to that category.
    document.addEventListener("click", function (e) {
        var link = e.target.closest("a[data-cat]");
        if (!link) return;
        e.preventDefault();
        active = link.getAttribute("data-cat");
        draw();
        var target = document.getElementById("products");
        if (target) target.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
    });
    function specs(p) {
        var lines = String(p.specs || "").split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
        if (!lines.length) return "";
        return '<details class="pspecs"><summary>Full specifications</summary><ul>' + lines.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join("") + '</ul></details>';
    }
    function draw() {
        tabs.innerHTML = visibleCats().map(function (c) { return '<button type="button" class="ptab' + (c[0] === active ? " on" : "") + '" aria-pressed="' + (c[0] === active) + '" data-c="' + c[0] + '">' + icon(c[2]) + c[1] + '</button>'; }).join("");
        var list = (SITE_DATA.products || []).filter(function (p) { return active === "all" || canon(p) === active; });
        if (!list.length) {
            var label = (CATS.filter(function (c) { return c[0] === active; })[0] || CATS[0])[1];
            var ask = "Hello Harmonix Energy Solutions, I am looking for: " + label;
            grid.innerHTML = '<div class="pempty"><strong>' + esc(label) + '</strong> are available on request.<br>Tell us what you need and we will come back with options and prices.<br><a class="button" target="_blank" rel="noopener noreferrer" href="https://wa.me/' + phone + '?text=' + encodeURIComponent(ask) + '">' + icon("i-chat") + 'Ask on WhatsApp</a></div>';
            return;
        }
        grid.innerHTML = list.map(function (p) {
            var cat = CATS.filter(function (c) { return c[0] === canon(p); })[0] || CATS[0];
            var feats = [];
            String(p.details || "").split(/[,;]/).forEach(function (d) { if (d.trim()) feats.push(d.trim()); });
            if (!feats.length && p.rating) feats.push(p.rating + " " + (UNIT[canon(p)] || ""));
            var price = typeof p.price === "number" ? "KES " + p.price.toLocaleString("en-KE") : "Price on request";
            var msg = "Hello Harmonix Energy Solutions, I would like to enquire about: " + p.name;
            return '<article class="pcard"><div class="pimg">' + (p.image ? '<img src="' + esc(p.image) + '" alt="' + esc(p.name) + '" data-icon="' + esc(cat[2]) + '" width="220" height="190" decoding="async" loading="lazy">' : icon(cat[2])) + '</div><h3>' + esc(p.name) + '</h3><ul>' +
                feats.slice(0, 3).map(function (f) { return '<li>' + icon("i-check") + esc(f) + '</li>'; }).join("") + '</ul>' + specs(p) + '<div class="pprice">' + price +
                '</div><a class="penq" target="_blank" rel="noopener noreferrer" href="https://wa.me/' + phone + '?text=' + encodeURIComponent(msg) + '">' + icon("i-chat") + 'Enquire Now</a></article>';
        }).join("");
    }
    // If a product photo is missing, show the category icon instead of a broken image.
    grid.addEventListener("error", function (e) {
        var img = e.target;
        if (!img || img.tagName !== "IMG" || !img.hasAttribute("data-icon")) return;
        var holder = document.createElement("span");
        holder.innerHTML = icon(img.getAttribute("data-icon"));
        img.replaceWith(holder.firstChild);
    }, true);
    // Product details for Google (added to the page as structured data).
    function productSchema() {
        var items = (SITE_DATA.products || []).map(function (p) {
            var o = { "@type": "Product", "name": p.name };
            var d = String(p.details || "").trim();
            if (d) o.description = d;
            if (p.image) o.image = new URL(p.image, document.baseURI).href;
            if (p.brand) o.brand = { "@type": "Brand", "name": p.brand };
            if (typeof p.price === "number") {
                o.offers = { "@type": "Offer", "priceCurrency": "KES", "price": String(p.price),
                    "url": location.origin + location.pathname + "?cat=" + canon(p) + "#products" };
            }
            return o;
        });
        if (!items.length) return;
        var tag = document.createElement("script");
        tag.type = "application/ld+json";
        tag.textContent = JSON.stringify({ "@context": "https://schema.org", "@type": "ItemList",
            "itemListElement": items.map(function (o, i) { return { "@type": "ListItem", "position": i + 1, "item": o }; }) });
        document.head.appendChild(tag);
    }
    productSchema();
    tabs.onclick = function (e) { var b = e.target.closest("[data-c]"); if (b) { active = b.getAttribute("data-c"); draw(); } };
    draw();
})();
