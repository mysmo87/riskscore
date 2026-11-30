/*
 * Demonstration data for the Driver Behaviour & Savings Simulator.
 *
 * Replace this object with real driver data, or pass an API response through
 * DPDriverInsights.mount(el, { data: ... }) or instance.update(data).
 * The component reads only the fields below. Every label can be a plain
 * string or an { en, ar } pair.
 *
 * All values here are fictional.
 */
window.DPDI_DATA = {
  schema: 1,

  driver: { id: "DEMO-0001" },

  // Observation window the counts and fines cover. Savings are shown as
  // "annual" because the window is 12 months.
  period: {
    months: 12,
    label: { en: "Last 12 months", ar: "آخر 12 شهراً" }
  },

  currency: { en: "AED", ar: "درهم" },

  // Optional. Total fines and violations across ALL categories in the period,
  // including any not shown. Omit to use the sum of the categories below.
  totals: { fines: 7200, violations: 13 },

  // Any number of categories; the component shows the top three by fines.
  // previousCount is the count for the 12 months before the period and drives
  // the trend arrow. Set trend: "better" | "worse" | "same" to override it.
  categories: [
    {
      id: "speeding",
      label: { en: "Speeding", ar: "تجاوز السرعة" },
      phrase: { en: "speeding", ar: "تجاوز السرعة" },
      count: 8,
      fines: 4000,
      previousCount: 6,
      tip: {
        en: "Cruise control on highways makes this easy.",
        ar: "مثبّت السرعة على الطرق السريعة يسهّل ذلك."
      }
    },
    {
      id: "mobile",
      label: { en: "Mobile phone usage", ar: "استخدام الهاتف أثناء القيادة" },
      phrase: { en: "phone use", ar: "استخدام الهاتف" },
      count: 3,
      fines: 2400,
      previousCount: 5,
      tip: {
        en: "Set up hands-free before you set off.",
        ar: "فعّل وضع عدم الإزعاج قبل الانطلاق."
      }
    },
    {
      id: "lane",
      label: { en: "Lane discipline", ar: "عدم الالتزام بخط السير" },
      phrase: { en: "poor lane discipline", ar: "عدم الالتزام بخط السير" },
      count: 2,
      fines: 800,
      previousCount: 2,
      tip: {
        en: "Signal early and hold your lane.",
        ar: "استخدم الإشارة مبكراً والتزم بمسارك."
      }
    }
  ],

  // Starting state, also restored by the reset icon.
  defaults: { selected: ["speeding"], reduction: 50 }
};
