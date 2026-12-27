/* Load sizing model: the same method as the Harmonix "Solar load assessment" Excel template.
   The website calculator and the Excel export both use this file, so their numbers always agree.
   Motor start-up surge is optional (s.useSurge): when it is off, every appliance is treated as having no surge. */
(function () {
  "use strict";
  var DEFAULTS = { useSurge: false, sun: 5, panel: 640, area: 2.8, pr: 0.8, module: 10.24, volt: 48, dod: 0.8, eff: 0.9, days: 1, growth: 0.2, simul: 0.7, invM: 0.25, mpptM: 0.25 };
  var SIZES = [3, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50];       // standard inverter sizes (kW), as on the template's Settings sheet
  // [appliance, rated watts, day hours, night hours, surge factor]: typical values from the template
  var CATALOG = [["Fridge", 150, 6, 6, 3], ["Freezer", 200, 6, 6, 3], ["TV", 100, 3, 5, 1], ["LED bulbs", 10, 2, 5, 1], ["Wi-Fi router", 12, 12, 12, 1], ["Microwave", 1000, 0.3, 0.2, 1], ["Electric kettle", 1500, 0.3, 0.2, 1], ["Iron box", 1000, 0.5, 0, 1], ["Washing machine", 2500, 1, 0, 2], ["Water pump", 750, 1, 0.5, 3], ["Blender", 500, 0.2, 0, 1], ["Toaster / sandwich maker", 800, 0.2, 0, 1], ["Laptop", 65, 6, 0, 1], ["Desktop computer", 200, 6, 0, 1], ["Printer", 300, 0.1, 0, 1], ["CCTV system", 60, 12, 12, 1], ["Electric fence energizer", 18, 12, 12, 1], ["Rice cooker", 700, 0.5, 0.3, 1], ["Electric pressure cooker", 1000, 0.5, 0.3, 1], ["Induction cooker", 2000, 0.75, 0.75, 1], ["Air fryer", 1500, 0.3, 0.2, 1], ["Coffee maker", 900, 0.2, 0, 1], ["Food processor", 600, 0.2, 0, 2], ["Juicer", 400, 0.1, 0, 2], ["Water dispenser", 500, 2, 1, 1], ["Dishwasher", 1500, 1, 0, 2], ["Clothes dryer", 2500, 0.5, 0, 2], ["Vacuum cleaner", 1200, 0.3, 0, 2], ["Hair dryer", 1500, 0.2, 0.1, 1], ["Standing fans", 60, 4, 4, 2], ["Air conditioner", 1200, 3, 3, 3], ["TV decoder", 25, 3, 5, 1], ["Sound system", 100, 2, 3, 1], ["Games console", 150, 1, 2, 1], ["Phone chargers", 10, 2, 3, 1], ["Tablet charger", 20, 2, 2, 1], ["Security floodlights", 30, 0, 11, 1], ["Electric gate motor", 400, 0.1, 0.1, 3], ["Sewing machine", 100, 1, 0, 2], ["Power drill / grinder", 1000, 0.3, 0, 3], ["Electric lawn mower", 1500, 0.2, 0, 2], ["Projector", 250, 0, 2, 1], ["Paper shredder", 200, 0.1, 0, 2]];
  var up = function (x) { return Math.ceil(Math.round(x * 1e9) / 1e9); };   // like Excel ROUNDUP(x, 0)

  function compute(items, s) {
    var rows = [], J = 0, K = 0, L = 0, M = 0, maxN = 0, est = 0, over = 0, missing = 0;
    items.forEach(function (a) {
      var sg = s.useSurge ? (a.surge || 1) : 1, j = (a.backed !== false ? 1 : 0) * a.w * a.qty, k = j * a.day, l = j * a.night, n = j * Math.max(sg - 1, 0);
      rows.push({ J: j, K: k, L: l, M: k + l, N: n });
      J += j; K += k; L += l; M += k + l; if (n > maxN) maxN = n;
      if (a.status === "Estimated" && j > 0) est++;
      if (a.day + a.night > 24) over++;
      if (!a.name || !(a.w > 0) || (a.day === "" && a.night === "")) missing++;
    });
    var R = { rows: rows, J: J, K: K, L: L, M: M, maxN: maxN, dayK: K / 1000, nightK: L / 1000, totK: M / 1000 };
    R.totGrowK = R.totK * (1 + s.growth);
    R.connK = J / 1000; R.runK = R.connK * s.simul; R.surgeK = R.runK + maxN / 1000;
    R.checks = { estimated: est, over24: over, missing: missing };
    R.hasLoad = J > 0;
    if (R.hasLoad) {
      R.panels = up(R.totGrowK / (s.sun * s.pr) / (s.panel / 1000));
      R.arrayK = R.panels * s.panel / 1000;
      R.carport = up(R.panels * s.area);
      R.battReq = R.nightK * (1 + s.growth) * s.days / (s.dod * s.eff);
      R.modules = up(R.battReq / s.module);
      R.battK = R.modules * s.module;
      R.battAh = R.battK * 1000 / s.volt;
      var need = R.runK * (1 + s.invM), idx = SIZES.filter(function (x) { return x < need; }).length;
      R.inverter = idx < SIZES.length ? SIZES[idx] : null;          // null = over range
      R.mppt = up(R.arrayK * 1000 / s.volt * (1 + s.mpptM));
    }
    return R;
  }
  window.HXL = { DEFAULTS: DEFAULTS, SIZES: SIZES, CATALOG: CATALOG, compute: compute, up: up };
})();
