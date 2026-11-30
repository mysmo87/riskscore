/*
 * Template adapter: SAS Driver Risk Score model -> Driving Insights card.
 *
 * NOT loaded by default. The card shows no risk figure at all unless a
 * riskModel is passed to it, and it only displays a result that the adapter
 * marks validated: true. Never set that flag for an unvalidated model, and
 * never compute risk from fines in this file: the number must come from the
 * deployed model.
 *
 * Usage (once the scoring endpoint and its field names are confirmed):
 *
 *   var risk = DPDI_createSasRiskModel({
 *     url: "/microanalyticScore/modules/driver_risk_score/steps/score",
 *     headers: { Authorization: "Bearer " + token },   // or rely on a session cookie
 *     model: { name: "SAS Driver Risk Score", version: "v1.0" },
 *     validated: true,                                // only after model validation sign-off
 *     buildInputs: function (scenario, which) {        // which: "current" | "simulated"
 *       var speeding = scenario.categories.filter(function (c) { return c.id === "speeding"; })[0];
 *       return [
 *         { name: "driver_id", value: scenario.driverId },
 *         { name: "speeding_12m", value: which === "current" ? speeding.count : speeding.simulatedCount }
 *         // ...one entry per model input
 *       ];
 *     },
 *     readScore: function (outputs) { return outputs.P_ACCIDENT; }  // the model's probability output
 *   });
 *   DPDriverInsights.mount(el, { data: data, riskModel: risk });
 *
 * The request and response follow the SAS Micro Analytic Service JSON shape
 * ({ inputs: [{ name, value }] } in, { outputs: [{ name, value }] } out).
 * Adjust parseOutputs if your endpoint (for example SAS Container Runtime or a
 * gateway in front of it) returns a different shape.
 */
(function (global) {
  "use strict";

  function parseOutputs(json) {
    var out = {};
    var list = (json && (json.outputs || json.data || [])) || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].name != null) out[list[i].name] = list[i].value;
    }
    return out;
  }

  global.DPDI_createSasRiskModel = function (cfg) {
    if (!cfg || !cfg.url || typeof cfg.buildInputs !== "function" || typeof cfg.readScore !== "function") {
      throw new Error("DPDI_createSasRiskModel: url, buildInputs and readScore are required");
    }
    var baselineCache = {};

    function score(scenario, which, signal) {
      return fetch(cfg.url, {
        method: "POST",
        headers: Object.assign({ "Content-Type": "application/json", Accept: "application/json" }, cfg.headers || {}),
        credentials: cfg.credentials || "same-origin",
        body: JSON.stringify({ inputs: cfg.buildInputs(scenario, which) }),
        signal: signal || undefined
      })
        .then(function (res) {
          if (!res.ok) throw new Error("Risk model HTTP " + res.status);
          return res.json();
        })
        .then(function (json) {
          var v = Number(cfg.readScore(parseOutputs(json), json));
          if (!isFinite(v)) throw new Error("Risk model returned no score");
          return v;
        });
    }

    return {
      debounce: cfg.debounce == null ? 400 : cfg.debounce,
      predict: function (scenario, ctx) {
        var signal = ctx && ctx.signal;
        var key = String(scenario.driverId);
        var base = baselineCache[key] || (baselineCache[key] = score(scenario, "current", null).catch(function (e) {
          delete baselineCache[key];
          throw e;
        }));
        return Promise.all([base, score(scenario, "simulated", signal)]).then(function (s) {
          var baseline = s[0];
          var predicted = s[1];
          if (!(baseline > 0)) return null; // cannot express a relative change; the card shows "not available"
          return {
            validated: cfg.validated === true,
            model: cfg.model || { name: "SAS Driver Risk Score" },
            baseline: baseline,
            predicted: predicted,
            relativeChange: (predicted - baseline) / baseline,
            interval: null // set [lo, hi] relative changes if the model returns a prediction interval
          };
        });
      }
    };
  };
})(window);
