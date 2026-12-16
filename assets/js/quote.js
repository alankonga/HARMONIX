/* Service-specific quote form: shows the questions that matter for the chosen service,
   then sends the answers to Harmonix on WhatsApp (or email). Edit the lists below to change the questions. */
(function () {
  "use strict";
  var H = window.HX || {}, $ = function (id) { return document.getElementById(id); };
  var yn = [["", "Not sure"], ["Yes", "Yes"], ["No", "No"]];
  var phase = [["", "Not sure"], ["Single phase", "Single phase"], ["Three phase", "Three phase"]];
  var roof = [["", "Not sure"], ["Tile", "Tile roof"], ["Iron sheet (IBR)", "Iron sheet (IBR)"], ["Concrete or flat roof", "Concrete or flat roof"], ["Ground mount", "Ground mount"]];
  var urgency = [["", "No rush"], ["Within a month", "Within a month"], ["Within a week", "Within a week"], ["Urgent", "Urgent"]];
  var SERVICES = {
    solar: { label: "Solar PV for a home", fields: [
      ["Property type", "select", [["Home", "House"], ["Apartment", "Apartment"], ["Other", "Other"]]], ["Monthly electricity bill (KES)", "number", "e.g. 12000"], ["Or monthly units (kWh)", "number", "e.g. 400"],
      ["Supply", "select", phase], ["Roof type", "select", roof], ["System you have in mind", "select", [["", "Not sure"], ["Grid-tied", "Grid-tied (no battery)"], ["Hybrid", "Hybrid (with battery)"], ["Off-grid", "Off-grid"]]],
      ["Backup wanted during power cuts", "select", [["", "Not sure"], ["None", "None"], ["Essential circuits", "Essential circuits"], ["Whole house", "Whole house"]]], ["Main appliances to run", "text", "e.g. fridge, TV, pump, cooker"]] },
    commercial: { label: "Commercial or industrial solar", fields: [
      ["Type of business", "text", "e.g. school, hotel, factory"], ["Average monthly bill (KES)", "number", "e.g. 250000"], ["Or monthly units (kWh)", "number", "e.g. 8000"], ["Supply", "select", phase],
      ["Peak demand (kW), if known", "number", "e.g. 60"], ["Operating hours", "text", "e.g. 7am to 6pm, Monday to Saturday"], ["Roof area available (m\u00B2)", "number", "e.g. 400"], ["Roof type", "select", roof],
      ["Existing generator", "select", yn], ["Main goal", "select", [["", "Not sure"], ["Cut bills", "Cut electricity bills"], ["Backup power", "Backup power"], ["Both", "Both"]]]] },
    battery: { label: "Battery storage and backup", fields: [
      ["What is it for", "select", [["", "Not sure"], ["Backup during outages", "Backup during outages"], ["Use more solar energy", "Use more of my solar energy"], ["Both", "Both"]]], ["Already have solar", "select", yn], ["Current inverter (brand and size)", "text", "if you have one"],
      ["Loads that must stay on", "text", "e.g. lights, fridge, internet, TV"], ["Backup time needed (hours)", "number", "e.g. 6"], ["Supply", "select", phase], ["Battery preference", "select", [["", "Not sure"], ["Lithium", "Lithium (LiFePO4)"], ["Lead-acid / gel", "Lead-acid / gel"]]]] },
    borehole: { label: "Solar borehole pumping", fields: [
      ["New pump or replacing an existing one", "select", [["", "Not sure"], ["New system", "New system"], ["Replace or convert existing pump", "Replace or convert an existing pump"]]], ["Borehole depth (m)", "number", "e.g. 80"], ["Static water level (m), if known", "number", "e.g. 40"],
      ["Borehole diameter", "text", "e.g. 6 inch"], ["Water needed per day (m\u00B3 or litres)", "text", "e.g. 20 m3"], ["Delivery height to tank (m)", "number", "e.g. 15"], ["Distance to the tank (m)", "number", "e.g. 200"],
      ["Pumping hours per day", "number", "e.g. 6"], ["Existing pump rating (kW or hp)", "text", "if any"], ["Water use", "select", [["", "Not sure"], ["Home", "Home"], ["Farm or irrigation", "Farm or irrigation"], ["Institution or community", "Institution or community"]]]] },
    heating: { label: "Heat pump or solar water heater", fields: [
      ["System you have in mind", "select", [["", "Not sure"], ["Solar water heater", "Solar water heater"], ["Heat pump", "Heat pump"], ["Both", "Both"]]], ["Building type", "select", [["Home", "Home"], ["Hotel or guest house", "Hotel or guest house"], ["School or institution", "School or institution"], ["Other", "Other"]]],
      ["People or rooms served", "text", "e.g. 6 people, 20 rooms"], ["Hot water per day (litres), if known", "number", "e.g. 300"], ["Existing heater", "select", [["", "None"], ["Electric", "Electric"], ["Gas", "Gas"]]], ["Roof or ground space for collectors", "select", yn]] },
    electrical: { label: "Electrical works", fields: [
      ["Type of work", "select", [["New installation", "New installation"], ["Upgrade or extension", "Upgrade or extension"], ["Fault finding or repair", "Fault finding or repair"], ["Inspection or testing", "Inspection or testing"], ["Other", "Other"]]], ["Property type", "select", [["Home", "Home"], ["Shop or office", "Shop or office"], ["Institution", "Institution"], ["Industrial", "Industrial"]]],
      ["Supply", "select", phase], ["How urgent", "select", urgency]] },
    cctv: { label: "CCTV installation", fields: [
      ["Property type", "select", [["Home", "Home"], ["Shop or office", "Shop or office"], ["Institution", "Institution"], ["Industrial or warehouse", "Industrial or warehouse"]]], ["Number of cameras", "number", "e.g. 8"], ["Indoor or outdoor", "select", [["Both", "Both"], ["Outdoor", "Outdoor"], ["Indoor", "Indoor"]]],
      ["Days of recording to keep", "number", "e.g. 14"], ["View on your phone", "select", yn], ["Existing cables or equipment", "select", yn]] },
    fence: { label: "Electric fence", fields: [
      ["Property type", "select", [["Home", "Home"], ["Commercial", "Commercial"], ["Industrial", "Industrial"], ["Farm or institution", "Farm or institution"]]], ["Perimeter length (m)", "number", "e.g. 120"], ["Wall or fence type", "text", "e.g. stone wall, 2.4 m"],
      ["Number of gates", "number", "e.g. 2"], ["Power source", "select", [["", "Not sure"], ["Mains", "Mains"], ["Solar", "Solar"]]], ["Alarm or siren wanted", "select", yn], ["New fence or repair", "select", [["New fence", "New fence"], ["Repair or extension", "Repair or extension"]]]] },
    street: { label: "Solar street lighting", fields: [
      ["Where", "select", [["Road", "Road"], ["Estate", "Estate"], ["Compound or car park", "Compound or car park"], ["Public space", "Public space"]]], ["Number of lights", "number", "e.g. 20"], ["Spacing between poles (m), if known", "number", "e.g. 25"],
      ["Pole height wanted (m)", "number", "e.g. 6"], ["Existing poles", "select", yn], ["Hours on per night", "number", "e.g. 12"], ["Security or vandalism concern", "select", yn]] },
    maintenance: { label: "Maintenance and repairs", fields: [
      ["System type", "select", [["Solar PV", "Solar PV"], ["Inverter or battery", "Inverter or battery"], ["Electrical installation", "Electrical installation"], ["Other", "Other"]]], ["Installed by", "select", [["", "Not sure"], ["Harmonix", "Harmonix Energy"], ["Someone else", "Someone else"]]],
      ["System size (kW), if known", "number", "e.g. 5"], ["Age of the system (years)", "number", "e.g. 3"], ["Inverter and battery brands", "text", "if known"], ["What is the problem", "text", "e.g. alarm, low output, tripping"]] }
  };
  var sel = $("q-service"), box = $("q-fields"), form = $("q-form"), err = $("q-error");
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  Object.keys(SERVICES).forEach(function (k) { var o = document.createElement("option"); o.value = k; o.textContent = SERVICES[k].label; sel.appendChild(o); });
  var want = new URLSearchParams(location.search).get("service"); if (want && SERVICES[want]) sel.value = want;

  function render() {
    var s = SERVICES[sel.value];
    box.innerHTML = s.fields.map(function (f, i) {
      var id = "q-f" + i, h = '<label class="f">' + esc(f[0]);
      if (f[1] === "select") h += '<select class="field" id="' + id + '">' + f[2].map(function (o) { return '<option value="' + esc(o[0]) + '">' + esc(o[1]) + "</option>"; }).join("") + "</select>";
      else h += '<input class="field" id="' + id + '" type="' + (f[1] === "number" ? "number" : "text") + '"' + (f[1] === "number" ? ' min="0" step="any" inputmode="decimal"' : "") + ' placeholder="' + esc(f[2] || "") + '">';
      return h + "</label>";
    }).join("");
  }
  sel.addEventListener("change", function () { render(); history.replaceState(null, "", "?service=" + sel.value); });
  render();

  function message() {
    var s = SERVICES[sel.value], v = function (id) { return $(id).value.trim(); }, L = ["Hello Harmonix Energy, I would like a quotation.", "Service: " + s.label, "Name: " + v("q-name"), "Phone: " + v("q-phone")];
    if (v("q-email")) L.push("Email: " + v("q-email"));
    L.push("Location: " + v("q-town"));
    s.fields.forEach(function (f, i) { var x = v("q-f" + i); if (x) L.push(f[0] + ": " + x); });
    if (v("q-notes")) L.push("Notes: " + v("q-notes"));
    return L.join("\n");
  }
  function ok() {
    err.hidden = true;
    var bad = function (el, m) { err.textContent = m; err.hidden = false; el.focus(); return false; };
    if (!$("q-name").value.trim()) return bad($("q-name"), "Please enter your name.");
    if ($("q-phone").value.replace(/\D/g, "").length < 9) return bad($("q-phone"), "Please enter a phone number we can reach you on.");
    if (!$("q-town").value.trim()) return bad($("q-town"), "Please tell us where the site is.");
    return true;
  }
  form.addEventListener("submit", function (e) { e.preventDefault(); if (ok()) window.openWA(message()); });
  $("q-mail").addEventListener("click", function () { if (ok()) location.href = "mailto:" + H.email + "?subject=" + encodeURIComponent("Quotation request: " + SERVICES[sel.value].label) + "&body=" + encodeURIComponent(message()); });
  window.hxQuote = { SERVICES: SERVICES, message: message };
})();
