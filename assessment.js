/* Site assessment form: builds a structured message and opens WhatsApp or email. */
(function () {
    "use strict";

    var form = document.getElementById("assessment-form");
    if (!form) { return; }

    var phoneNumber = typeof WHATSAPP_NUMBER !== "undefined" ? WHATSAPP_NUMBER : "254729608222";
    var EMAIL = "harmonixenergysolutions@gmail.com";
    var errorBox = document.getElementById("a-error");

    function value(id) { return document.getElementById(id).value.trim(); }

    // A link like assessment.html?service=Maintenance ticks that service.
    try {
        var wanted = new URLSearchParams(window.location.search).get("service");
        if (wanted) {
            [].forEach.call(form.querySelectorAll('input[name="service"]'), function (box) {
                if (box.value.toLowerCase() === wanted.toLowerCase()) { box.checked = true; }
            });
        }
    } catch (error) { /* ignore */ }

    function showError(message, field) {
        errorBox.textContent = message;
        errorBox.hidden = false;
        if (field) { field.focus(); }
    }

    function buildMessage() {
        var services = [].filter.call(form.querySelectorAll('input[name="service"]'), function (b) { return b.checked; })
            .map(function (b) { return b.value; });
        var lines = [
            "Hello Harmonix Energy Solutions, I would like a site assessment.",
            "",
            "Name: " + value("a-name"),
            "Phone: " + value("a-phone"),
            "Location: " + value("a-location"),
            "Property: " + value("a-type"),
            "Interested in: " + (services.length ? services.join(", ") : "Not specified"),
            "Roof / mounting: " + value("a-roof")
        ];
        if (value("a-bill")) { lines.push("Monthly electricity bill: KES " + Number(value("a-bill")).toLocaleString("en-KE")); }
        if (value("a-notes")) { lines.push("Notes: " + value("a-notes")); }
        return lines.join("\n");
    }

    function check() {
        errorBox.hidden = true;
        var name = document.getElementById("a-name");
        var phone = document.getElementById("a-phone");
        var place = document.getElementById("a-location");
        if (!name.value.trim()) { showError("Please enter your name.", name); return false; }
        if (phone.value.replace(/\D/g, "").length < 9) { showError("Please enter a phone number we can reach you on.", phone); return false; }
        if (!place.value.trim()) { showError("Please tell us where the site is.", place); return false; }
        return true;
    }

    form.addEventListener("submit", function (event) {
        event.preventDefault();
        if (!check()) { return; }
        window.open("https://wa.me/" + phoneNumber + "?text=" + encodeURIComponent(buildMessage()), "_blank", "noopener");
    });

    document.getElementById("a-email").addEventListener("click", function () {
        if (!check()) { return; }
        window.location.href = "mailto:" + EMAIL + "?subject=" + encodeURIComponent("Site assessment request") +
            "&body=" + encodeURIComponent(buildMessage());
    });
})();
