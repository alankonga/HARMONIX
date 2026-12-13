/* Cable size and voltage drop calculator (preliminary).
   Voltage drop: dV = k * I * L * (R*cos(phi) + X*sin(phi))
   k = 2 for DC and single-phase, sqrt(3) for three-phase.
   R = resistivity / area at 70 C. X = typical cable reactance (AC only). */
(function () {
    "use strict";

    var form = document.getElementById("cable-form");
    if (!form) { return; }

    var SIZES = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240, 300];   // mm2
    var RHO = { cu: 0.0209, al: 0.0340 };   // ohm mm2 / m at 70 C
    var REACTANCE = 0.00008;                // ohm / m, typical for small multicore cables

    var $ = function (id) { return document.getElementById(id); };
    var out = $("c-result"), err = $("c-error");

    function fmt(n, d) { return Number(n).toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: d }); }

    // Exposed for testing: all the physics in one place.
    function compute(p) {
        var k = p.type === "ac3" ? Math.sqrt(3) : 2;
        var pf = p.type === "dc" ? 1 : p.pf;
        var current = p.mode === "current" ? p.load :
            (p.type === "dc" ? p.load / p.volt :
             p.type === "ac1" ? p.load / (p.volt * pf) :
                                p.load / (Math.sqrt(3) * p.volt * pf));
        var sin = Math.sqrt(Math.max(0, 1 - pf * pf));
        var x = p.type === "dc" ? 0 : REACTANCE;
        var limitV = p.volt * p.dropPct / 100;

        var rows = SIZES.map(function (a) {
            var r = RHO[p.mat] / a;
            var dv = k * current * p.length * (r * pf + x * sin);
            var loss = (p.type === "ac3" ? 3 : 2) * current * current * r * p.length;
            return { area: a, dv: dv, pct: dv / p.volt * 100, loss: loss };
        });
        var pick = null;
        for (var i = 0; i < rows.length; i++) { if (rows[i].dv <= limitV) { pick = i; break; } }
        return { current: current, limitV: limitV, rows: rows, pick: pick };
    }
    window.cableCalc = compute;

    function read() {
        return {
            type: $("c-type").value, mode: $("c-mode").value, mat: $("c-mat").value,
            volt: parseFloat($("c-volt").value), load: parseFloat($("c-load").value),
            pf: parseFloat($("c-pf").value), length: parseFloat($("c-len").value), dropPct: parseFloat($("c-drop").value)
        };
    }

    function row(r, label, cls) {
        return '<tr class="' + cls + '"><td>' + r.area + ' mm&sup2;' + (label ? ' <span class="tag">' + label + '</span>' : '') +
            '</td><td>' + fmt(r.dv, 2) + ' V</td><td>' + fmt(r.pct, 2) + '%</td><td>' + fmt(r.loss, 0) + ' W</td></tr>';
    }

    function render() {
        var p = read();
        err.hidden = true;
        var bad = !(p.volt > 0) || !(p.load > 0) || !(p.length > 0) || !(p.dropPct > 0) || (p.type !== "dc" && !(p.pf > 0 && p.pf <= 1));
        if (bad) {
            out.innerHTML = '<p class="result-empty">Fill in the details to see the result.</p>';
            return;
        }
        var res = compute(p);
        if (res.pick === null) {
            out.innerHTML = '<div class="result-card warn"><h3>No single cable is large enough</h3>' +
                '<p>At ' + fmt(res.current, 1) + ' A over ' + fmt(p.length, 0) + ' m, even ' + SIZES[SIZES.length - 1] +
                ' mm&sup2; exceeds the limit. Consider parallel conductors, a higher voltage, a shorter route or a higher allowed drop, and ask an engineer to review.</p></div>';
            return;
        }
        var r = res.rows[res.pick];
        var html = '<div class="result-card">' +
            '<p class="result-label">Smallest standard size for voltage drop</p>' +
            '<p class="result-big">' + r.area + ' mm&sup2; <small>' + (p.mat === "cu" ? "copper" : "aluminium") + '</small></p>' +
            '<div class="result-stats"><div><span>Design current</span><strong>' + fmt(res.current, 1) + ' A</strong></div>' +
            '<div><span>Voltage drop</span><strong>' + fmt(r.dv, 2) + ' V (' + fmt(r.pct, 2) + '%)</strong></div>' +
            '<div><span>Cable loss</span><strong>' + fmt(r.loss, 0) + ' W</strong></div></div></div>';
        html += '<div class="table-wrap"><table class="result-table"><thead><tr><th>Size</th><th>Drop</th><th>Drop %</th><th>Loss</th></tr></thead><tbody>';
        if (res.pick > 0) { html += row(res.rows[res.pick - 1], "too small", "fail"); }
        html += row(r, "recommended", "ok");
        if (res.pick + 1 < res.rows.length) { html += row(res.rows[res.pick + 1], "", ""); }
        html += '</tbody></table></div>' +
            '<p class="field-note">Now check current-carrying capacity for your cable type and installation method. A larger size than shown may be needed.</p>';
        out.innerHTML = html;
    }

    function syncFields() {
        var type = $("c-type").value, mode = $("c-mode").value;
        $("c-pf-field").style.display = type === "dc" ? "none" : "";
        $("c-load-label").textContent = mode === "current" ? "Current (A)" : "Load power (W)";
        var defaults = { dc: 48, ac1: 230, ac3: 400 };
        if (this && this.id === "c-type") { $("c-volt").value = defaults[type]; }
    }

    [].forEach.call(form.querySelectorAll("input, select"), function (el) {
        el.addEventListener("input", function () { syncFields.call(el); render(); });
        el.addEventListener("change", function () { syncFields.call(el); render(); });
    });
    form.addEventListener("submit", function (e) { e.preventDefault(); });

    syncFields(); render();
})();
