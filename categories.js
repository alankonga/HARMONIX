/* ==========================================================
   Product categories: one list used by the website, the
   catalogue and the admin page. To add a category, add a line.
   id          short name stored in data.js
   label       name shown to customers
   icon        symbol from the icon sprite in index.html
   unit        unit of the "rating" number (blank if none)
   ratingLabel label of the rating field in admin.html
   optional    true when a rating is not needed
   ========================================================== */
var PRODUCT_CATEGORIES = [
    { id: "inverter",       label: "Solar Inverters",         icon: "i-bolt",    unit: "kW",  ratingLabel: "Power rating (kW)",  optional: false },
    { id: "heater",         label: "Solar Water Heaters",     icon: "i-drop",    unit: "L",   ratingLabel: "Tank size (litres)", optional: true },
    { id: "light",          label: "Solar Outdoor Lights",    icon: "i-bulb",    unit: "W",   ratingLabel: "Power (W)",          optional: true },
    { id: "panel",          label: "Solar Panels",            icon: "i-panel",   unit: "W",   ratingLabel: "Power rating (W)",   optional: false },
    { id: "pump-inverter",  label: "Solar Pumping Inverters", icon: "i-bolt",    unit: "kW",  ratingLabel: "Power rating (kW)",  optional: true },
    { id: "lithium",        label: "Lithium Batteries",       icon: "i-battery", unit: "kWh", ratingLabel: "Capacity (kWh)",     optional: false },
    { id: "battery",        label: "Solar Batteries",         icon: "i-battery", unit: "kWh", ratingLabel: "Capacity (kWh)",     optional: false },
    { id: "controller",     label: "Charge Controllers",      icon: "i-ctl",     unit: "A",   ratingLabel: "Current rating (A)", optional: false },
    { id: "backup",         label: "Power Backup Systems",    icon: "i-shield",  unit: "kVA", ratingLabel: "Rating (kVA)",       optional: true },
    { id: "pump",           label: "Solar Water Pumps",       icon: "i-drop",    unit: "kW",  ratingLabel: "Power (kW)",         optional: true },
    { id: "mounting",       label: "Mounting Accessories",    icon: "i-panel",   unit: "",    ratingLabel: "Size or rating (number)", optional: true },
    { id: "dc",             label: "DC Accessories",          icon: "i-cable",   unit: "",    ratingLabel: "Size or rating (number)", optional: true },
    { id: "combo",          label: "Solar System Combos",     icon: "i-sun",     unit: "kW",  ratingLabel: "System size (kW)",   optional: true }
];

/* Older data used "protection" and "accessory", and one "battery" category.
   This maps them to the current categories so nothing needs re-entering. */
function canonCategory(product) {
    var c = product && product.category;
    if (c === "protection" || c === "accessory") { return "dc"; }
    if (c === "battery" && /lithium|lifepo4/i.test(String(product.name || "") + " " + String(product.details || ""))) { return "lithium"; }
    return c;
}
