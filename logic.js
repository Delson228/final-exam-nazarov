// logic.js — business rules of JaryqOff. Functions only, no page code.

// Returns an error message, or null if the outage can be saved.
function validateOutage(outage) {
  if (!outage.district) return "Choose a district.";
  if (!["Electricity", "Water", "Heating"].includes(outage.type)) return "Choose a type.";
  if (outage.hours === "" || outage.hours === null || isNaN(Number(outage.hours))) {
    return "Enter the hours without power, water or heating.";
  }
  if (Number(outage.hours) < 0) return "Hours cannot be below 0.";
  return null;
}

// Rule: more than 4 hours = Urgent. A Heating cut of any length = Urgent.
function isUrgent(outage) {
  return outage.type === "Heating" || Number(outage.hours) > 4;
}

function statusLabel(outage) {
  return isUrgent(outage) ? "Urgent" : "Normal";
}

// Total hours lost per district, worst (most hours) first.
function totalsByDistrict(outages) {
  const totals = {};
  for (const o of outages) {
    totals[o.district] = (totals[o.district] || 0) + Number(o.hours);
  }
  return Object.keys(totals)
    .map((district) => ({ district: district, hours: totals[district] }))
    .sort((a, b) => b.hours - a.hours);
}

// Special rule: show the time the outage was fixed, e.g. "17.12.2026 14:05".
function formatFixedTime(isoString) {
  if (!isoString) return "";
  const d = new Date(isoString);
  const pad = (n) => String(n).padStart(2, "0");
  return pad(d.getDate()) + "." + pad(d.getMonth() + 1) + "." + d.getFullYear() +
    " " + pad(d.getHours()) + ":" + pad(d.getMinutes());
}

// Lets Node run the tests (test.js); the browser ignores this.
if (typeof module !== "undefined") {
  module.exports = { validateOutage, isUrgent, statusLabel, totalsByDistrict, formatFixedTime };
}
