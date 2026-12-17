// app.js — page code: form, list, Supabase, macOS-style controls.
// Business rules live in logic.js.

// Supabase Project URL and the PUBLISHABLE key (safe in the browser, RLS is on).
// Never put the service_role / secret key in this file.
const SUPABASE_URL = "https://foqgfqqbxztglodsbcys.supabase.co";
const SUPABASE_KEY = "sb_publishable_l9G7MgM8p5dluMXoRZMlyw_hHmsJFWz";

const DISTRICTS = ["Leninsky", "Oktyabrsky", "Pervomaisky", "Sverdlovsky"];

// Small icons for each outage type.
const ICONS = {
  Electricity: '<svg viewBox="0 0 24 24"><path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z"/></svg>',
  Water: '<svg viewBox="0 0 24 24"><path d="M12 2.5S5 10.2 5 14.6a7 7 0 0 0 14 0C19 10.2 12 2.5 12 2.5z"/></svg>',
  Heating: '<svg viewBox="0 0 24 24"><path d="M12 2c1 4 5.5 5.6 5.5 11.2a5.5 5.5 0 0 1-11 0c0-2.7 1.3-4.4 2.7-5.4.2 2.1 1 3.2 2.1 3.7C11 8.8 11 5.2 12 2z"/></svg>',
};

const db = SUPABASE_URL && SUPABASE_KEY
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY)
  : null;

const form = document.getElementById("outage-form");
const districtSelect = document.getElementById("district");
const typeSelect = document.getElementById("type");
const hoursInput = document.getElementById("hours");
const formMsg = document.getElementById("form-msg");
const submitBtn = document.getElementById("submit-btn");
const listEl = document.getElementById("list");
const listState = document.getElementById("list-state");
const totalsEl = document.getElementById("totals");

let allOutages = [];
let filter = "all";

// Fill the district dropdown.
for (const d of DISTRICTS) {
  const opt = document.createElement("option");
  opt.textContent = d;
  districtSelect.appendChild(opt);
}

// ---------- macOS popup button (replaces the old-looking <select>) ----------
const CHECK = '<svg class="check" viewBox="0 0 14 14"><path d="M2.5 7.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const CHEVRONS = '<span class="chev-box"><svg viewBox="0 0 8 13"><path d="M1.2 4.6 4 1.8l2.8 2.8M1.2 8.4 4 11.2l2.8-2.8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
const openPopups = [];

function enhanceSelect(select) {
  const wrap = document.createElement("div");
  wrap.className = "popup";
  select.parentNode.insertBefore(wrap, select);
  wrap.appendChild(select);
  select.classList.add("native-hidden");
  select.tabIndex = -1;
  select.setAttribute("aria-hidden", "true");

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "popup-btn";
  btn.id = select.id + "-btn";
  btn.setAttribute("aria-haspopup", "listbox");
  btn.setAttribute("aria-expanded", "false");
  btn.innerHTML = '<span class="popup-value"></span>' + CHEVRONS;
  wrap.appendChild(btn);
  const valueEl = btn.querySelector(".popup-value");

  // The label now points at the button.
  const label = document.querySelector('label[for="' + select.id + '"]');
  if (label) {
    label.id = select.id + "-label";
    btn.setAttribute("aria-labelledby", label.id + " " + btn.id);
    label.addEventListener("click", (e) => { e.preventDefault(); btn.focus(); });
  }

  const menu = document.createElement("ul");
  menu.className = "popup-menu";
  menu.setAttribute("role", "listbox");
  menu.hidden = true;
  wrap.appendChild(menu);

  const items = [...select.options]
    .filter((o) => o.value !== "")
    .map((o, i) => {
      const li = document.createElement("li");
      li.setAttribute("role", "option");
      li.dataset.value = o.value;
      li.innerHTML = CHECK + "<span></span>";
      li.querySelector("span").textContent = o.text;
      li.addEventListener("mouseenter", () => highlight(i));
      li.addEventListener("mousedown", (e) => e.preventDefault()); // keep focus on button
      li.addEventListener("click", () => choose(i));
      menu.appendChild(li);
      return li;
    });

  let active = -1;

  function sync() {
    const opt = select.options[select.selectedIndex];
    valueEl.textContent = opt ? opt.text : "";
    btn.classList.toggle("placeholder", !select.value);
    items.forEach((li) => li.setAttribute("aria-selected", String(li.dataset.value === select.value)));
  }
  function highlight(i) {
    active = i;
    items.forEach((li, n) => li.classList.toggle("active", n === i));
  }
  function open() {
    openPopups.forEach((p) => p.close(false));
    menu.hidden = false;
    btn.setAttribute("aria-expanded", "true");
    highlight(Math.max(0, items.findIndex((li) => li.dataset.value === select.value)));
  }
  function close(focusBtn) {
    if (menu.hidden) return;
    menu.hidden = true;
    btn.setAttribute("aria-expanded", "false");
    if (focusBtn) btn.focus();
  }
  function choose(i) {
    select.value = items[i].dataset.value;
    select.dispatchEvent(new Event("change"));
    sync();
    close(true);
  }

  btn.addEventListener("click", () => (menu.hidden ? open() : close(true)));
  btn.addEventListener("keydown", (e) => {
    if (menu.hidden) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) { e.preventDefault(); open(); }
      return;
    }
    if (e.key === "ArrowDown") { e.preventDefault(); highlight((active + 1) % items.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); highlight((active - 1 + items.length) % items.length); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choose(active); }
    else if (e.key === "Escape") { e.preventDefault(); close(true); }
    else if (e.key === "Tab") { close(false); }
  });
  document.addEventListener("mousedown", (e) => { if (!wrap.contains(e.target)) close(false); });

  sync();
  const api = { sync, close };
  openPopups.push(api);
  return api;
}

