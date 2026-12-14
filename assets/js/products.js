/* Product catalogue: edit the PRODUCTS list below. Leave price as null to show "Request price". */
(function () {
  "use strict";
  var H = window.HX, $ = function (id) { return document.getElementById(id); };
  var CATS = [["all", "All products"], ["inverters", "Solar inverters"], ["heaters", "Solar water heaters"], ["lights", "Solar outdoor lights"], ["panels", "Solar panels"], ["pump-inverters", "Solar pumping inverters"], ["lithium", "Lithium batteries"], ["batteries", "Solar batteries"], ["controllers", "Charge controllers"], ["backup", "Power backup systems"], ["pumps", "Solar water pumps"], ["mounting", "Mounting accessories"], ["dc", "DC accessories"], ["accessories", "Electrical accessories"], ["combos", "Solar system combos"]];
  var PRODUCTS = [
    { id: "pv-mono", cat: "panels", name: "Monocrystalline PV Modules", desc: "High-efficiency modules in a range of wattages for homes, businesses and industry.", tags: ["Residential", "Commercial"], price: null, img: "" },
    { id: "pv-bifacial", cat: "panels", name: "Bifacial and N-type Modules", desc: "Higher-output modules for larger rooftops and ground-mounted arrays.", tags: ["Commercial", "Industrial"], price: null, img: "" },
    { id: "inv-hybrid", cat: "inverters", name: "Hybrid Inverters", desc: "Single-phase and three-phase inverters that combine solar, battery and grid supply.", tags: ["Backup power", "Monitoring"], price: null, img: "" },
    { id: "inv-grid", cat: "inverters", name: "Grid-tied String Inverters", desc: "For solar-only systems that feed your building and cut your electricity bill.", tags: ["Residential", "Commercial"], price: null, img: "" },
    { id: "inv-off", cat: "inverters", name: "Off-grid Inverter Chargers", desc: "Reliable power for sites without a grid connection or with unstable supply.", tags: ["Off-grid", "Remote sites"], price: null, img: "" },
    { id: "bat-lfp", cat: "lithium", name: "Lithium (LiFePO4) Batteries", desc: "Long-life storage for homes and businesses, with built-in battery management.", tags: ["Long life", "Low maintenance"], price: null, img: "" },
    { id: "bat-lead", cat: "batteries", name: "Deep-cycle Lead-acid and Gel Batteries", desc: "Budget-friendly storage for lighter daily use and smaller systems.", tags: ["Budget option"], price: null, img: "" },
    { id: "ctl-mppt", cat: "controllers", name: "MPPT Charge Controllers", desc: "Charge controllers that get more energy from your panels in off-grid and battery systems.", tags: ["Off-grid", "Battery systems"], price: null, img: "" },
    { id: "mnt-roof", cat: "mounting", name: "Roof Mounting Kits", desc: "Rails, brackets and fixings for tile, iron-sheet and flat roofs.", tags: ["Tile", "IBR", "Flat roof"], price: null, img: "" },
    { id: "mnt-ground", cat: "mounting", name: "Ground-mount Structures", desc: "Galvanised structures for larger arrays on open ground or carports.", tags: ["Commercial", "Industrial"], price: null, img: "" },
    { id: "acc-protect", cat: "accessories", name: "Breakers, Isolators and Surge Protection", desc: "DC and AC protection devices that keep your system and your people safe.", tags: ["Safety"], price: null, img: "" },
    { id: "acc-cable", cat: "accessories", name: "Solar Cables and MC4 Connectors", desc: "UV-resistant solar cable, connectors and cable management in common sizes.", tags: ["UV resistant"], price: null, img: "" },
    { id: "acc-db", cat: "accessories", name: "Distribution Boards and Earthing", desc: "Combiner boxes, distribution boards and earthing materials for a compliant install.", tags: ["Compliance"], price: null, img: "" },
    { id: "wh-evac", cat: "heaters", name: "Solar Water Heaters (Evacuated Tube)", desc: "Roof-mounted solar water heating for homes, hotels, schools and clinics, in a range of tank sizes.", tags: ["Residential", "Hotels", "Institutions"], price: null, img: "" },
    { id: "wh-heatpump", cat: "heaters", name: "Heat Pump Water Heaters", desc: "Efficient hot water from electricity, with or without solar, for larger demand and cloudy periods.", tags: ["Energy saving", "Commercial"], price: null, img: "" },
    { id: "lt-street", cat: "lights", name: "Solar Street Lights", desc: "All-in-one and split-type solar lights for roads, estates, schools and compounds.", tags: ["Public lighting", "No grid needed"], price: null, img: "" },
    { id: "lt-flood", cat: "lights", name: "Solar Flood and Garden Lights", desc: "Outdoor lighting for gates, walkways, parking areas and security.", tags: ["Security", "Residential"], price: null, img: "" },
    { id: "pi-pump", cat: "pump-inverters", name: "Solar Pumping Inverters", desc: "Drives for AC pumps that run directly from solar, for boreholes and irrigation.", tags: ["Borehole", "Irrigation"], price: null, img: "" },
    { id: "bk-ups", cat: "backup", name: "Home and Office Backup Systems", desc: "Inverter and battery systems that keep lights, internet, TV and fridges on during outages.", tags: ["Outages", "Residential"], price: null, img: "" },
    { id: "bk-commercial", cat: "backup", name: "Commercial Backup Power Systems", desc: "Larger backup systems for shops, clinics and offices, sized to the loads you must keep running.", tags: ["Commercial", "Critical loads"], price: null, img: "" },
    { id: "pm-sub", cat: "pumps", name: "Solar Submersible Pumps", desc: "Borehole pumps for homes, farms and community water supply, sized to your head and flow.", tags: ["Borehole", "Farm"], price: null, img: "" },
    { id: "pm-surface", cat: "pumps", name: "Solar Surface Pumps", desc: "Pumps for tanks, irrigation and water transfer where the water source is near the surface.", tags: ["Irrigation", "Water transfer"], price: null, img: "" },
    { id: "dc-isolator", cat: "dc", name: "DC Isolators and Combiner Boxes", desc: "Safe disconnection and string combining for solar arrays.", tags: ["Safety"], price: null, img: "" },
    { id: "dc-fuse", cat: "dc", name: "DC Fuses and Breakers", desc: "Protection for panels, batteries and inverters on the DC side.", tags: ["Protection"], price: null, img: "" },
    { id: "cb-home", cat: "combos", name: "Home Solar Combo", desc: "Panels, hybrid inverter, battery and installation materials packaged and sized to your household load.", tags: ["Residential", "Complete system"], price: null, img: "" },
    { id: "cb-business", cat: "combos", name: "Business Solar Combo", desc: "A complete solar and storage package for shops, offices and small commercial sites.", tags: ["Commercial", "Complete system"], price: null, img: "" }
  ];
  var ART = {
    panels: '<path d="M18 62 30 24h74l-8 38z" fill="#1D4F91" fill-opacity=".15"/><path d="M18 62 30 24h74l-8 38zM24 43h72M46 24l-8 38M72 24l-4 38" /><circle cx="104" cy="16" r="6" fill="#F6B01E" stroke="none"/>',
    inverters: '<rect x="30" y="14" width="60" height="62" rx="8" fill="#1D4F91" fill-opacity=".12"/><rect x="40" y="24" width="40" height="16" rx="3"/><path d="M62 48 54 62h8l-2 10 10-16h-8z" fill="#F6B01E" stroke="none"/>',
    batteries: '<rect x="22" y="30" width="70" height="38" rx="6" fill="#1D4F91" fill-opacity=".12"/><path d="M92 42h6v14h-6"/><path d="M32 40v18M44 40v18M56 40v18" stroke="#F6B01E" stroke-width="5"/>',
    controllers: '<rect x="28" y="18" width="64" height="54" rx="7" fill="#1D4F91" fill-opacity=".12"/><rect x="38" y="28" width="30" height="14" rx="2"/><circle cx="78" cy="35" r="5"/><path d="M38 56h44M38 64h26" stroke="#F6B01E" stroke-width="4"/>',
    mounting: '<path d="M14 70h92M24 70 40 38M58 70 74 38M92 70 100 52"/><path d="M30 34h56l-8 12H22z" fill="#1D4F91" fill-opacity=".15"/><path d="M40 38 52 34" stroke="#F6B01E" stroke-width="4"/>',
    heaters: '<rect x="30" y="16" width="44" height="58" rx="10" fill="#1D4F91" fill-opacity=".12"/><path d="M40 30h24M40 40h24M40 50h24" stroke="#F6B01E" stroke-width="4"/><path d="M82 22v44M90 22v44M98 22v44"/>',
    lights: '<path d="M36 74V24h32"/><rect x="62" y="20" width="30" height="12" rx="4" fill="#1D4F91" fill-opacity=".15"/><path d="M68 40l-6 14M77 40v16M86 40l6 14" stroke="#F6B01E" stroke-width="4"/>',
    "pump-inverters": '<rect x="30" y="14" width="60" height="62" rx="8" fill="#1D4F91" fill-opacity=".12"/><path d="M60 26c6 8 10 12 10 18a10 10 0 01-20 0c0-6 4-10 10-18z" fill="#F6B01E" stroke="none"/><path d="M42 62h36"/>',
    lithium: '<rect x="22" y="30" width="70" height="38" rx="6" fill="#1D4F91" fill-opacity=".12"/><path d="M92 42h6v14h-6"/><path d="M56 38 46 52h10l-3 12 14-18H57z" fill="#F6B01E" stroke="none"/>',
    backup: '<rect x="26" y="18" width="68" height="54" rx="8" fill="#1D4F91" fill-opacity=".12"/><path d="M62 28 50 46h10l-3 16 16-22H62z" fill="#F6B01E" stroke="none"/><path d="M36 76h48"/>',
    pumps: '<rect x="42" y="14" width="26" height="44" rx="10" fill="#1D4F91" fill-opacity=".15"/><path d="M55 62c4 6 7 9 7 13a7 7 0 01-14 0c0-4 3-7 7-13z" fill="#F6B01E" stroke="none"/><path d="M80 24v34M86 28v30"/>',
    dc: '<rect x="24" y="22" width="30" height="46" rx="5" fill="#1D4F91" fill-opacity=".12"/><path d="M34 34v22M44 34v22" stroke="#F6B01E" stroke-width="5"/><path d="M54 45h28a8 8 0 010 16H70"/>',
    combos: '<path d="M18 46 30 18h56l8 28z" fill="#1D4F91" fill-opacity=".15"/><path d="M24 32h66M44 18l-6 28M68 18l-2 28"/><rect x="26" y="52" width="26" height="22" rx="4"/><rect x="60" y="52" width="32" height="22" rx="4" fill="#F6B01E" fill-opacity=".35"/>',
    accessories: '<rect x="24" y="20" width="22" height="50" rx="4" fill="#1D4F91" fill-opacity=".12"/><rect x="52" y="20" width="22" height="50" rx="4" fill="#1D4F91" fill-opacity=".12"/><rect x="80" y="20" width="22" height="50" rx="4" fill="#1D4F91" fill-opacity=".12"/><path d="M35 30v14M63 44v14M91 30v14" stroke="#F6B01E" stroke-width="5"/>'
  };
  var art = function (c) { return '<svg viewBox="0 0 120 90" width="100%" height="100%" fill="none" stroke="#1D4F91" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" role="img" aria-hidden="true" style="max-height:9rem;padding:.8rem">' + ART[c] + '</svg>'; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var cat = "all", basket = window.hxStore.get("basket", []);
  var grid = $("pr-grid"); if (!grid) return;
  var hashCat = location.hash.slice(1); if (CATS.some(function (c) { return c[0] === hashCat; })) cat = hashCat;

  function filters() {
    $("pr-filters").innerHTML = CATS.map(function (c) { var n = c[0] === "all" ? PRODUCTS.length : PRODUCTS.filter(function (p) { return p.cat === c[0]; }).length; return '<button type="button" class="filter-btn" data-c="' + c[0] + '" aria-pressed="' + (c[0] === cat) + '">' + c[1] + '<span>' + n + '</span></button>'; }).join("");
  }
  function list() {
    var q = ($("pr-search").value || "").toLowerCase().trim(), sort = $("pr-sort").value;
    var L = PRODUCTS.filter(function (p) { return (cat === "all" || p.cat === cat) && (!q || (p.name + " " + p.desc + " " + p.tags.join(" ")).toLowerCase().indexOf(q) > -1); });
    if (sort === "az") L.sort(function (a, b) { return a.name.localeCompare(b.name); });
    if (sort === "price") L.sort(function (a, b) { return (a.price == null) - (b.price == null) || a.price - b.price; });
    $("pr-count").textContent = L.length + (L.length === 1 ? " product" : " products");
    grid.innerHTML = L.length ? L.map(function (p) {
      var inB = basket.indexOf(p.id) > -1;
      return '<article class="card product reveal in"><div class="product-img">' + (p.img ? '<img src="' + esc(p.img) + '" alt="' + esc(p.name) + '" loading="lazy">' : art(p.cat)) + '</div><span class="tag">' + esc(CATS.filter(function (c) { return c[0] === p.cat; })[0][1]) + '</span><h3>' + esc(p.name) + '</h3><p>' + esc(p.desc) + '</p><div class="meta">' + p.tags.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join("") + '</div><div class="' + (p.price == null ? "price ask" : "price") + '">' + (p.price == null ? "Request current price" : window.fmtKES(p.price)) + '</div><div class="actions"><button type="button" class="btn btn-sm ' + (inB ? "btn-green" : "") + '" data-add="' + p.id + '">' + (inB ? "Added to enquiry" : "Add to enquiry") + '</button></div></article>';
    }).join("") : '<div class="empty" style="grid-column:1/-1">No products match your search. <a class="link" href="#" data-wa="Hello Harmonix Energy, I am looking for a specific product.">Ask us on WhatsApp</a> and we will source it for you.</div>';
    document.querySelectorAll("#pr-grid [data-wa]").forEach(function (el) { el.href = window.waLink(el.dataset.wa); });
  }
  function bar() {
    $("basket-btn").classList.toggle("hidden", !basket.length); $("basket-n").textContent = basket.length;
    $("drawer-list").innerHTML = basket.length ? basket.map(function (id) { var p = PRODUCTS.filter(function (x) { return x.id === id; })[0]; return p ? '<li><span>' + esc(p.name) + '</span><button type="button" class="link" data-rm="' + id + '" aria-label="Remove ' + esc(p.name) + '">Remove</button></li>' : ""; }).join("") : '<li>Your enquiry list is empty.</li>';
  }
  var save = function () { window.hxStore.set("basket", basket); };
  $("pr-filters").addEventListener("click", function (e) { var b = e.target.closest("[data-c]"); if (!b) return; cat = b.dataset.c; history.replaceState(null, "", cat === "all" ? location.pathname : "#" + cat); filters(); list(); });
  $("pr-search").addEventListener("input", list); $("pr-sort").addEventListener("change", list);
  grid.addEventListener("click", function (e) { var b = e.target.closest("[data-add]"); if (!b) return; var i = basket.indexOf(b.dataset.add); i > -1 ? basket.splice(i, 1) : basket.push(b.dataset.add); save(); list(); bar(); });
  var dr = $("drawer"), open = function (o) { dr.classList.toggle("open", o); if (o) $("drawer-close").focus(); };
  $("basket-btn").addEventListener("click", function () { open(true); }); $("drawer-close").addEventListener("click", function () { open(false); }); dr.querySelector(".drawer-bg").addEventListener("click", function () { open(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") open(false); });
  $("drawer-list").addEventListener("click", function (e) { var b = e.target.closest("[data-rm]"); if (!b) return; basket.splice(basket.indexOf(b.dataset.rm), 1); save(); list(); bar(); });
  function names() { return basket.map(function (id) { var p = PRODUCTS.filter(function (x) { return x.id === id; })[0]; return "- " + (p ? p.name : id); }).join("\n"); }
  $("drawer-wa").addEventListener("click", function () { if (basket.length) window.openWA("Hello Harmonix Energy, I would like a quotation for:\n" + names() + "\n\nMy name:\nLocation:\nProject type:"); });
  $("drawer-mail").addEventListener("click", function () { if (basket.length) location.href = "mailto:" + H.email + "?subject=" + encodeURIComponent("Product enquiry") + "&body=" + encodeURIComponent("Hello Harmonix Energy,\n\nI would like a quotation for:\n" + names() + "\n\nName:\nPhone:\nLocation:"); });
  $("drawer-clear").addEventListener("click", function () { basket = []; save(); list(); bar(); });
  filters(); list(); bar();
})();
