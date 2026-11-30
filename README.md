# Your Driving Insights: Driver Behaviour & Savings Simulator

A compact, embeddable card for the Dubai Police Driver Risk Score initiative. It shows a driver's top three violation categories, lets them simulate reducing one or more of them, and turns that into potential annual savings and a short coaching line.

![Preview: English on a light panel, Arabic with two categories selected, English on a dark panel](preview.png)

![Glass style preview: English over a light backdrop, Arabic over a dark backdrop](preview-glass.png)

All data shown is fictional demonstration data.

**Live demo:** https://mysmo87.github.io/riskscore/ (served by GitHub Pages from `main`). Open the glass style directly with https://mysmo87.github.io/riskscore/demo.html?style=glass

- Footprint: 460 px wide, 418 px tall (440 px with the optional risk row). Within 1/8 of a 1920 × 1080 screen.
- Transparent: no background, border, shadow or gradient on the card itself.
- No dependencies, no build step, plain HTML, CSS and JavaScript.
- English and Arabic (RTL), following the host page's `lang` automatically.

## Files

| File | Purpose |
|---|---|
| `dpdi.css` | Component styles. Every rule is scoped under `.dpdi`, every class starts with `dpdi-`. |
| `dpdi.js` | Component logic. Exposes one global: `window.DPDriverInsights`. |
| `dpdi-data.js` | Demonstration data (`window.DPDI_DATA`). Replace with real data or an API response. |
| `dpdi-sas-adapter.js` | Optional template for connecting the SAS Driver Risk Score model. Not loaded by default. |
| `demo.html` | Host simulation for previewing light/dark, EN/AR and flat/glass. Not part of the component. |
| `index.html` | Redirects the GitHub Pages site root to `demo.html`. Not part of the component. |

## Embed

```html
<link rel="stylesheet" href="dpdi.css">

<div data-dpdi></div>   <!-- place inside any existing panel, max 460 px wide -->

<script src="dpdi-data.js"></script>
<script src="dpdi.js"></script>
```

`data-dpdi` elements mount automatically with `window.DPDI_DATA`. To mount from code instead (for example after an API call):

```js
var card = DPDriverInsights.mount("#driver-insights", {
  data: apiResponse,          // same shape as dpdi-data.js
  lang: "ar",                 // optional; default follows the nearest [lang] / <html lang>
  variant: "flat",            // optional: "flat" (default) | "glass"
  theme: "auto",              // optional: "auto" | "light" | "dark"
  riskModel: null,            // optional; see "SAS Driver Risk Score" below
  onChange: function (scenario) { /* analytics hook */ }
});
```

Nothing outside the mount element is modified. The only global name added is `DPDriverInsights` (plus `DPDI_DATA` from the demo data file).

## Blending with the host application

The card was built without access to the existing application's source, so it adapts to whatever surrounds it instead of hard-coding a look:

- **Typography**: inherits the host's `font-family` and text colour. Size scales smoothly from 10.5 px to 13 px with the container width.
- **Lines and neutrals**: drawn from `currentColor` at low opacity, so they suit any panel colour.
- **Dark panels**: detected from the inherited text colour; the green and amber switch to lighter steps automatically.
- **Host CSS**: buttons, inputs, paragraphs and SVGs are reset inside the card, so global rules such as `button { … }` or `svg { width: 100% }` in the host do not leak in (tested against an aggressive host stylesheet).

To align exactly with the app's palette, set these on the mount element or any ancestor:

| Token | Default | Use |
|---|---|---|
| `--dpdi-green` | `#00703c` (dark panels `#45c985`) | Positive accent: savings, selection, slider |
| `--dpdi-warn` | `#b45309` (dark panels `#f2a54e`) | Worsening trend |
| `--dpdi-fs` | `clamp(10.5px, 2.83cqi, 13px)` | Base font size |
| `--dpdi-tip-bg`, `--dpdi-tip-ink` | near-black / white | Tooltip colours |

## Styles

| Variant | Look | Use when |
|---|---|---|
| `flat` (default) | Fully transparent, hairlines only, inherits the host panel | The card sits inside an existing panel or card |
| `glass` | Frosted "liquid glass" panel: background blur and saturation, rim light, pointer-following sheen, a glass marker that glides between the quick options, a light sweep across the savings figure when it changes, frosted tooltips | The card floats over imagery, video, a map or a colourful background |