const popups = [enhanceSelect(districtSelect), enhanceSelect(typeSelect)];

// Stepper buttons next to the hours field.
document.getElementById("step-up").addEventListener("click", () => { hoursInput.stepUp(); hoursInput.focus(); });
document.getElementById("step-down").addEventListener("click", () => { hoursInput.stepDown(); hoursInput.focus(); });

// ---------- Notification ----------
const toast = document.getElementById("toast");
const toastText = document.getElementById("toast-text");
let toastTimer;
function showToast(text, kind) {
  toastText.textContent = text;
  toast.className = "toast show " + (kind || "");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3200);
}

function showMsg(text, kind) {
  formMsg.textContent = text;
  formMsg.className = "msg " + (kind || "");
}

// ---------- Loading data ----------
function showLoading() {
  listState.textContent = "";
  listEl.innerHTML = "";
  for (let i = 0; i < 3; i++) {
    listEl.innerHTML +=
      '<li class="row skeleton"><div class="icon"></div>' +
      '<div class="info"><div class="sk w60"></div><div class="sk w35"></div></div></li>';
  }
}

function showError(text) {
  listEl.innerHTML = "";
  listState.className = "state error";
  listState.textContent = text;
  const retry = document.createElement("button");
  retry.className = "btn-small";
  retry.textContent = "Try again";
  retry.addEventListener("click", loadOutages);
  listState.appendChild(document.createElement("br"));
  listState.appendChild(retry);
}

async function loadOutages() {
  showLoading();
  if (!db) {
    showError("Database is not connected (add the Supabase URL and key in app.js).");
    return;
  }
  const { data, error } = await db
    .from("outages")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    showError("Could not load reports: " + error.message);
    return;
  }
  allOutages = data;
  render();
}

// ---------- Drawing ----------
function render() {
  renderStats();
  renderTotals();
  renderList();
}

function renderStats() {
  const totals = totalsByDistrict(allOutages);
  const hours = totals.reduce((sum, t) => sum + t.hours, 0);
  const urgentOpen = allOutages.filter((o) => isUrgent(o) && !o.fixed_at).length;
  document.getElementById("stat-hours").textContent = hours + " h";
  const urgentEl = document.getElementById("stat-urgent");
  urgentEl.textContent = urgentOpen;
  urgentEl.classList.toggle("red", urgentOpen > 0);
  document.getElementById("stat-worst").textContent = totals.length ? totals[0].district : "—";
}

