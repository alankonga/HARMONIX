/* Engineering calculators: cable size and voltage drop, battery, solar pump, water heating, generator, solar street light.
   Every calculator lists its assumptions. Results are preliminary and must be confirmed in a proper design.
   To change a default, edit the "v:" value of a field. */
(function () {
  "use strict";
  var H = window.HX || {}, root = document.getElementById("calc-root");
  var f0 = function (n) { return Math.round(n).toLocaleString("en-KE"); };
  var f1 = function (n) { return (Math.round(n * 10) / 10).toLocaleString("en-KE", { minimumFractionDigits: 1, maximumFractionDigits: 1 }); };
  var f2 = function (n) { return (Math.round(n * 100) / 100).toLocaleString("en-KE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  var nextSize = function (list, v) { for (var i = 0; i < list.length; i++) if (list[i] >= v - 1e-9) return list[i]; return null; };
  var SUN = H.sunHours || 5, PANEL = H.panelWatts || 550;
  var CALCS = {};

  /* ---------- 1. Cable size and voltage drop ---------- */
  var SIZES = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240, 300];       // mm2
  var RHO = { cu: 0.0209, al: 0.0340 };            // ohm mm2 / m at 70 C
  var REACT = 0.00008;                             // ohm / m, typical AC cable reactance
  function cableRun(v) {
    var three = v.type === "ac3", k = three ? Math.sqrt(3) : 2, pf = v.type === "dc" ? 1 : v.pf;
    var I = v.mode === "current" ? v.load : v.type === "dc" ? v.load / v.volt : v.type === "ac1" ? v.load / (v.volt * pf) : v.load / (Math.sqrt(3) * v.volt * pf);
    var sin = Math.sqrt(Math.max(0, 1 - pf * pf)), x = v.type === "dc" ? 0 : REACT, limit = v.volt * v.drop / 100;
    var rows = SIZES.map(function (a) {
      var r = RHO[v.mat] / a, dv = k * I * v.len * (r * pf + x * sin);
      return { a: a, dv: dv, pct: dv / v.volt * 100, loss: (three ? 3 : 2) * I * I * r * v.len };
    });
    var pick = null, i;
    if (v.size === "auto") { for (i = 0; i < rows.length; i++) if (rows[i].dv <= limit) { pick = i; break; } }
    else { pick = rows.map(function (r) { return r.a; }).indexOf(parseFloat(v.size)); }
    return { I: I, limit: limit, rows: rows, pick: pick, auto: v.size === "auto" };
  }
  CALCS.cable = {
    title: "Cable size and voltage drop", kicker: "Calculator 1",
    intro: "Find the smallest standard cable that keeps voltage drop within your limit, or check the drop of a cable you already have. Works for DC, single-phase and three-phase circuits.",
    fields: [
      { k: "type", label: "Circuit type", t: "select", v: "ac1", o: [["dc", "DC (PV string, battery)"], ["ac1", "Single-phase AC"], ["ac3", "Three-phase AC"]], onchange: function (v, set) { set("volt", { dc: 48, ac1: 230, ac3: 400 }[v.type]); } },
      { k: "volt", label: "System voltage (V)", t: "number", v: 230, min: 1, step: "any" },
      { k: "mode", label: "I know the", t: "select", v: "power", o: [["power", "Load power (W)"], ["current", "Current (A)"]] },
      { k: "load", label: "Load value (W or A)", t: "number", v: 5000, min: 0.01, step: "any" },
      { k: "pf", label: "Power factor", t: "number", v: 0.9, min: 0.3, max: 1, step: 0.01, show: function (v) { return v.type !== "dc"; } },
      { k: "len", label: "Cable length, one way (m)", t: "number", v: 30, min: 0.1, step: "any" },
      { k: "mat", label: "Conductor", t: "select", v: "cu", o: [["cu", "Copper"], ["al", "Aluminium"]] },
      { k: "drop", label: "Maximum voltage drop (%)", t: "number", v: 3, min: 0.1, step: 0.1 },
      { k: "size", label: "Cable size", t: "select", v: "auto", o: [["auto", "Find the smallest size"]].concat(SIZES.map(function (s) { return [String(s), "Check " + s + " mm\u00B2"]; })) }
    ],
    assumptions: ["Conductor resistance at 70 \u00B0C, plus a typical reactance for AC cables. Balanced load.", "Checks voltage drop only. Current-carrying capacity depends on cable type, installation method, grouping and temperature, so check it against the cable maker's tables and the wiring standard that applies.", "Typical limits: 1 to 2% for PV strings, about 3% for final circuits."],
    run: function (v) {
      var r = cableRun(v), p = r.pick, row = p === null || p < 0 ? null : r.rows[p];
      if (!row) return { warn: "No standard size up to " + SIZES[SIZES.length - 1] + " mm\u00B2 meets the limit at " + f1(r.I) + " A over " + f0(v.len) + " m. Consider parallel conductors, a higher voltage, a shorter route or a higher allowed drop, and ask an engineer to review." };
      var ok = row.dv <= r.limit, table = [];
      if (r.auto && p > 0) table.push([r.rows[p - 1].a + " mm\u00B2 (too small)", f2(r.rows[p - 1].dv) + " V", f2(r.rows[p - 1].pct) + "%", f0(r.rows[p - 1].loss) + " W"]);
      table.push([row.a + " mm\u00B2" + (r.auto ? " (recommended)" : ""), f2(row.dv) + " V", f2(row.pct) + "%", f0(row.loss) + " W"]);
      if (p + 1 < r.rows.length) table.push([r.rows[p + 1].a + " mm\u00B2", f2(r.rows[p + 1].dv) + " V", f2(r.rows[p + 1].pct) + "%", f0(r.rows[p + 1].loss) + " W"]);
      return {
        kpis: [[r.auto ? "Smallest size" : "Chosen size", row.a + " mm\u00B2 " + (v.mat === "cu" ? "Cu" : "Al"), true], ["Design current", f1(r.I) + " A"], ["Voltage drop", f2(row.dv) + " V (" + f2(row.pct) + "%)"], ["Cable loss", f0(row.loss) + " W"]],
        status: r.auto ? null : (ok ? "This size is within your " + v.drop + "% limit." : "This size is over your " + v.drop + "% limit. Use a larger cable."),
        table: { head: ["Size", "Drop", "Drop %", "Loss"], rows: table },
        notes: ["Now check current-carrying capacity for your cable type and installation method. A larger size than shown may be needed."],
        summary: ["Cable size / voltage drop (Harmonix Energy)", { dc: "DC", ac1: "Single-phase", ac3: "Three-phase" }[v.type] + " circuit, " + v.volt + " V", "Current " + f1(r.I) + " A, length " + f0(v.len) + " m one way, " + (v.mat === "cu" ? "copper" : "aluminium"), (r.auto ? "Smallest size " : "Size ") + row.a + " mm2: drop " + f2(row.dv) + " V (" + f2(row.pct) + "%), loss " + f0(row.loss) + " W"]
      };
    }
  };

  /* ---------- 2. Battery sizing ---------- */
  CALCS.battery = {
    title: "Battery sizing", kicker: "Calculator 2",
    intro: "Work out the battery capacity you need from the energy it must supply, how long it must last and the battery type. Optionally see how many battery units that makes.",
    fields: [
      { k: "e", label: "Energy the battery must supply per day (kWh)", t: "number", v: 10, min: 0.1, step: "any" },
      { k: "days", label: "Days of autonomy", t: "number", v: 1, min: 0.25, step: 0.25 },
      { k: "type", label: "Battery type", t: "select", v: "lfp", o: [["lfp", "Lithium (LiFePO4), 90% usable"], ["lead", "Lead-acid / gel, 50% usable"]] },
      { k: "eff", label: "Inverter and battery efficiency (%)", t: "number", v: 90, min: 50, max: 100, step: 1 },
      { k: "res", label: "Extra for ageing and temperature (%)", t: "number", v: 10, min: 0, max: 50, step: 5 },
      { k: "volt", label: "System voltage", t: "select", v: "48", o: [["12", "12 V"], ["24", "24 V"], ["48", "48 V"]] },
      { k: "uv", label: "Battery unit voltage (V)", t: "number", v: 51.2, min: 2, step: "any" },
      { k: "uah", label: "Battery unit capacity (Ah)", t: "number", v: 100, min: 1, step: "any" },
      { k: "peak", label: "Largest power drawn (kW)", t: "number", v: 3, min: 0, step: "any" }
    ],
    assumptions: ["Usable depth of discharge: 90% for lithium (LiFePO4), 50% for lead-acid. Battery cycle life depends on depth, temperature and charging.", "Capacity = energy \u00D7 days \u00F7 (depth \u00D7 efficiency), plus the ageing allowance.", "Units are wired in series to reach the system voltage and in parallel to reach the capacity. Check the maker's limits for series and parallel strings."],
    run: function (v) {
      var dod = v.type === "lfp" ? 0.9 : 0.5, kwh = v.e * v.days / (dod * v.eff / 100) * (1 + v.res / 100), ah = kwh * 1000 / v.volt;
      var series = Math.max(1, Math.ceil(v.volt / v.uv - 1e-9)), unitKwh = v.uv * v.uah / 1000, parallel = Math.max(1, Math.ceil(kwh / (series * unitKwh) - 1e-9)), units = series * parallel, bank = units * unitKwh, stringV = series * v.uv;
      var cur = v.peak * 1000 / stringV, c = v.peak / bank, lim = v.type === "lfp" ? 0.5 : 0.2;
      return {
        kpis: [["Battery capacity", f1(kwh) + " kWh", true], ["At " + v.volt + " V", f0(ah) + " Ah"], ["Battery units", units + " (" + series + "S \u00D7 " + parallel + "P)"], ["Bank at " + f1(stringV) + " V", f1(bank) + " kWh"]],
        status: c > lim ? "Heavy discharge: " + f1(v.peak) + " kW is " + f2(c) + "C on this bank. Typical limit is about " + lim + "C for this battery type, so add capacity or check the maker's rating." : null,
        notes: ["Peak discharge current is about " + f0(cur) + " A at " + f1(stringV) + " V. Size cables and fuses for it."],
        summary: ["Battery sizing (Harmonix Energy)", "Energy " + f1(v.e) + " kWh/day for " + v.days + " day(s), " + (v.type === "lfp" ? "lithium" : "lead-acid"), "Capacity needed about " + f1(kwh) + " kWh (" + f0(ah) + " Ah at " + v.volt + " V)", "Using " + units + " units of " + v.uv + " V " + v.uah + " Ah (" + series + "S x " + parallel + "P)"]
      };
    }
  };

  /* ---------- 3. Solar water pump ---------- */
  var MOTORS = [0.37, 0.55, 0.75, 1.1, 1.5, 2.2, 3, 4, 5.5, 7.5, 11, 15, 18.5, 22, 30, 37];
  CALCS.pump = {
    title: "Solar pump sizing", kicker: "Calculator 3",
    intro: "Size a solar borehole or water-transfer pump from the water you need each day and the total head it must lift. Gives pump power, flow and the solar array.",
    fields: [
      { k: "vol", label: "Water needed per day (m\u00B3)", t: "number", v: 20, min: 0.1, step: "any" },
      { k: "stat", label: "Static water level (m below ground)", t: "number", v: 40, min: 0, step: "any" },
      { k: "draw", label: "Drawdown while pumping (m)", t: "number", v: 5, min: 0, step: "any" },
      { k: "extra", label: "Delivery height, pressure and pipe friction (m of head)", t: "number", v: 15, min: 0, step: "any" },
      { k: "hrs", label: "Pumping hours per day", t: "number", v: 6, min: 1, max: 12, step: 0.5 },
      { k: "eff", label: "Pump, motor and drive efficiency (%)", t: "number", v: 40, min: 15, max: 70, step: 1 },
      { k: "over", label: "Array size compared with pump power (\u00D7)", t: "number", v: 1.3, min: 1, max: 2, step: 0.05 },
      { k: "panel", label: "Panel size (W)", t: "number", v: PANEL, min: 100, max: 800, step: 5 }
    ],
    assumptions: ["Hydraulic power = flow (m\u00B3/h) \u00D7 head (m) \u00F7 367. Electrical power = hydraulic power \u00F7 overall efficiency.", "The pump runs at roughly constant flow for the pumping hours. Real flow rises and falls with the sun, so use the maker's curve for the final choice.", "Total head = static level + drawdown + delivery height, pressure and friction. Include pipe friction for long or narrow pipes.", "The array is made larger than the pump power to allow for heat, dust and cloud."],
    run: function (v) {
      var tdh = v.stat + v.draw + v.extra, q = v.vol / v.hrs, ph = q * tdh / 367, pe = ph / (v.eff / 100), motor = nextSize(MOTORS, pe), arr = pe * v.over, panels = Math.max(1, Math.ceil(arr * 1000 / v.panel));
      return {
        kpis: [["Total head", f0(tdh) + " m"], ["Design flow", f1(q) + " m\u00B3/h", true], ["Pump power input", f2(pe) + " kW"], ["Motor / drive size", (motor ? motor + " kW" : "over 37 kW")], ["Solar array", f2(arr) + " kWp"], ["Panels (" + v.panel + " W)", String(panels)]],
        status: tdh > 150 ? "A head above about 150 m needs a multistage submersible pump and a specialist design." : (q > 30 ? "A flow above about 30 m\u00B3/h needs a larger pump and a proper pump test." : null),
        notes: ["Daily pump energy is about " + f1(pe * v.hrs) + " kWh. A storage tank holding about " + f0(v.vol) + " m\u00B3 gives a day of supply when the sun is poor."],
        summary: ["Solar pump sizing (Harmonix Energy)", "Water " + f1(v.vol) + " m3/day over " + v.hrs + " h, total head " + f0(tdh) + " m", "Flow " + f1(q) + " m3/h, pump input about " + f2(pe) + " kW (motor " + (motor || "?") + " kW)", "Solar array about " + f2(arr) + " kWp = " + panels + " x " + v.panel + " W panels"]
      };
    }
  };

  /* ---------- 4. Water heating ---------- */
  var TANKS = [100, 150, 200, 300, 500, 1000, 1500, 2000, 3000];
  CALCS.heater = {
    title: "Water heating (solar and heat pump)", kicker: "Calculator 4",
    intro: "Estimate daily hot water energy and size a tank, solar collector area, electric element and heat pump for a home, hotel or institution.",
    fields: [
      { k: "people", label: "Number of people", t: "number", v: 5, min: 1, step: 1 },
      { k: "lpp", label: "Hot water per person per day (litres)", t: "number", v: 40, min: 5, step: 1 },
      { k: "th", label: "Hot water temperature (\u00B0C)", t: "number", v: 55, min: 35, max: 90, step: 1 },
      { k: "tc", label: "Cold water temperature (\u00B0C)", t: "number", v: 18, min: 5, max: 35, step: 1 },
      { k: "g", label: "Solar energy on the collector (kWh/m\u00B2/day)", t: "number", v: SUN, min: 2, max: 8, step: 0.1 },
      { k: "ce", label: "Collector efficiency (%)", t: "number", v: 50, min: 20, max: 80, step: 1 },
      { k: "cop", label: "Heat pump COP", t: "number", v: 3, min: 1.5, max: 5, step: 0.1 },
      { k: "rh", label: "Reheat time (hours)", t: "number", v: 6, min: 1, max: 24, step: 0.5 }
    ],
    assumptions: ["Energy = litres \u00D7 temperature rise \u00D7 0.001163 kWh per litre per \u00B0C. Heat losses from the tank and pipes are not included.", "Tank size = daily use \u00D7 1.25, rounded up to a common size.", "Collector area = daily energy \u00F7 (sun on the collector \u00D7 collector efficiency), for a system that covers the whole load on a sunny day. Most systems keep an element or heat pump as back-up.", "Where practical, store hot water at 60 \u00B0C or more and use a mixing valve at taps. Follow the maker's advice and local rules."],
    run: function (v) {
      var L = v.people * v.lpp, dt = Math.max(0, v.th - v.tc), E = L * dt * 0.001163, tank = nextSize(TANKS, L * 1.25), area = E / (v.g * v.ce / 100), el = E / v.rh, hpTh = E / v.rh, hpEl = hpTh / v.cop;
      return {
        kpis: [["Hot water per day", f0(L) + " L"], ["Energy per day", f1(E) + " kWh", true], ["Tank size", tank ? tank + " L" : "over 3000 L"], ["Solar collector area", f1(area) + " m\u00B2"], ["Electric element", f1(el) + " kW"], ["Heat pump (electric input)", f2(hpEl) + " kW"]],
        status: dt < 15 ? "The temperature rise is small. Check the hot and cold water temperatures." : null,
        notes: ["A heat pump uses about " + f1(E / v.cop) + " kWh of electricity per day for this load, compared with " + f1(E) + " kWh for an electric element."],
        summary: ["Water heating sizing (Harmonix Energy)", f0(L) + " L/day heated from " + v.tc + " to " + v.th + " C = " + f1(E) + " kWh/day", "Tank about " + (tank || "?") + " L, solar collector about " + f1(area) + " m2", "Electric element " + f1(el) + " kW, or heat pump about " + f2(hpEl) + " kW electric input (COP " + v.cop + ")"]
      };
    }
  };

  /* ---------- 5. Generator ---------- */
  var GENS = [10, 15, 20, 30, 40, 50, 60, 80, 100, 125, 150, 200, 250, 300, 400, 500, 625, 800, 1000];
  var STARTM = { dol: 6, sd: 2.5, soft: 3, vfd: 1.5 };
  CALCS.generator = {
    title: "Generator sizing", kicker: "Calculator 5",
    intro: "Size a standby or prime generator from the running load and the largest motor you must start. Includes altitude derating.",
    fields: [
      { k: "kw", label: "Total running load (kW)", t: "number", v: 20, min: 0.1, step: "any" },
      { k: "pf", label: "Load power factor", t: "number", v: 0.8, min: 0.5, max: 1, step: 0.01 },
      { k: "mkw", label: "Largest motor (kW, 0 if none)", t: "number", v: 7.5, min: 0, step: "any" },
      { k: "start", label: "How the motor starts", t: "select", v: "dol", o: [["dol", "Direct on line"], ["sd", "Star-delta"], ["soft", "Soft starter"], ["vfd", "Variable speed drive"]] },
      { k: "cap", label: "Generator starting capability (\u00D7 rated kVA)", t: "number", v: 1.7, min: 1, max: 3, step: 0.1 },
      { k: "spare", label: "Spare capacity for growth (%)", t: "number", v: 20, min: 0, max: 100, step: 5 },
      { k: "alt", label: "Site altitude (m above sea level)", t: "number", v: 1700, min: 0, max: 4000, step: 50 }
    ],
    assumptions: ["Motor rated kVA \u2248 motor kW \u00F7 0.8. Starting kVA = rated kVA \u00D7 6 (direct on line), 3 (soft starter), 2.5 (star-delta) or 1.5 (variable speed drive).", "Starting capability is how many kVA the generator can start for each rated kVA at about 30% voltage dip. 1.5 to 2.0 is typical, so confirm with the supplier.", "Altitude derating: 1% per 100 m above 150 m. Heat and engine type also reduce output, so confirm with the maker.", "Choose the rating type (standby or prime) that matches how you will use it."],
    run: function (v) {
      var runKva = v.kw / v.pf * (1 + v.spare / 100), mk = v.mkw / 0.8, startKva = mk * STARTM[v.start], others = Math.max(0, v.kw - v.mkw) / v.pf, peak = others + startKva;
      var der = Math.max(0.6, 1 - 0.01 * Math.max(0, (v.alt - 150) / 100)), needRun = runKva / der, needStart = peak / v.cap / der, need = Math.max(needRun, needStart), rec = nextSize(GENS, need);
      return {
        kpis: [["Recommended generator", rec ? rec + " kVA" : "over 1000 kVA", true], ["Equivalent", rec ? f0(rec * 0.8) + " kW at 0.8 pf" : "-"], ["Needed for running", f1(needRun) + " kVA"], ["Needed for starting", f1(needStart) + " kVA"], ["Peak starting load", f1(peak) + " kVA"], ["Altitude derating", f0((1 - der) * 100) + "%"]],
        status: v.mkw > v.kw ? "The largest motor is bigger than the total running load. Check the numbers." : null,
        notes: [needStart > needRun ? "Starting the motor sets the size. A soft starter or variable speed drive could allow a smaller generator." : "The running load sets the size."],
        summary: ["Generator sizing (Harmonix Energy)", "Running load " + f1(v.kw) + " kW at " + v.pf + " pf, largest motor " + f1(v.mkw) + " kW (" + v.start + ")", "Needed: " + f1(needRun) + " kVA running, " + f1(needStart) + " kVA for starting, altitude " + v.alt + " m", "Recommended generator about " + (rec || "?") + " kVA"]
      };
    }
  };

  /* ---------- 6. Solar street light ---------- */
  var PVS = [20, 30, 40, 50, 60, 80, 100, 120, 150, 200, 250, 300, 400, 550];
  CALCS.street = {
    title: "Solar street light sizing", kicker: "Calculator 6",
    intro: "Size the solar panel and battery for an off-grid street light, and get a first idea of pole height and spacing.",
    fields: [
      { k: "w", label: "LED lamp power (W)", t: "number", v: 60, min: 1, step: "any" },
      { k: "hrs", label: "Lighting hours per night", t: "number", v: 12, min: 1, max: 14, step: 0.5 },
      { k: "dim", label: "Average output over the night (%)", t: "number", v: 100, min: 20, max: 100, step: 5 },
      { k: "sun", label: "Peak sun hours per day", t: "number", v: SUN, min: 1, max: 8, step: 0.1 },
      { k: "days", label: "Nights of autonomy", t: "number", v: 2, min: 1, max: 5, step: 1 },
      { k: "type", label: "Battery type", t: "select", v: "lfp", o: [["lfp", "Lithium (LiFePO4), 80% usable"], ["lead", "Lead-acid / gel, 50% usable"]] },
      { k: "volt", label: "System voltage", t: "select", v: "12", o: [["12", "12 V"], ["24", "24 V"]] },
      { k: "h", label: "Pole height (m)", t: "number", v: 6, min: 3, max: 15, step: 0.5 }
    ],
    assumptions: ["Energy per night = lamp power \u00D7 hours \u00D7 average output, divided by an 85% controller and battery efficiency.", "Panel size = energy \u00F7 (peak sun hours \u00D7 0.75), rounded up to a common panel size.", "Battery usable depth: 80% for lithium, 50% for lead-acid.", "Pole spacing is a rule of thumb of 3 to 4 times the pole height for common road lighting. Light levels need a proper lighting design."],
    run: function (v) {
      var E = v.w * v.hrs * v.dim / 100 / 0.85, pv = E / (v.sun * 0.75), pvStd = nextSize(PVS, pv), dod = v.type === "lfp" ? 0.8 : 0.5, wh = E * v.days / dod, ah = wh / v.volt;
      return {
        kpis: [["Energy per night", f0(E) + " Wh"], ["Solar panel", (pvStd ? pvStd + " W" : f0(pv) + " W (use several panels)"), true], ["Battery", f0(wh) + " Wh"], ["At " + v.volt + " V", f0(ah) + " Ah"], ["Pole spacing", f0(v.h * 3) + " to " + f0(v.h * 4) + " m"]],
        status: (v.volt === "12" && v.w > 60) ? "For lamps above about 60 W, a 24 V system keeps currents lower." : null,
        notes: ["Panel needed before rounding: about " + f0(pv) + " W. Mount the panel with a clear view of the sun and away from shade."],
        summary: ["Solar street light sizing (Harmonix Energy)", v.w + " W LED, " + v.hrs + " h/night at " + v.dim + "% average output", "Panel about " + (pvStd || f0(pv)) + " W, battery about " + f0(wh) + " Wh (" + f0(ah) + " Ah at " + v.volt + " V, " + v.days + " nights)", "Pole " + v.h + " m, spacing about " + f0(v.h * 3) + " to " + f0(v.h * 4) + " m"]
      };
    }
  };
  window.hxCalcs = CALCS;
  if (!root) return;

  /* ---------- page builder ---------- */
  var ORDER = ["cable", "battery", "pump", "heater", "generator", "street"];
  function field(c, f, vals) {
    var id = c.id + "-" + f.k, h = '<label class="f" data-f="' + f.k + '">' + f.label;
    if (f.t === "select") h += '<select class="field" id="' + id + '">' + f.o.map(function (o) { return '<option value="' + o[0] + '"' + (String(vals[f.k]) === String(o[0]) ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select>";
    else h += '<input class="field" id="' + id + '" type="number" inputmode="decimal" value="' + vals[f.k] + '"' + (f.min != null ? ' min="' + f.min + '"' : "") + (f.max != null ? ' max="' + f.max + '"' : "") + ' step="' + (f.step || "any") + '">';
    return h + "</label>";
  }
  ORDER.forEach(function (key) {
    var c = CALCS[key]; c.id = key;
    var saved = window.hxStore ? window.hxStore.get("calc_" + key, {}) : {}, vals = {};
    c.fields.forEach(function (f) { vals[f.k] = saved[f.k] != null ? saved[f.k] : f.v; });
    var sec = document.createElement("div"); sec.className = "tool"; sec.id = "tool-" + key;
    sec.innerHTML = '<div class="tool-head" id="' + key + '"><span class="kicker">' + c.kicker + "</span><h2 style=\"font-size:calc(1.6rem*var(--tz,1))\">" + c.title + "</h2><p>" + c.intro + "</p></div>" +
      '<div class="tool-body"><div class="tool-in"><div class="form-grid">' + c.fields.map(function (f) { return field(c, f, vals); }).join("") + "</div>" +
      '<details style="margin-top:1rem"><summary style="cursor:pointer;font-weight:700">Assumptions and limits</summary><ul class="hint" style="margin:.5rem 0 0 1.1rem">' + c.assumptions.map(function (a) { return "<li>" + a + "</li>"; }).join("") + "</ul></details></div>" +
      '<div class="tool-out"><div id="' + key + '-out"></div><div class="btn-row" style="margin-top:1rem"><button class="btn btn-green btn-sm" type="button" data-act="wa">Send to Harmonix</button><button class="btn btn-ghost btn-sm" type="button" data-act="copy">Copy summary</button></div></div></div>';
    root.appendChild(sec);
    var out = document.getElementById(key + "-out"), last = null;
    function read() {
      var v = {}, bad = false;
      c.fields.forEach(function (f) {
        var el = document.getElementById(key + "-" + f.k); if (!el) return;
        if (f.t === "select") v[f.k] = el.value;
        else { v[f.k] = parseFloat(el.value); if (!(v[f.k] >= (f.min != null ? f.min : -Infinity)) && el.closest("label").style.display !== "none") bad = true; }
      });
      return { v: v, bad: bad };
    }
    function set(k, val) { var el = document.getElementById(key + "-" + k); if (el) el.value = val; }
    function draw() {
      var r = read(), v = r.v;
      c.fields.forEach(function (f) { var lab = sec.querySelector('[data-f="' + f.k + '"]'); if (lab && f.show) lab.style.display = f.show(v) ? "" : "none"; });
      if (window.hxStore) window.hxStore.set("calc_" + key, v);
      if (r.bad) { last = null; out.innerHTML = '<div class="out-empty"><strong>Check the numbers</strong><br>Fill in every box with a valid number to see the result.</div>'; return; }
      var o = c.run(v);
      if (o.warn) { last = null; out.innerHTML = '<div class="out-empty"><strong>Result</strong><br>' + o.warn + "</div>"; return; }
      last = o.summary.join("\n");
      var h = '<div class="kpis">' + o.kpis.map(function (k) { return '<div class="kpi' + (k[2] ? " hl" : "") + '"><small>' + k[0] + "</small><strong>" + k[1] + "</strong></div>"; }).join("") + "</div>";
      if (o.status) h += '<p class="hint" style="margin:.8rem 0 0;font-weight:700">' + o.status + "</p>";
      if (o.table) h += '<div class="table-wrap" style="margin-top:.9rem"><table class="t"><thead><tr>' + o.table.head.map(function (x) { return "<th>" + x + "</th>"; }).join("") + "</tr></thead><tbody>" + o.table.rows.map(function (r) { return "<tr>" + r.map(function (x) { return "<td>" + x + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>";
      (o.notes || []).forEach(function (n) { h += '<p class="hint" style="margin:.7rem 0 0">' + n + "</p>"; });
      out.innerHTML = h + '<p class="hint" style="margin:.7rem 0 0">Preliminary estimate. We confirm every design on site.</p>';
    }
    sec.addEventListener("input", function (e) { var f = c.fields.filter(function (x) { return key + "-" + x.k === e.target.id; })[0]; if (f && f.onchange) f.onchange(read().v, set); draw(); });
    sec.addEventListener("change", function (e) { var f = c.fields.filter(function (x) { return key + "-" + x.k === e.target.id; })[0]; if (f && f.onchange) { f.onchange(read().v, set); draw(); } });
    sec.addEventListener("click", function (e) {
      var b = e.target.closest("[data-act]"); if (!b || !last) return;
      if (b.dataset.act === "wa") window.openWA(last + "\n\nMy name:\nLocation:");
      else { var done = function () { b.textContent = "Copied"; setTimeout(function () { b.textContent = "Copy summary"; }, 1500); }; if (navigator.clipboard) navigator.clipboard.writeText(last).then(done, function () {}); }
    });
    draw();
  });
})();
