// app.js — page code: form, list, Supabase. Business rules live in logic.js.

// Paste your Supabase Project URL and the PUBLISHABLE (anon) key here.
// Never put the service_role / secret key in this file.
const SUPABASE_URL = "https://foqgfqqbxztglodsbcys.supabase.co";
const SUPABASE_KEY = "sb_publishable_l9G7MgM8p5dluMXoRZMlyw_hHmsJFWz";

const DISTRICTS = ["Leninsky", "Oktyabrsky", "Pervomaisky", "Sverdlovsky"];

const db = SUPABASE_URL && SUPABASE_KEY
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY)
  : null;

const form = document.getElementById("outage-form");
const formMsg = document.getElementById("form-msg");
const submitBtn = document.getElementById("submit-btn");
const listEl = document.getElementById("list");
const listState = document.getElementById("list-state");
const totalsEl = document.getElementById("totals");

// Fill the district dropdown.
for (const d of DISTRICTS) {
  const opt = document.createElement("option");
  opt.textContent = d;
  document.getElementById("district").appendChild(opt);
}

function showMsg(el, text, kind) {
  el.textContent = text;
  el.className = el.id === "list-state" ? "state " + (kind || "") : "msg " + (kind || "");
}

async function loadOutages() {
  showMsg(listState, "Loading…");
  if (!db) {
    showMsg(listState, "Database is not connected yet (add the Supabase URL and key in app.js).", "error");
    return;
  }
  const { data, error } = await db
    .from("outages")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    showMsg(listState, "Error loading reports: " + error.message, "error");
    return;
  }
  render(data);
}

function render(outages) {
  // Totals per district, worst first.
  totalsEl.innerHTML = "";
  const totals = totalsByDistrict(outages);
  if (totals.length === 0) {
    totalsEl.innerHTML = "<li>No data yet.</li>";
  }
  for (const t of totals) {
    const li = document.createElement("li");
    li.textContent = t.district + " — " + t.hours + " h";
    totalsEl.appendChild(li);
  }

  // List of reports.
  listEl.innerHTML = "";
  if (outages.length === 0) {
    showMsg(listState, "No reports yet. Add the first one with the form.");
    return;
  }
  showMsg(listState, outages.length + " report(s)");

  for (const o of outages) {
    const urgent = isUrgent(o);
    const li = document.createElement("li");
    li.className = "item" + (o.fixed_at ? " fixed" : urgent ? " urgent" : "");

    const info = document.createElement("div");
    info.className = "info";
    info.innerHTML =
      "<strong></strong> · <span class='t'></span> · <span class='h'></span><br>" +
      "<span class='meta'></span>";
    info.querySelector("strong").textContent = o.district;
    info.querySelector(".t").textContent = o.type;
    info.querySelector(".h").textContent = o.hours + " h";
    info.querySelector(".meta").textContent = "Reported " + formatFixedTime(o.created_at);
    li.appendChild(info);

    const badge = document.createElement("span");
    badge.className = "badge" + (urgent ? " urgent" : "");
    badge.textContent = statusLabel(o);
    li.appendChild(badge);

    // Special rule: button Fixed, then show the time it was fixed.
    if (o.fixed_at) {
      const fixed = document.createElement("span");
      fixed.className = "badge fixed";
      fixed.textContent = "Fixed " + formatFixedTime(o.fixed_at);
      li.appendChild(fixed);
    } else {
      const btn = document.createElement("button");
      btn.className = "fix-btn";
      btn.textContent = "Fixed";
      btn.addEventListener("click", () => markFixed(o.id, btn));
      li.appendChild(btn);
    }

    listEl.appendChild(li);
  }
}

async function markFixed(id, btn) {
  btn.disabled = true;
  btn.textContent = "Saving…";
  const { error } = await db
    .from("outages")
    .update({ fixed_at: new Date().toISOString() })
    .eq("id", id);
  if (error) {
    btn.disabled = false;
    btn.textContent = "Fixed";
    showMsg(listState, "Could not mark as fixed: " + error.message, "error");
    return;
  }
  loadOutages();
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const outage = {
    district: document.getElementById("district").value,
    type: document.getElementById("type").value,
    hours: document.getElementById("hours").value,
  };

  const problem = validateOutage(outage);
  if (problem) {
    showMsg(formMsg, problem, "error");
    return;
  }
  if (!db) {
    showMsg(formMsg, "Database is not connected yet.", "error");
    return;
  }

  submitBtn.disabled = true;
  showMsg(formMsg, "Saving…");
  const { error } = await db.from("outages").insert({
    district: outage.district,
    type: outage.type,
    hours: Number(outage.hours),
  });
  submitBtn.disabled = false;

  if (error) {
    showMsg(formMsg, "Error: " + error.message, "error");
    return;
  }
  showMsg(formMsg, "Saved! Status: " + statusLabel(outage), "success");
  form.reset();
  loadOutages();
});

loadOutages();