function renderTotals() {
  totalsEl.innerHTML = "";
  const totals = totalsByDistrict(allOutages); // worst first
  if (totals.length === 0) {
    totalsEl.innerHTML = '<p class="empty-text">No data yet.</p>';
    return;
  }
  const max = totals[0].hours || 1;
  totals.forEach((t, i) => {
    const row = document.createElement("div");
    row.className = "bar-row" + (i === 0 ? " worst" : "");
    row.innerHTML =
      '<span class="bar-name"></span>' +
      '<span class="bar-track"><span class="bar-fill"></span></span>' +
      '<span class="bar-hours"></span>';
    row.querySelector(".bar-name").textContent = t.district;
    if (i === 0) row.querySelector(".bar-name").insertAdjacentHTML("beforeend", '<span class="tag">Worst</span>');
    row.querySelector(".bar-fill").style.width = Math.max(2, (t.hours / max) * 100) + "%";
    row.querySelector(".bar-hours").textContent = t.hours + " h";
    totalsEl.appendChild(row);
  });
}

function renderList() {
  listEl.innerHTML = "";
  listState.className = "state";
  listState.textContent = "";

  if (allOutages.length === 0) {
    listState.textContent = "No reports yet. Add the first one with the form.";
    return;
  }
  const shown = allOutages.filter((o) =>
    filter === "all" ? true : filter === "fixed" ? !!o.fixed_at : !o.fixed_at
  );
  if (shown.length === 0) {
    listState.textContent = filter === "fixed" ? "Nothing fixed yet." : "Everything is fixed.";
    return;
  }

  for (const o of shown) {
    const urgent = isUrgent(o);
    const li = document.createElement("li");
    li.className = "row" + (o.fixed_at ? " fixed" : urgent ? " urgent" : "");

    const icon = document.createElement("div");
    icon.className = "icon";
    icon.innerHTML = ICONS[o.type] || "";
    li.appendChild(icon);

    const info = document.createElement("div");
    info.className = "info";
    info.innerHTML = '<div class="row-title"></div><div class="row-sub"></div>';
    info.querySelector(".row-title").textContent = o.district;
    info.querySelector(".row-sub").textContent =
      o.type + " · " + Number(o.hours) + " h · Reported " + formatFixedTime(o.created_at);
    li.appendChild(info);

    const right = document.createElement("div");
    right.className = "right";

    const status = document.createElement("span");
    status.className = "pill " + (urgent ? "urgent" : "normal");
    status.textContent = statusLabel(o);
    right.appendChild(status);

    // Special rule: button Fixed, then show the time it was fixed.
    if (o.fixed_at) {
      const fixed = document.createElement("span");
      fixed.className = "pill fixed";
      fixed.textContent = "Fixed " + formatFixedTime(o.fixed_at);
      right.appendChild(fixed);
    } else {
      const btn = document.createElement("button");
      btn.className = "btn-small";
      btn.textContent = "Fixed";
      btn.addEventListener("click", () => markFixed(o.id, btn));
      right.appendChild(btn);
    }

    li.appendChild(right);
    listEl.appendChild(li);
  }
}

// Segmented control: All / Open / Fixed.
document.querySelectorAll(".segmented button").forEach((b) => {
  b.addEventListener("click", () => {
    document.querySelectorAll(".segmented button").forEach((x) => x.classList.toggle("on", x === b));
    filter = b.dataset.filter;
    renderList();
  });
});

// ---------- Actions ----------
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
    showToast("Could not mark as fixed: " + error.message, "error");
    return;
  }
  showToast("Marked as fixed at " + formatFixedTime(new Date().toISOString()));
  loadOutages();
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const outage = {
    district: districtSelect.value,
    type: typeSelect.value,
    hours: hoursInput.value,
  };

  const problem = validateOutage(outage);
  if (problem) {
    showMsg(problem, "error");
    return;
  }
  if (!db) {
    showMsg("Database is not connected yet.", "error");
    return;
  }

  submitBtn.disabled = true;
  showMsg("Saving…");
  const { error } = await db.from("outages").insert({
    district: outage.district,
    type: outage.type,
    hours: Number(outage.hours),
  });
  submitBtn.disabled = false;

  if (error) {
    showMsg("Error: " + error.message, "error");
    showToast("Not saved: " + error.message, "error");
    return;
  }
  showMsg("Saved. Status: " + statusLabel(outage), "success");
  showToast(outage.district + " · " + outage.type + " — " + statusLabel(outage));
  form.reset();
  popups.forEach((p) => p.sync());
  loadOutages();
});

// ---------- Menu bar clock ----------
function tick() {
  document.getElementById("clock").textContent = new Date().toLocaleString("en-GB", {
    weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
  });
}
tick();
setInterval(tick, 30000);

loadOutages();
