# Harmonix Energy website (version 2)

A fast, mobile-first, multi-page static website for GitHub Pages. No build step. Plain HTML, CSS and JavaScript.

## Pages
| Page | What it does |
|---|---|
| `index.html` | Home: services, process, projects, tools, FAQ and enquiry form |
| `services.html` | PV, water heating and other technical services |
| `products.html` | Product catalogue with search, filters, sorting and an enquiry list (WhatsApp or email) |
| `tools.html` | Appliance load calculator and solar savings estimator, plus sizing-sheet requests |
| `calculators.html` | Engineering calculators: cable size and voltage drop, battery, solar pump, water heating, generator and solar street light. Assumptions are shown on the page. Edit defaults in `assets/js/calculators.js` |
| `proposal.html` | Proposal builder: live preview, print or save as PDF |

## What changed from version 1
- **Layout adapts to every screen.** Fluid sizes (`rem`, `clamp`, auto-fitting grids) replace fixed breakpoints, so it works from small phones to wide monitors and at any browser zoom. No sideways scrolling at 320 px to 1920 px wide.
- **New colour palette.** Deep navy for trust, solar amber for actions, and a readable green for confirmation. Includes automatic dark mode. All text meets contrast guidelines.
- **Clearer wording.** Benefit-led headlines, plain language, Kenya-specific answers (KPLC, outages, WhatsApp).
- **Load calculator:** one-tap appliance presets, editable quantities and hours, motor start-up surge, battery type and depth, system voltage, cloudy-day buffer, growth margin, array space, charge-controller current, biggest energy users, saved between visits.
- **Savings estimator:** works from a bill (KES) or units (kWh), shows monthly and yearly savings, roof-fit check, battery for backup hours, payback (if you enter a quote), and a comparison of 50 / 70 / 90 / 100% solar share.
- **Proposal builder:** free to use. Import the calculator design, build the bill of quantities, set VAT, terms and warranty, edit the wording directly in the preview, and download the proposal as a Word file (.docx) or a PDF.
- **Text appears as you scroll.** Headlines rise in word by word, and sections, cards and steps fade in as they come into view. Nothing is hidden if scripts fail, and visitors who prefer reduced motion see everything at once. Edit the list in `assets/js/main.js` (`SEL`) to choose what animates.
- Calculators and proposals can be sent to you on WhatsApp, copied, or printed.

## Settings you should edit
Everything lives in `assets/js/config.js`: phone, email, default tariff, default sun hours.


## Before you publish
- Replace the Unsplash stock photos (they load from the internet) with your own project photos. Put them in `assets/img/` and update the `src` attributes. Photos are labelled "illustrative" on the homepage.
- Confirm the EPRA wording on the badge. Add your licence class/number only if appropriate.
- Add real products, brands and prices in `assets/js/products.js`. Leave `price: null` to show "Request current price".
- Calculator results are preliminary estimates. They use standard assumptions: 75% overall PV efficiency, battery depth 90% (lithium) or 50% (lead-acid), 25% inverter margin.
- Add real sizing-sheet files if you want direct downloads. At present those buttons send a WhatsApp request.

## Deploy to GitHub Pages
Copy everything in this folder to the root of your repository, commit and push. Keep the `assets` folder as it is.

## Search engines
`sitemap.xml`, `robots.txt` and `404.html` are included. The website address is set in the page heads, `sitemap.xml` and `robots.txt` (search for `alankonga.github.io/harmonixenergy`). Change it there if your address is different, then submit `sitemap.xml` in Google Search Console.

## Service pages and quote form
Each service has its own page (`solar-pv.html`, `commercial-industrial-solar.html`, `battery-storage.html`, `solar-borehole-pumping.html`, `heat-pumps.html`, `electrical-installations.html`, `cctv-installation.html`, `electric-fencing.html`, `solar-street-lighting.html`, `maintenance.html`).
`quote.html` asks the questions that matter for each service and sends the answers on WhatsApp or email. To change the questions, edit the lists in `assets/js/quote.js`.


## Screen size and zoom
The site uses the browser's own zoom (Ctrl and + or -, or pinch on a phone), from the smallest to the largest level. The content area always fills the screen width minus a small side margin, so at any zoom and on any screen, from phones to 85-inch TVs, the page fills the window. To limit the width, change `--maxw` near the end of `assets/css/style.css`.

## Load calculator and Excel export
The appliance load calculator (`tools.html`) follows the method of the Harmonix "Solar load assessment" Excel template (used as a guide). The method is in `assets/js/loadmodel.js`. Motor start-up surge is optional: it is hidden until "Include motor start-up surge" is ticked.
**Export to Excel** (`assets/js/xlsx.js`) writes a workbook with only the loads that were selected: Client Details, Summary (with a chart), Load Schedule, Settings and Design Notes. The customer's name is in every sheet title, every sheet has the Harmonix contact details as a footer, and the Summary shows only the recommended inverter size, not a list of sizes.
**Reset everything and start again** clears the appliances, the customer details and the settings.
