/* ==========================================================
   Admin helper: edit projects, equipment and packages, upload photos,
   and publish straight to the website (through the GitHub API).
   A backup copy of data.js can still be copied or downloaded.
   ========================================================== */

(function () {
    "use strict";

    const STORAGE_KEY = "harmonix-admin-draft";

    const UNITS = {};
    const CATEGORY_NAMES = {};
    const OPTIONAL_RATING = {};
    PRODUCT_CATEGORIES.forEach(function (c) {
        UNITS[c.id] = { label: c.ratingLabel };
        CATEGORY_NAMES[c.id] = c.label;
        OPTIONAL_RATING[c.id] = c.optional;
    });

    // Fill the category list from categories.js.
    (function fillCategoryOptions() {
        const select = document.querySelector("#e-category");
        select.textContent = "";
        PRODUCT_CATEGORIES.forEach(function (c) {
            const option = document.createElement("option");
            option.value = c.id;
            option.textContent = c.label;
            select.appendChild(option);
        });
    })();

    function $(selector) {
        return document.querySelector(selector);
    }

    function clone(value) {
        return JSON.parse(JSON.stringify(value));
    }

    function normalise(data) {
        const source = data || {};
        return {
            projects: Array.isArray(source.projects) ? source.projects : [],
            products: Array.isArray(source.products) ? source.products.map(function (item) {
                item.category = canonCategory(item);
                return item;
            }) : [],
            packages: Array.isArray(source.packages) ? source.packages : []
        };
    }

    const published = (typeof SITE_DATA !== "undefined") ? SITE_DATA : {};
    // What "Discard draft" returns to. Updated after each successful publish.
    let baseline = clone(published);
    let state = normalise(clone(published));

    try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved) {
            state = normalise(JSON.parse(saved));
        }
    } catch (error) {
        // Storage can be unavailable; the page still works without a draft.
    }

    // Unpublished-changes tracking: compare the draft with what was last published.
    const PUB_KEY = STORAGE_KEY + "-published";
    let publishedJSON = "";
    try {
        publishedJSON = window.localStorage.getItem(PUB_KEY) || "";
    } catch (error) {
        // ignore
    }
    if (!publishedJSON) {
        publishedJSON = JSON.stringify(normalise(clone(published)));
    }

    // Which item (if any) is being edited: { kind, index }
    let editing = { kind: "", index: -1 };

    const status = $("#admin-status");

    function say(message) {
        status.textContent = message;
    }

    function save() {
        try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (error) {
            // ignore
        }
    }

    function slug(text) {
        const base = String(text).toLowerCase()
            .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
        return (base || "item") + "-" + Date.now().toString(36).slice(-4);
    }

    function numberOrNull(value) {
        const text = String(value).trim();
        if (text === "") {
            return null;
        }
        const number = Number(text);
        return isFinite(number) && number >= 0 ? number : null;
    }

    function make(tag, text, className) {
        const node = document.createElement(tag);
        if (text) {
            node.textContent = text;
        }
        if (className) {
            node.className = className;
        }
        return node;
    }

    /* ---------- editing banner ---------- */

    function startEditing(kind, index, label) {
        editing = { kind: kind, index: index };

        const banner = $("#" + kind + "-editing");
        banner.textContent = "";
        banner.appendChild(document.createTextNode("Editing: " + label + "  "));

        const cancel = make("button", "Cancel", "link-button");
        cancel.type = "button";
        cancel.addEventListener("click", function () {
            stopEditing(kind);
            $("#" + kind + "-form").reset();
            updateRatingLabel();
        });
        banner.appendChild(cancel);
        banner.hidden = false;

        $("#" + kind + "-submit").textContent = "Save changes";
        $("#" + kind + "-form").scrollIntoView({ behavior: "smooth", block: "start" });
    }

    function stopEditing(kind) {
        editing = { kind: "", index: -1 };
        $("#" + kind + "-editing").hidden = true;
        const labels = { project: "Add project", product: "Add equipment", package: "Add package" };
        $("#" + kind + "-submit").textContent = labels[kind];
    }

    function isEditing(kind) {
        return editing.kind === kind ? editing.index : -1;
    }

    /* ---------- projects ---------- */

    $("#project-form").addEventListener("submit", function (event) {
        event.preventDefault();

        const item = {
            title: $("#p-title").value.trim(),
            type: $("#p-type").value,
            location: $("#p-location").value.trim(),
            size: $("#p-size").value.trim(),
            date: $("#p-date").value,
            image: $("#p-image").value.trim(),
            description: $("#p-desc").value.trim()
        };

        if (!item.title) {
            return;
        }

        const index = isEditing("project");
        if (index >= 0) {
            state.projects[index] = item;
            stopEditing("project");
            say("Project updated.");
        } else {
            state.projects.unshift(item);
            say("Project added.");
        }

        $("#project-form").reset();
        save();
        render();
    });

    function editProject(index) {
        const item = state.projects[index];
        $("#p-title").value = item.title || "";
        $("#p-type").value = item.type || "Solar PV";
        $("#p-location").value = item.location || "";
        $("#p-size").value = item.size || "";
        $("#p-date").value = item.date || "";
        $("#p-image").value = item.image || "";
        $("#p-desc").value = item.description || "";
        startEditing("project", index, item.title);
    }

    /* ---------- equipment ---------- */

    // Protection and accessories do not need a rating; the other categories do.
    function ratingIsOptional(category) {
        return Boolean(OPTIONAL_RATING[category]);
    }

    function updateRatingLabel() {
        const category = $("#e-category").value;
        const optional = ratingIsOptional(category);
        $("#e-rating-label").textContent =
            UNITS[category].label + (optional ? " (optional)" : "");
        $("#e-rating").required = !optional;
    }

    $("#e-category").addEventListener("change", updateRatingLabel);
    updateRatingLabel();

    $("#product-form").addEventListener("submit", function (event) {
        event.preventDefault();

        const category = $("#e-category").value;
        const ratingText = $("#e-rating").value.trim();
        const rating = ratingText === "" ? null : Number(ratingText);
        const name = $("#e-name").value.trim();
        if (!name) {
            return;
        }
        if (!ratingIsOptional(category) && !(rating > 0)) {
            say("Please enter a rating above 0 for this category.");
            return;
        }
        if (rating !== null && !(rating >= 0)) {
            return;
        }

        const index = isEditing("product");
        const item = {
            id: index >= 0 ? state.products[index].id : slug(name),
            category: category,
            name: name,
            brand: $("#e-brand").value.trim(),
            rating: rating,
            details: $("#e-details").value.trim(),
            price: numberOrNull($("#e-price").value),
            image: $("#e-image").value.trim(),
            specs: $("#e-specs").value.trim()
        };

        if (index >= 0) {
            state.products[index] = item;
            stopEditing("product");
            say("Equipment updated.");
        } else {
            state.products.push(item);
            say("Equipment added.");
        }

        $("#product-form").reset();
        updateRatingLabel();
        save();
        render();
    });

    function editProduct(index) {
        const item = state.products[index];
        $("#e-category").value = item.category;
        updateRatingLabel();
        $("#e-rating").value = (item.rating === null || item.rating === undefined) ? "" : item.rating;
        $("#e-image").value = item.image || "";
        $("#e-specs").value = item.specs || "";
        $("#e-name").value = item.name || "";
        $("#e-brand").value = item.brand || "";
        $("#e-details").value = item.details || "";
        $("#e-price").value = item.price === null || item.price === undefined ? "" : item.price;
        startEditing("product", index, item.name);
    }

    /* ---------- packages ---------- */

    function fillSelect(select, category, optional) {
        const previous = select.value;
        select.textContent = "";

        if (optional) {
            const none = document.createElement("option");
            none.value = "";
            none.textContent = "None";
            select.appendChild(none);
        }

        const wanted = Array.isArray(category) ? category : [category];
        state.products
            .filter(function (item) { return wanted.indexOf(canonCategory(item)) >= 0; })
            .forEach(function (item) {
                const option = document.createElement("option");
                option.value = item.id;
                option.textContent = item.name;
                select.appendChild(option);
            });

        if (Array.prototype.some.call(select.options, function (o) { return o.value === previous; })) {
            select.value = previous;
        }
    }

    function renderSelects() {
        fillSelect($("#k-panel"), "panel", false);
        fillSelect($("#k-inverter"), "inverter", false);
        fillSelect($("#k-battery"), ["battery", "lithium"], true);
        fillSelect($("#k-controller"), "controller", true);
    }

    $("#package-form").addEventListener("submit", function (event) {
        event.preventDefault();

        const name = $("#k-name").value.trim();
        const panelId = $("#k-panel").value;
        const inverterId = $("#k-inverter").value;
        const panelQty = Math.floor(Number($("#k-panel-qty").value));
        const inverterQty = Math.floor(Number($("#k-inverter-qty").value));

        if (!name) {
            return;
        }
        if (!panelId || !inverterId) {
            say("Add at least one solar panel and one inverter in Equipment first.");
            return;
        }
        if (!(panelQty >= 1) || !(inverterQty >= 1)) {
            say("Panels and inverters need a quantity of 1 or more.");
            return;
        }

        const batteryId = $("#k-battery").value;
        const controllerId = $("#k-controller").value;
        const index = isEditing("package");

        const item = {
            id: index >= 0 ? state.packages[index].id : slug(name),
            name: name,
            description: $("#k-desc").value.trim(),
            panelId: panelId,
            panelQty: panelQty,
            inverterId: inverterId,
            inverterQty: inverterQty,
            batteryId: batteryId,
            batteryQty: batteryId ? Math.max(0, Math.floor(Number($("#k-battery-qty").value)) || 0) : 0,
            controllerId: controllerId,
            controllerQty: controllerId ? Math.max(0, Math.floor(Number($("#k-controller-qty").value)) || 0) : 0,
            price: numberOrNull($("#k-price").value)
        };

        if (index >= 0) {
            state.packages[index] = item;
            stopEditing("package");
            say("Package updated.");
        } else {
            state.packages.push(item);
            say("Package added.");
        }

        $("#package-form").reset();
        save();
        render();
    });

    function editPackage(index) {
        const item = state.packages[index];
        renderSelects();
        $("#k-name").value = item.name || "";
        $("#k-desc").value = item.description || "";
        $("#k-panel").value = item.panelId || "";
        $("#k-panel-qty").value = item.panelQty || 1;
        $("#k-inverter").value = item.inverterId || "";
        $("#k-inverter-qty").value = item.inverterQty || 1;
        $("#k-battery").value = item.batteryId || "";
        $("#k-battery-qty").value = item.batteryQty || 0;
        $("#k-controller").value = item.controllerId || "";
        $("#k-controller-qty").value = item.controllerQty || 0;
        $("#k-price").value = item.price === null || item.price === undefined ? "" : item.price;
        startEditing("package", index, item.name);
    }

    /* ---------- lists ---------- */

    function listItem(label, onEdit, onRemove) {
        const li = document.createElement("li");
        li.appendChild(make("span", label));

        const actions = make("span", "", "item-actions");

        const edit = make("button", "Edit");
        edit.type = "button";
        edit.addEventListener("click", onEdit);
        actions.appendChild(edit);

        const remove = make("button", "Remove", "remove");
        remove.type = "button";
        remove.addEventListener("click", onRemove);
        actions.appendChild(remove);

        li.appendChild(actions);
        return li;
    }

    function formatPrice(value) {
        return typeof value === "number" ? "KES " + value.toLocaleString("en-US") : "no price";
    }

    function renderLists() {
        const projectList = $("#project-list");
        projectList.textContent = "";
        if (state.projects.length === 0) {
            projectList.appendChild(make("li", "No projects added yet."));
        }
        state.projects.forEach(function (item, index) {
            projectList.appendChild(listItem(
                item.title + (item.date ? " (" + item.date + ")" : ""),
                function () { editProject(index); },
                function () {
                    if (window.confirm("Remove this project?\n\n" + item.title)) {
                        state.projects.splice(index, 1);
                        stopEditingIfNeeded("project", index);
                        save();
                        render();
                    }
                }
            ));
        });

        const productList = $("#product-list");
        productList.textContent = "";
        if (state.products.length === 0) {
            productList.appendChild(make("li", "No equipment added yet."));
        }
        state.products.forEach(function (item, index) {
            productList.appendChild(listItem(
                (CATEGORY_NAMES[item.category] || item.category) + ": " + item.name + " (" + formatPrice(item.price) + ")",
                function () { editProduct(index); },
                function () {
                    const used = state.packages.filter(function (pkg) {
                        return [pkg.panelId, pkg.inverterId, pkg.batteryId, pkg.controllerId]
                            .indexOf(item.id) !== -1;
                    });
                    const warning = used.length
                        ? "\n\nIt is used in: " + used.map(function (p) { return p.name; }).join(", ")
                        : "";
                    if (window.confirm("Remove this equipment?\n\n" + item.name + warning)) {
                        state.products.splice(index, 1);
                        stopEditingIfNeeded("product", index);
                        save();
                        render();
                    }
                }
            ));
        });

        const packageList = $("#package-list");
        packageList.textContent = "";
        if (state.packages.length === 0) {
            packageList.appendChild(make("li", "No packages added yet."));
        }
        state.packages.forEach(function (item, index) {
            packageList.appendChild(listItem(
                item.name + " (" + formatPrice(item.price) + ")",
                function () { editPackage(index); },
                function () {
                    if (window.confirm("Remove this package?\n\n" + item.name)) {
                        state.packages.splice(index, 1);
                        stopEditingIfNeeded("package", index);
                        save();
                        render();
                    }
                }
            ));
        });
    }

    // If the removed item was being edited, leave edit mode.
    function stopEditingIfNeeded(kind, removedIndex) {
        if (editing.kind === kind && editing.index === removedIndex) {
            stopEditing(kind);
            $("#" + kind + "-form").reset();
            updateRatingLabel();
        } else if (editing.kind === kind && editing.index > removedIndex) {
            editing.index -= 1;
        }
    }

    /* ---------- export ---------- */

    function buildFile() {
        return [
            "/* ==========================================================",
            "   Harmonix Energy Solutions: site data (projects, equipment, packages)",
            "   Built with admin.html. Prices are in KES; null means Price on request.",
            "   Equipment rating units: panel W, inverter kW, battery kWh, controller A.",
            "   ========================================================== */",
            "const SITE_DATA = " + JSON.stringify(state, null, 2) + ";",
            ""
        ].join("\n");
    }

    function renderExport() {
        $("#export-box").value = buildFile();
    }

    $("#copy-button").addEventListener("click", function () {
        const box = $("#export-box");
        const done = function () { say("Copied. Now paste it into data.js on GitHub."); };

        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(box.value).then(done, function () {
                box.select();
                document.execCommand("copy");
                done();
            });
        } else {
            box.select();
            document.execCommand("copy");
            done();
        }
    });

    $("#download-button").addEventListener("click", function () {
        const blob = new Blob([buildFile()], { type: "text/javascript" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "data.js";
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        say("Downloaded data.js.");
    });

    $("#reset-button").addEventListener("click", function () {
        if (window.confirm("Discard your draft and go back to the data currently on the website?")) {
            try {
                window.localStorage.removeItem(STORAGE_KEY);
            } catch (error) {
                // ignore
            }
            state = normalise(clone(baseline));
            ["project", "product", "package"].forEach(stopEditing);
            render();
            say("Draft discarded.");
        }
    });

    function updatePublishBar() {
        const dirty = JSON.stringify(state) !== publishedJSON;
        const label = $("#publish-state");
        label.textContent = dirty ? "You have unpublished changes" : "Everything is published";
        label.className = dirty ? "dirty" : "";
    }

    function render() {
        renderSelects();
        renderLists();
        renderExport();
        updatePublishBar();
    }

    /* ---------- publish straight to the website (GitHub) ---------- */

    const GH_KEY = "harmonix-admin-github";
    const gh = { owner: "", repo: "", branch: "main", token: "" };

    try {
        Object.assign(gh, JSON.parse(window.localStorage.getItem(GH_KEY) || "{}"));
    } catch (error) {
        // no saved connection
    }

    // On GitHub Pages the username and repository can be read from the address.
    (function guessFromAddress() {
        const match = window.location.hostname.match(/^([^.]+)\.github\.io$/i);
        if (!match) {
            return;
        }
        const first = window.location.pathname.split("/")[1] || "";
        gh.owner = gh.owner || match[1];
        if (!gh.repo && first && !/\.html?$/i.test(first)) {
            gh.repo = first;
        }
    })();

    function fillConnection() {
        $("#gh-owner").value = gh.owner;
        $("#gh-repo").value = gh.repo;
        $("#gh-branch").value = gh.branch || "main";
        $("#gh-token").value = gh.token;
    }

    function readConnection() {
        gh.owner = $("#gh-owner").value.trim();
        gh.repo = $("#gh-repo").value.trim();
        gh.branch = $("#gh-branch").value.trim() || "main";
        gh.token = $("#gh-token").value.trim();
    }

    function saveConnection() {
        try {
            window.localStorage.setItem(GH_KEY, JSON.stringify(gh));
        } catch (error) {
            // ignore
        }
    }

    function connected() {
        return Boolean(gh.owner && gh.repo && gh.token);
    }

    function publishSay(message) {
        $("#publish-status").textContent = message;
    }

    function updateChip(isConnected) {
        const chip = $("#conn-chip");
        chip.textContent = isConnected ? "Connected" : "Not connected";
        chip.className = "conn-chip" + (isConnected ? " ok" : "");
    }

    function friendlyError(status) {
        if (status === 401) {
            return "GitHub did not accept the token. It may be wrong or expired. Make a new one and save the connection again.";
        }
        if (status === 403) {
            return "The token does not have permission. It needs Contents: Read and write on this repository.";
        }
        if (status === 404) {
            return "GitHub could not find that username, repository or branch. Check the spelling in the connection settings.";
        }
        if (status === 409 || status === 422) {
            return "The website changed while you were working. Press Publish again.";
        }
        return "GitHub returned an error (" + status + "). Try again in a moment.";
    }

    async function api(method, path, body) {
        const url = "https://api.github.com/repos/" + encodeURIComponent(gh.owner) + "/" +
            encodeURIComponent(gh.repo) + "/contents/" +
            path.split("/").map(encodeURIComponent).join("/") +
            (method === "GET" ? "?ref=" + encodeURIComponent(gh.branch) : "");

        let response;
        try {
            response = await fetch(url, {
                method: method,
                headers: {
                    "Authorization": "Bearer " + gh.token,
                    "Accept": "application/vnd.github+json",
                    "Content-Type": "application/json"
                },
                body: body ? JSON.stringify(body) : undefined
            });
        } catch (error) {
            throw new Error("Could not reach GitHub. Check your internet connection.");
        }
        if (response.status === 404 && method === "GET") {
            return null;                      // file does not exist yet
        }
        if (!response.ok) {
            throw new Error(friendlyError(response.status));
        }
        return response.json();
    }

    function textToBase64(text) {
        const bytes = new TextEncoder().encode(text);
        let binary = "";
        const chunk = 0x8000;
        for (let i = 0; i < bytes.length; i += chunk) {
            binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
        }
        return btoa(binary);
    }

    async function putFile(path, base64, message) {
        const existing = await api("GET", path);
        const body = { message: message, content: base64, branch: gh.branch };
        if (existing && existing.sha) {
            body.sha = existing.sha;
        }
        return api("PUT", path, body);
    }

    async function testConnection() {
        const result = await api("GET", "data.js");
        if (!result) {
            throw new Error("Connected, but data.js was not found on branch \"" + gh.branch + "\". Check the repository and branch.");
        }
    }

    $("#gh-save").addEventListener("click", async function () {
        readConnection();
        if (!connected()) {
            publishSay("Please fill in the username, repository and token.");
            return;
        }
        publishSay("Testing the connection...");
        try {
            await testConnection();
            saveConnection();
            updateChip(true);
            $("#gh-settings").open = false;
            publishSay("Connected. You can now publish and upload photos.");
        } catch (error) {
            publishSay(error.message);
        }
    });

    $("#gh-forget").addEventListener("click", function () {
        try {
            window.localStorage.removeItem(GH_KEY);
        } catch (error) {
            // ignore
        }
        gh.token = "";
        fillConnection();
        updateChip(false);
        publishSay("Connection forgotten on this device.");
    });

    $("#publish-button").addEventListener("click", async function () {
        readConnection();
        if (!connected()) {
            $("#gh-settings").open = true;
            publishSay("Set up the GitHub connection first (once).");
            return;
        }
        const button = this;
        button.disabled = true;
        publishSay("Publishing...");
        try {
            await putFile("data.js", textToBase64(buildFile()), "Update site data from admin");
            saveConnection();
            baseline = clone(state);
            publishedJSON = JSON.stringify(state);
            try {
                window.localStorage.setItem(PUB_KEY, publishedJSON);
            } catch (error) {
                // ignore
            }
            updatePublishBar();
            publishSay("Published. The website shows the changes in about a minute (press Ctrl+F5 if you do not see them).");
        } catch (error) {
            publishSay(error.message);
        } finally {
            button.disabled = false;
        }
    });

    /* ---------- photo upload ---------- */

    function resizeImage(file, maxSide, asPng) {
        return new Promise(function (resolve, reject) {
            const url = URL.createObjectURL(file);
            const img = new Image();
            img.onload = function () {
                const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
                const width = Math.max(1, Math.round(img.width * scale));
                const height = Math.max(1, Math.round(img.height * scale));
                const canvas = document.createElement("canvas");
                canvas.width = width;
                canvas.height = height;
                const context = canvas.getContext("2d");
                if (!asPng) {
                    context.fillStyle = "#ffffff";
                    context.fillRect(0, 0, width, height);
                }
                context.drawImage(img, 0, 0, width, height);
                URL.revokeObjectURL(url);
                canvas.toBlob(function (blob) {
                    blob ? resolve(blob) : reject(new Error("Could not process that photo."));
                }, asPng ? "image/png" : "image/jpeg", 0.82);
            };
            img.onerror = function () {
                URL.revokeObjectURL(url);
                reject(new Error("That file could not be read as a photo."));
            };
            img.src = url;
        });
    }

    function blobToBase64(blob) {
        return new Promise(function (resolve, reject) {
            const reader = new FileReader();
            reader.onload = function () { resolve(String(reader.result).split(",")[1]); };
            reader.onerror = function () { reject(new Error("Could not read the photo.")); };
            reader.readAsDataURL(blob);
        });
    }

    function setupPhotoUpload(fileId, pathId, statusId, folder, maxSide, keepTransparency) {
        const input = $("#" + fileId);
        const target = $("#" + pathId);
        const note = $("#" + statusId);

        input.addEventListener("change", async function () {
            const file = input.files && input.files[0];
            if (!file) {
                return;
            }
            readConnection();
            if (!connected()) {
                note.textContent = "Set up the GitHub connection first (Publish to the website, below), then choose the photo again.";
                $("#gh-settings").open = true;
                input.value = "";
                return;
            }

            const asPng = keepTransparency && file.type !== "image/jpeg";
            const base = file.name.replace(/\.[^.]+$/, "").toLowerCase()
                .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30) || "photo";
            const path = folder + "/" + base + "-" + Date.now().toString(36).slice(-4) + (asPng ? ".png" : ".jpg");

            note.textContent = "Uploading photo...";
            try {
                const blob = await resizeImage(file, maxSide, asPng);
                await putFile(path, await blobToBase64(blob), "Add photo " + path);
                target.value = path;
                note.textContent = "Photo uploaded (" + Math.round(blob.size / 1024) + " KB). It is saved as " + path + ".";
            } catch (error) {
                note.textContent = error.message;
            } finally {
                input.value = "";
            }
        });
    }

    setupPhotoUpload("p-file", "p-image", "p-file-status", "images/projects", 1600, false);
    setupPhotoUpload("e-file", "e-image", "e-file-status", "images/products", 900, true);

    /* ---------- tabs ---------- */

    function showTab(name) {
        document.querySelectorAll(".admin-tabs button").forEach(function (button) {
            button.classList.toggle("on", button.getAttribute("data-tab") === name);
        });
        document.querySelectorAll("[data-tab].admin-card").forEach(function (card) {
            card.hidden = card.getAttribute("data-tab") !== name;
        });
    }

    document.querySelector(".admin-tabs").addEventListener("click", function (event) {
        const button = event.target.closest("button[data-tab]");
        if (button) {
            showTab(button.getAttribute("data-tab"));
        }
    });

    fillConnection();
    updateChip(connected());
    $("#gh-settings").open = !connected();
    updateRatingLabel();
    render();
    showTab(connected() ? "projects" : "connect");
})();