Choose it with `variant: "glass"`, `data-dpdi-variant="glass"` on an auto-mounted element, or `card.setVariant("glass")` at runtime. The glass panel stays within the same 460 × 450 budget (444 px maximum, including the optional risk row). Without `backdrop-filter` support it falls back to a denser panel, and all motion is removed under `prefers-reduced-motion`.

Note that the glass style deliberately adds a background, shadow and gradients, so use the flat style wherever the card must be fully transparent.

## Data schema

```js
{
  driver:   { id: "…" },
  period:   { months: 12, label: { en: "Last 12 months", ar: "آخر 12 شهراً" } },
  currency: { en: "AED", ar: "درهم" },
  totals:   { fines: 7200, violations: 13 },   // optional: all categories, including any not shown
  categories: [
    {
      id: "speeding",
      label:  { en: "Speeding", ar: "تجاوز السرعة" },        // row label
      phrase: { en: "speeding", ar: "تجاوز السرعة" },        // used mid-sentence in the insight
      count: 8, fines: 4000,
      previousCount: 6,                                        // drives the trend arrow
      trend: "worse",                                          // optional override: better | worse | same
      tip: { en: "Cruise control on highways makes this easy.", ar: "…" }   // optional coaching tip
    }
  ],
  defaults: { selected: ["speeding"], reduction: 50 }          // initial state, also restored by reset
}
```

Any number of categories can be supplied; the top three by fines are shown. Any text field can be a plain string or an `{ en, ar }` pair.

## Calculation

For the selected categories and a reduction `r` (0 to 100%):

- Potential annual savings = sum of selected fines × `r`
- Reduction in fines = savings ÷ total annual fines
- Violations avoided = sum of selected counts × `r` (shown rounded, with ≈ when not a whole number)
- Remaining annual fines = total annual fines − savings

Assumptions, also stated in the card's info tooltip: the last 12 months represent a year, and fine amounts stay the same.

## Instance API

| Method | Does |
|---|---|
| `card.update(data)` | Replace the data (keeps the current selection where possible) |
| `card.setState({ selected, reduction })` | Drive the simulation from outside |
| `card.setLang("en" \| "ar")` | Switch language; otherwise follows the host's `lang` |
| `card.setVariant("flat" \| "glass")` | Switch style |
| `card.reset()` | Back to `defaults` |
| `card.getScenario()` | Current inputs and results as a plain object |
| `card.setRiskModel(model)` | Attach or detach the risk model adapter |
| `card.refreshTheme()` | Re-detect a light or dark host (also runs automatically on theme attribute changes) |
| `card.destroy()` | Remove listeners and markup |

The element also emits a bubbling `dpdi:change` event with the scenario in `event.detail`.

## SAS Driver Risk Score (optional)

The card shows **no risk figure** unless a model adapter is attached, and never derives risk from fines. When an adapter is attached, a single row appears under the savings: predicted change in accident risk, plus the model name and version.

Adapter contract:

```js
riskModel = {
  debounce: 400,                               // ms, optional
  predict: function (scenario, ctx) {          // ctx.signal is an AbortSignal for superseded requests
    return Promise.resolve({
      validated: true,                         // required: true only for a validated model
      model: { name: "SAS Driver Risk Score", version: "v1.0" },   // required
      relativeChange: -0.12,                   // required: predicted vs current risk (−12%)
      interval: [-0.15, -0.09]                 // optional: shown in the tooltip
    });
  }
};
```

A result is displayed only if `validated === true`, `relativeChange` is a finite number and `model.name` is present. Anything else, including errors and timeouts, shows "Not available for this scenario". Out-of-date responses are discarded.

`dpdi-sas-adapter.js` is a starting point for a SAS Micro Analytic Service style endpoint: it scores the driver's current and simulated inputs and reports the relative change. The input mapping, output field and endpoint URL must come from the deployed model.

## Accessibility

- Violation bars are toggle buttons (`aria-pressed`) with full spoken descriptions, usable with Tab and Space.
- The slider has a text value; results are announced through a polite live region after changes settle.
- Tooltips appear on hover and keyboard focus; the info icon also opens its tooltip on tap.
- Trend direction uses an arrow and a number, never colour alone.
- Honours `prefers-reduced-motion` and Windows high-contrast (`forced-colors`).

## Tested

Chromium, at 460 px: all 8 selection combinations × 5 reduction levels × 2 languages × with and without the risk row. Maximum height 440 px, no horizontal overflow, no clipped insight text, no console errors. Also checked at 400, 360 and 320 px wide, on light and dark host panels, and under a hostile host stylesheet.
