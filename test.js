// Run: node test.js
const L = require("./logic.js");
let failed = 0;
function check(name, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failed++;
  console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " -> got " + JSON.stringify(actual)));
}

check("4 hours electricity = Normal", L.statusLabel({ type: "Electricity", hours: 4 }), "Normal");
check("5 hours water = Urgent", L.statusLabel({ type: "Water", hours: 5 }), "Urgent");
check("4.5 hours = Urgent", L.statusLabel({ type: "Water", hours: 4.5 }), "Urgent");
check("Heating 1 hour = Urgent", L.statusLabel({ type: "Heating", hours: 1 }), "Urgent");
check("Heating 0 hours = Urgent", L.statusLabel({ type: "Heating", hours: 0 }), "Urgent");
check("hours -1 = error", L.validateOutage({ district: "Leninsky", type: "Water", hours: -1 }) !== null, true);
check("hours 0 = ok", L.validateOutage({ district: "Leninsky", type: "Water", hours: 0 }), null);
check("empty hours = error", L.validateOutage({ district: "Leninsky", type: "Water", hours: "" }) !== null, true);
check("no district = error", L.validateOutage({ district: "", type: "Water", hours: 2 }) !== null, true);
check("totals worst first", L.totalsByDistrict([
  { district: "A", hours: 2 }, { district: "B", hours: 5 }, { district: "A", hours: 4 },
]), [{ district: "A", hours: 6 }, { district: "B", hours: 5 }]);
check("fixed time format", L.formatFixedTime(new Date(2026, 11, 17, 9, 5).toISOString()), "17.12.2026 09:05");

console.log(failed ? failed + " test(s) failed" : "All tests passed");
process.exit(failed ? 1 : 0);
