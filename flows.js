// ===== Rhythm Haven flows =====
// Plans, checkout, e-receipts, loyalty points, staff desk, reports, artist studio,
// Year Wrapped, accessibility and privacy settings.
// It relies on the helpers in pages.js (readDemoValue, writeDemoValue, getPlanState, formatDate...).
// All data is fake and kept in this browser only (localStorage / sessionStorage).
(function () {
  "use strict";

  const $ = id => document.getElementById(id);
  const money = n => "RM " + Number(n).toLocaleString("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const round2 = n => Math.round(n * 100) / 100;
  const number = n => Number(n).toLocaleString("en-MY");
  // Escape text before putting it into innerHTML (stops typed text being treated as HTML).
  const esc = text => String(text).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const KEY = {
    points: "rhythm-haven-points",
    receipts: "rhythm-haven-receipts",
    payments: "rhythm-haven-payments",
    releases: "rhythm-haven-releases",
    requests: "rhythm-haven-privilege-requests",
    count: "rhythm-haven-ereceipt-count",
    seq: "rhythm-haven-receipt-seq",
    selection: "rhythm-haven-selection",
    prefs: "rhythm-haven-prefs",
    minutes: "rhythm-haven-listen-minutes",
    trialUsed: "rhythm-haven-trial-used"
  };

  // ---------- storage helpers ----------
  function loadList(key, seedValue) {
    const raw = readDemoValue(key, "");
    if (!raw) {
      writeDemoValue(key, JSON.stringify(seedValue));
      return JSON.parse(JSON.stringify(seedValue));
    }
    try { return JSON.parse(raw); } catch (error) { return JSON.parse(JSON.stringify(seedValue)); }
  }
  function saveList(key, list) { writeDemoValue(key, JSON.stringify(list)); }
  function getObject(key) {
    try { return JSON.parse(readDemoValue(key, "{}")); } catch (error) { return {}; }
  }
  function getPoints() { return Number(readDemoValue(KEY.points, "520")); }
  function setPoints(value) { writeDemoValue(KEY.points, String(Math.max(0, Math.round(value)))); }
  function addDays(date, days) { const d = new Date(date); d.setDate(d.getDate() + days); return d; }
  function addMonths(date, months) { const d = new Date(date); d.setMonth(d.getMonth() + months); return d; }

  // ---------- sample data (assumptions for the assignment) ----------
  const PLAN_TYPES = [
    { id: "individual", label: "Individual", price: 14.90, note: "1 listener" },
    { id: "student", label: "Student", price: 7.90, note: "Valid student ID" },
    { id: "senior", label: "Senior (60+)", price: 9.90, note: "Age 60 and above" },
    { id: "duo", label: "Duo", price: 19.90, note: "2 listeners" },
    { id: "family", label: "Family", price: 24.90, note: "Up to 5 listeners" }
  ];
  const RESIDENT_DISCOUNT = 0.10; // Malaysian residents get 10% off
  const LEVELS = [
    { name: "Bronze", min: 0, off: 0 },
    { name: "Silver", min: 500, off: 0.05 },
    { name: "Gold", min: 1000, off: 0.10 }
  ];
  function levelFor(points) {
    let level = LEVELS[0];
    LEVELS.forEach(item => { if (points >= item.min) level = item; });
    return level;
  }
  function planType(id) { return PLAN_TYPES.find(item => item.id === id) || PLAN_TYPES[0]; }

  // Works out the monthly price: plan price, minus resident and loyalty-level discounts,
  // minus any points redeemed (500 points = RM 5 off, 1000 points = a free month).
  function calcPrice(typeId, resident, redeem) {
    const type = planType(typeId);
    const level = levelFor(getPoints());
    const base = type.price;
    const residentOff = resident ? round2(base * RESIDENT_DISCOUNT) : 0;
    const levelOff = round2(base * level.off);
    const subtotal = round2(base - residentOff - levelOff);
    let redeemOff = 0;
    let pointsUsed = 0;
    if (redeem === 500 && getPoints() >= 500) { redeemOff = Math.min(5, subtotal); pointsUsed = 500; }
    if (redeem === 1000 && getPoints() >= 1000) { redeemOff = subtotal; pointsUsed = 1000; }
    const total = round2(subtotal - redeemOff);
    return { type, level, base, residentOff, levelOff, subtotal, redeemOff, pointsUsed, total, earned: Math.floor(total) };
  }

  const SEED_REQUESTS = [
    { id: "PR-101", user: "Daniel Lim", role: "Normal User", info: "Email verification and age confirmation", submitted: "1 Dec 2026", status: "Pending", self: false },
    { id: "PR-102", user: "Maya Kecil", role: "Artist", info: "Identity check (stage name). Proof of ownership: distributor profile link", submitted: "2 Dec 2026", status: "Pending", self: false },
    { id: "PR-103", user: "Studio Awan Records", role: "Labelling Company", info: "Company registration certificate; list of 4 signed artists", submitted: "3 Dec 2026", status: "Pending", self: false }
  ];
  const SEED_RELEASES = [
    { id: "RL-201", title: "Ruang Kecil", artist: "Maya Kecil", type: "Single", detail: "3:42", genre: "Indie", status: "In review", source: "Artist" },
    { id: "RL-202", title: "Hujan di Kota", artist: "Rafiq Iskandar", type: "EP", detail: "4 tracks", genre: "Malay pop", status: "In review", source: "Artist" },
    { id: "RL-203", title: "Paper Moons", artist: "Soft Focus", type: "Single", detail: "3:18", genre: "Alternative", status: "In review", source: "Artist" }
  ];
  const SEED_PAYMENTS = [
    { id: "PAY-301", member: "Nur Aina", email: "aina.demo@example.com", planLabel: "Premium Individual", base: 14.90, residentOff: 1.49, levelOff: 0, redeemOff: 0, pointsUsed: 0, total: 13.41, method: "Bank transfer", submitted: "3 Dec 2026", status: "Pending", self: false },
    { id: "PAY-302", member: "Daniel Lim", email: "daniel.demo@example.com", planLabel: "Premium Student", base: 7.90, residentOff: 0.79, levelOff: 0, redeemOff: 0, pointsUsed: 0, total: 7.11, method: "Bank transfer", submitted: "4 Dec 2026", status: "Pending", self: false },
    { id: "PAY-303", member: "Farah N.", email: "farah.demo@example.com", planLabel: "Premium Family", base: 24.90, residentOff: 2.49, levelOff: 0, redeemOff: 0, pointsUsed: 0, total: 22.41, method: "Bank transfer", submitted: "4 Dec 2026", status: "Pending", self: false }
  ];

  // ---------- staff session (simulated login, cleared when the tab closes) ----------
  function getStaff() {
    try { return JSON.parse(sessionStorage.getItem("rhythm-haven-staff") || "null"); } catch (error) { return null; }
  }
  function setStaff(value) {
    try { sessionStorage.setItem("rhythm-haven-staff", JSON.stringify(value)); return true; } catch (error) { return false; }
  }
  function clearStaff() { try { sessionStorage.removeItem("rhythm-haven-staff"); } catch (error) { /* ignore */ } }

  // Pages marked data-requires="staff" or "manager" send visitors to the staff login first.
  const requires = document.body.dataset.requires;
  if (requires) {
    const staff = getStaff();
    if (!staff) {
      window.location.replace("./logstaff.html");
      return;
    }
    if (requires === "manager" && staff.role !== "Manager") {
      if ($("gated")) $("gated").hidden = true;
      if ($("denied")) $("denied").hidden = false;
    }
  }
  document.querySelectorAll("[data-staff-signout]").forEach(link => link.addEventListener("click", clearStaff));
  document.querySelectorAll("[data-signout]").forEach(link => link.addEventListener("click", () => removeDemoValue("rhythm-haven-user")));
  document.querySelectorAll("[data-staff-name]").forEach(el => { const s = getStaff(); if (s) el.textContent = s.name; });

  // ---------- accessible tabs ----------
  function initTabs(root) {
    const tabs = Array.from(root.querySelectorAll('[role="tab"]'));
    function select(tab, focus) {
      tabs.forEach(item => {
        const on = item === tab;
        item.setAttribute("aria-selected", String(on));
        item.tabIndex = on ? 0 : -1;
        $(item.getAttribute("aria-controls")).hidden = !on;
      });
      if (focus) tab.focus();
      try { history.replaceState(null, "", "#" + tab.id.replace("tab-", "")); } catch (error) { /* ignore */ }
    }
    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => select(tab, false));
      tab.addEventListener("keydown", event => {
        let next = null;
        if (event.key === "ArrowRight") next = tabs[(index + 1) % tabs.length];
        if (event.key === "ArrowLeft") next = tabs[(index - 1 + tabs.length) % tabs.length];
        if (event.key === "Home") next = tabs[0];
        if (event.key === "End") next = tabs[tabs.length - 1];
        if (next) { event.preventDefault(); select(next, true); }
      });
    });
    const wanted = tabs.find(tab => "#" + tab.id.replace("tab-", "") === window.location.hash);
    select(wanted || tabs[0], false);
  }

  // ---------- field errors ----------
  function setError(input, message) {
    const field = input.closest(".form-field") || input.parentElement;
    let note = field.querySelector(".field-error");
    if (!note) {
      note = document.createElement("small");
      note.className = "field-error";
      note.setAttribute("role", "alert");
      field.append(note);
    }
    note.textContent = message || "";
    if (message) input.setAttribute("aria-invalid", "true"); else input.removeAttribute("aria-invalid");
    return !message;
  }

  // ---------- receipts ----------
  function makeReceiptId() {
    const seq = Number(readDemoValue(KEY.seq, "0")) + 1;
    writeDemoValue(KEY.seq, String(seq));
    const now = new Date();
    const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
    return `RH-${stamp}-${String(seq).padStart(4, "0")}`;
  }
  function bumpReceiptCount() { writeDemoValue(KEY.count, String(Number(readDemoValue(KEY.count, "0")) + 1)); }
  // Premium for one month, starting now, or from the current end date if already Premium.
  function nextPeriod() {
    const state = getPlanState();
    let start = new Date();
    if (state.plan === "Premium" && state.end && new Date(state.end) > start) start = new Date(state.end);
    return { start, end: addMonths(start, 1) };
  }
  // Records a paid receipt. If it belongs to this listener, Premium is switched on and points change.
  function issueReceipt(info, processedBy) {
    const period = info.self ? nextPeriod() : { start: new Date(), end: addMonths(new Date(), 1) };
    const receipt = {
      id: makeReceiptId(),
      issued: new Date().toISOString(),
      name: info.name, email: info.email, phone: info.phone || "",
      planLabel: info.planLabel,
      base: info.base, residentOff: info.residentOff, levelOff: info.levelOff,
      redeemOff: info.redeemOff, pointsUsed: info.pointsUsed,
      total: info.total, pointsEarned: Math.floor(info.total),
      method: info.method,
      periodStart: period.start.toISOString(), periodEnd: period.end.toISOString(),
      status: "Paid", processedBy, self: !!info.self
    };
    const receipts = loadList(KEY.receipts, []);
    receipts.unshift(receipt);
    saveList(KEY.receipts, receipts);
    bumpReceiptCount();
    if (info.self) {
      setPoints(getPoints() - info.pointsUsed + receipt.pointsEarned);
      writeDemoValue("rhythm-haven-plan", "Premium");
      writeDemoValue("rhythm-haven-plan-end", receipt.periodEnd);
      removeDemoValue("rhythm-haven-trial");
    }
    return receipt;
  }

  // =====================================================================
  // HOME PAGE: plan strip, points card, Basic vs Premium differences
  // =====================================================================
  const planStrip = $("plan-strip");
  if (planStrip) {
    const state = getPlanState();
    if (state.plan === "Premium") {
      const until = state.end ? ` until ${formatDate(state.end)}` : "";
      planStrip.innerHTML = `<p><strong>PREMIUM${state.trial ? " TRIAL" : ""}</strong> Ad-free, unlimited skips, high-quality audio and offline downloads are on${esc(until)}.</p>`;
    } else {
      planStrip.innerHTML = `<p><strong>BASIC</strong> Shuffle-only, ads between songs, <span id="skips-left">6</span> skips left this hour, no offline downloads.</p>
        <div class="ad-slot" aria-label="Advertisement placeholder"><span>AD</span> Support local music. Go ad-free with Premium.</div>
        <a class="text-link" href="./subscription.html">UPGRADE <span aria-hidden="true">↗</span></a>`;
    }
  }
  const pointsTotal = $("points-total");
  if (pointsTotal) {
    pointsTotal.textContent = number(getPoints());
    const level = $("points-level");
    if (level) level.textContent = levelFor(getPoints()).name.toUpperCase();
  }

  // =====================================================================
  // SUBSCRIPTION PAGE: compare plans, discounts, trial, continue as Basic
  // =====================================================================
  const planGroup = $("plan-type-group");
  if (planGroup) {
    const selection = Object.assign({ type: "individual", resident: true }, getObject(KEY.selection));
    planGroup.innerHTML = PLAN_TYPES.map(item => `
      <label class="choice-card">
        <input type="radio" name="plan-type" value="${item.id}" ${item.id === selection.type ? "checked" : ""} />
        <span><strong>${esc(item.label)}</strong><small>${esc(item.note)}</small><em>${money(item.price)} / month</em></span>
      </label>`).join("");
    $("resident").checked = !!selection.resident;
    const state = getPlanState();
    const trialButton = $("btn-trial");
    if (readDemoValue(KEY.trialUsed, "") === "yes") {
      trialButton.disabled = true;
      $("trial-note").textContent = "Your free trial has already been used.";
    } else if (state.plan === "Premium") {
      trialButton.disabled = true;
      $("trial-note").textContent = "You already have Premium.";
    }
    function refreshPrice() {
      const type = planGroup.querySelector("input:checked").value;
      const resident = $("resident").checked;
      writeDemoValue(KEY.selection, JSON.stringify({ type, resident }));
      const price = calcPrice(type, resident, 0);
      $("sum-plan").textContent = `Premium ${price.type.label}`;
      $("sum-base").textContent = money(price.base);
      $("sum-resident").textContent = price.residentOff ? "− " + money(price.residentOff) : "—";
      $("sum-level").textContent = price.levelOff ? "− " + money(price.levelOff) : "—";
      $("level-name").textContent = `${price.level.name} level (${Math.round(price.level.off * 100)}% off, based on your points balance)`;
      $("sum-total").textContent = money(price.total) + " / month";
    }
    planGroup.addEventListener("change", refreshPrice);
    $("resident").addEventListener("change", refreshPrice);
    refreshPrice();
    $("btn-basic").addEventListener("click", () => {
      const current = getPlanState();
      $("sub-feedback").textContent = current.plan === "Premium"
        ? `You keep Premium until ${formatDate(current.end)}. After that you return to Basic unless you renew.`
        : "You are continuing on the free Basic plan. You can upgrade at any time.";
    });
    trialButton.addEventListener("click", () => {
      if (trialButton.disabled) return;
      writeDemoValue("rhythm-haven-plan", "Premium");
      writeDemoValue("rhythm-haven-plan-end", addDays(new Date(), 7).toISOString());
      writeDemoValue("rhythm-haven-trial", "on");
      writeDemoValue(KEY.trialUsed, "yes");
      trialButton.disabled = true;
      $("trial-note").textContent = "Your free trial has already been used.";
      $("sub-feedback").textContent = "Your 7-day Premium trial has started. If you do not subscribe, you return to Basic when it ends.";
      document.body.setAttribute("data-plan", "Premium");
    });
  }

  // =====================================================================
  // CHECKOUT PAGE: billing details, payment method, points, pay
  // =====================================================================
  const checkoutForm = $("checkout-form");
  if (checkoutForm) {
    const selection = Object.assign({ type: "individual", resident: true }, getObject(KEY.selection));
    const user = getDemoUser();
    checkoutForm.elements.name.value = user.name || "";
    checkoutForm.elements.email.value = user.email || "";
    const panels = { card: $("fields-card"), fpx: $("fields-fpx"), wallet: $("fields-wallet"), transfer: $("fields-transfer") };
    const methodNames = { card: "Credit / debit card", fpx: "FPX online banking", wallet: "E-wallet", transfer: "Bank transfer (staff confirms)" };

    // Redeem options only appear when the listener has enough points.
    const redeem = $("redeem");
    redeem.innerHTML = '<option value="0">Do not redeem points</option>';
    if (getPoints() >= 500) redeem.innerHTML += '<option value="500">Use 500 points for RM 5.00 off</option>';
    if (getPoints() >= 1000) redeem.innerHTML += '<option value="1000">Use 1,000 points for a free month</option>';
    $("points-balance").textContent = number(getPoints());

    function currentMethod() { return checkoutForm.querySelector('input[name="method"]:checked').value; }
    function refreshSummary() {
      const price = calcPrice(selection.type, selection.resident, Number(redeem.value));
      $("co-plan").textContent = `Premium ${price.type.label}, 1 month`;
      $("co-base").textContent = money(price.base);
      $("co-resident").textContent = price.residentOff ? "− " + money(price.residentOff) : "—";
      $("co-level").textContent = price.levelOff ? "− " + money(price.levelOff) : "—";
      $("co-redeem").textContent = price.redeemOff ? "− " + money(price.redeemOff) : "—";
      $("co-total").textContent = money(price.total);
      const pts = `${price.earned} ${price.earned === 1 ? "point" : "points"}`;
      $("co-points").textContent = currentMethod() === "transfer"
        ? `${pts} once staff confirm your payment`
        : `${pts} on this payment`;
      return price;
    }
    function refreshMethod() {
      const method = currentMethod();
      Object.keys(panels).forEach(key => { panels[key].hidden = key !== method; });
      $("pay-button-text").textContent = method === "transfer" ? "Submit for staff confirmation" : "Pay now";
      refreshSummary();
    }
    checkoutForm.querySelectorAll('input[name="method"]').forEach(input => input.addEventListener("change", refreshMethod));
    // Clear a field's error message as soon as the listener starts fixing it.
    checkoutForm.addEventListener("input", event => {
      if (event.target.getAttribute && event.target.getAttribute("aria-invalid")) setError(event.target, "");
    });
    redeem.addEventListener("change", refreshSummary);
    refreshMethod();

    checkoutForm.addEventListener("submit", event => {
      event.preventDefault();
      const f = checkoutForm.elements;
      const method = currentMethod();
      let ok = true;
      ok = setError(f.name, f.name.value.trim().length < 2 ? "Enter the billing name (at least 2 characters)." : "") && ok;
      ok = setError(f.email, /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.value.trim()) ? "" : "Enter a valid email address, for example you@example.com.") && ok;
      ok = setError(f.phone, /^(60|0)1\d{8,9}$/.test(f.phone.value.replace(/\D/g, "")) ? "" : "Enter a Malaysian mobile number, for example 012-345 6789.") && ok;
      if (method === "card") {
        ok = setError(f["card-number"], f["card-number"].value.replace(/\D/g, "").length === 16 ? "" : "Card numbers have 16 digits. Demo only: use any 16 digits.") && ok;
        const expiry = f["card-expiry"].value.trim().match(/^(0[1-9]|1[0-2])\s*\/\s*(\d{2})$/);
        const expired = expiry && new Date(2000 + Number(expiry[2]), Number(expiry[1]), 0, 23, 59) < new Date();
        ok = setError(f["card-expiry"], !expiry ? "Use the format MM/YY." : expired ? "This card has expired." : "") && ok;
        ok = setError(f["card-cvc"], /^\d{3}$/.test(f["card-cvc"].value.trim()) ? "" : "The security code has 3 digits.") && ok;
      }
      if (method === "fpx") ok = setError(f["fpx-bank"], f["fpx-bank"].value ? "" : "Choose your bank.") && ok;
      if (method === "wallet") ok = setError(f["wallet-brand"], f["wallet-brand"].value ? "" : "Choose your e-wallet.") && ok;
      if (!ok) {
        const firstBad = checkoutForm.querySelector('[aria-invalid="true"]');
        if (firstBad) firstBad.focus();
        $("checkout-message").textContent = "Please fix the highlighted fields.";
        return;
      }
      $("checkout-message").textContent = "";
      const price = refreshSummary();
      const info = {
        name: f.name.value.trim(), email: f.email.value.trim(), phone: f.phone.value.trim(),
        planLabel: `Premium ${price.type.label}`,
        base: price.base, residentOff: price.residentOff, levelOff: price.levelOff,
        redeemOff: price.redeemOff, pointsUsed: price.pointsUsed, total: price.total,
        method: methodNames[method], self: true
      };
      // Card details are checked above but never saved anywhere.
      f["card-number"].value = ""; f["card-cvc"].value = ""; f["card-expiry"].value = "";
      if (method === "transfer") {
        const payments = loadList(KEY.payments, SEED_PAYMENTS);
        const payment = Object.assign({ id: "PAY-" + (300 + payments.length + 1), member: info.name, submitted: formatDate(new Date().toISOString()), status: "Pending" }, info);
        payments.unshift(payment);
        saveList(KEY.payments, payments);
        window.location.href = `./receipt.html?pay=${encodeURIComponent(payment.id)}`;
      } else {
        const receipt = issueReceipt(info, "System (online payment)");
        window.location.href = `./receipt.html?id=${encodeURIComponent(receipt.id)}`;
      }
    });
  }

  // =====================================================================
  // RECEIPT PAGE: paperless e-receipt
  // =====================================================================
  const receiptBox = $("receipt-box");
  if (receiptBox) {
    const params = new URLSearchParams(window.location.search);
    const receipt = loadList(KEY.receipts, []).find(item => item.id === params.get("id"));
    const pending = !receipt && loadList(KEY.payments, SEED_PAYMENTS).find(item => item.id === params.get("pay"));
    const row = (label, value) => `<tr><th scope="row">${esc(label)}</th><td>${value}</td></tr>`;
    if (receipt) {
      receiptBox.innerHTML = `
        <p class="eyebrow">PAPERLESS E-RECEIPT / ${esc(receipt.status.toUpperCase())}</p>
        <h1>Thank you, ${esc(receipt.name.split(" ")[0])}.</h1>
        <table class="receipt-table"><tbody>
          ${row("Receipt number", esc(receipt.id))}
          ${row("Date issued", esc(formatDate(receipt.issued)))}
          ${row("Billing name", esc(receipt.name))}
          ${row("Email", esc(receipt.email))}
          ${receipt.phone ? row("Contact number", esc(receipt.phone)) : ""}
          ${row("Plan", esc(receipt.planLabel) + ", 1 month")}
          ${row("Paid period", esc(formatDate(receipt.periodStart)) + " to " + esc(formatDate(receipt.periodEnd)))}
          ${row("Plan price", money(receipt.base))}
          ${receipt.residentOff ? row("Resident discount", "− " + money(receipt.residentOff)) : ""}
          ${receipt.levelOff ? row("Loyalty level discount", "− " + money(receipt.levelOff)) : ""}
          ${receipt.redeemOff ? row("Points redeemed (" + number(receipt.pointsUsed) + ")", "− " + money(receipt.redeemOff)) : ""}
          ${row("Total paid", "<strong>" + money(receipt.total) + "</strong>")}
          ${row("Payment method", esc(receipt.method))}
          ${row("Processed by", esc(receipt.processedBy))}
          ${row("Loyalty points earned", "+" + number(receipt.pointsEarned))}
        </tbody></table>
        <p class="prototype-note">${receipt.self ? "Premium is now active on this account. " : ""}This e-receipt replaces a printed slip, so no paper is used. Prototype data only; no real payment was made.</p>`;
      $("receipt-actions").hidden = false;
    } else if (pending) {
      receiptBox.innerHTML = `
        <p class="eyebrow">PAYMENT SUBMITTED / AWAITING STAFF</p>
        <h1>We have your payment details.</h1>
        <p class="simple-copy">Reference <strong>${esc(pending.id)}</strong> for ${esc(pending.planLabel)} (${money(pending.total)}) is waiting for an RH staff member to confirm it. Your e-receipt is generated and Premium starts as soon as it is confirmed.</p>
        <p class="prototype-note">To demo this, sign in as staff and open the Payments tab.</p>`;
      $("receipt-actions").hidden = true;
    } else {
      receiptBox.innerHTML = '<p class="eyebrow">E-RECEIPT</p><h1>Receipt not found.</h1><p class="simple-copy">This receipt is not saved in this browser. Receipts are listed in your profile.</p>';
      $("receipt-actions").hidden = true;
    }
    if ($("btn-email") && receipt) {
      $("btn-email").addEventListener("click", () => {
        $("receipt-feedback").textContent = `A copy of ${receipt.id} was sent to ${receipt.email} (simulated, no email is really sent).`;
      });
    }
    if ($("btn-print")) $("btn-print").addEventListener("click", () => window.print());
  }

  // =====================================================================
  // STAFF LOGIN
  // =====================================================================
  const staffForm = $("staff-form");
  if (staffForm) {
    if (getStaff()) $("staff-message").innerHTML = 'You are already signed in. <a href="./staff.html">Open the staff desk</a>';
    staffForm.addEventListener("submit", event => {
      event.preventDefault();
      const id = staffForm.elements.staffid.value.trim();
      const role = staffForm.elements.role.value;
      const name = id.includes("@") ? id.split("@")[0] : id;
      setStaff({ name: name.charAt(0).toUpperCase() + name.slice(1), role });
      window.location.href = role === "Manager" ? "./reports.html" : "./staff.html";
    });
  }

  // =====================================================================
  // STAFF DESK
  // =====================================================================
  const staffDesk = $("staff-tabs");
  if (staffDesk) {
    initTabs(staffDesk);
    const staff = getStaff() || { name: "Staff", role: "Staff" };
    const managerLink = $("nav-reports");
    if (managerLink && staff.role !== "Manager") managerLink.hidden = true;

    function renderOverview() {
      const requests = loadList(KEY.requests, SEED_REQUESTS);
      const payments = loadList(KEY.payments, SEED_PAYMENTS);
      const releases = loadList(KEY.releases, SEED_RELEASES);
      $("st-priv").textContent = requests.filter(item => item.status === "Pending").length;
      $("st-pay").textContent = payments.filter(item => item.status === "Pending").length;
      $("st-rel").textContent = releases.filter(item => item.status === "In review").length;
      $("st-receipts").textContent = number(612 + Number(readDemoValue(KEY.count, "0")));
    }

    // ----- Add music information -----
    function renderCatalogue() {
      const releases = loadList(KEY.releases, SEED_RELEASES).filter(item => item.status === "Published");
      $("catalogue-body").innerHTML = releases.length
        ? releases.map(item => `<tr><td><strong>${esc(item.title)}</strong><small>${esc(item.type)} · ${esc(item.detail)}</small></td><td>${esc(item.artist)}</td><td>${esc(item.genre)}</td><td><span class="status-tag status-approved">Published</span></td></tr>`).join("")
        : '<tr><td colspan="4" class="empty-row">Nothing added yet. Use the form above.</td></tr>';
    }
    const musicForm = $("music-form");
    const coverFile = $("cover-file");
    coverFile.addEventListener("change", () => {
      const file = coverFile.files[0];
      const preview = $("cover-preview");
      if (file && file.type.startsWith("image/")) { preview.src = URL.createObjectURL(file); preview.hidden = false; }
      else preview.hidden = true;
    });
    musicForm.addEventListener("submit", event => {
      event.preventDefault();
      const f = musicForm.elements;
      const releases = loadList(KEY.releases, SEED_RELEASES);
      releases.unshift({
        id: "RL-" + (200 + releases.length + 1), title: f.track.value.trim(), artist: f.artist.value.trim(),
        type: f.album.value.trim() ? "Album track" : "Single", detail: f.album.value.trim() || f.language.value,
        genre: f.genre.value, status: "Published", source: "Staff", lyrics: f.lyrics.value.trim() ? "yes" : "no"
      });
      saveList(KEY.releases, releases);
      $("music-feedback").textContent = `"${f.track.value.trim()}" by ${f.artist.value.trim()} was added to the catalogue.`;
      musicForm.reset();
      $("cover-preview").hidden = true;
      renderCatalogue(); renderReleases(); renderOverview();
    });

    // ----- Verify user privileges -----
    function renderRequests() {
      const requests = loadList(KEY.requests, SEED_REQUESTS);
      $("priv-body").innerHTML = requests.map(item => {
        const decided = item.status !== "Pending";
        const tag = item.status === "Approved" ? "status-approved" : item.status === "Rejected" ? "status-changes" : "status-pending";
        return `<tr>
          <td><strong>${esc(item.user)}</strong><small>${esc(item.submitted)}</small></td>
          <td>${esc(item.role)}</td>
          <td class="info-cell">${esc(item.info)}</td>
          <td><span class="status-tag ${tag}">${esc(item.status)}</span>${item.reason ? `<small>Reason: ${esc(item.reason)}</small>` : ""}</td>
          <td class="action-cell">${decided ? "" : `
            <button type="button" class="mini-button" data-priv="approve" data-id="${esc(item.id)}">Approve</button>
            <label class="reason"><span class="visually-hidden">Reason for rejecting ${esc(item.user)}</span><input type="text" placeholder="Reason to reject" data-reason="${esc(item.id)}" /></label>
            <button type="button" class="quiet-button" data-priv="reject" data-id="${esc(item.id)}">Reject</button>`}</td>
        </tr>`;
      }).join("");
    }
    $("priv-body").addEventListener("click", event => {
      const button = event.target.closest("[data-priv]");
      if (!button) return;
      const requests = loadList(KEY.requests, SEED_REQUESTS);
      const item = requests.find(entry => entry.id === button.dataset.id);
      const feedback = $("priv-feedback");
      if (button.dataset.priv === "reject") {
        const reasonInput = $("priv-body").querySelector(`[data-reason="${button.dataset.id}"]`);
        if (!reasonInput.value.trim()) {
          feedback.textContent = `Add a reason before rejecting ${item.user}.`;
          reasonInput.focus();
          return;
        }
        item.status = "Rejected"; item.reason = reasonInput.value.trim();
      } else {
        item.status = "Approved";
      }
      saveList(KEY.requests, requests);
      feedback.textContent = `${item.user}: ${item.role} request ${item.status.toLowerCase()}.`;
      renderRequests(); renderOverview();
    });

    // ----- Process payment, generate e-receipt and loyalty points -----
    function renderPayments() {
      const payments = loadList(KEY.payments, SEED_PAYMENTS);
      $("pay-body").innerHTML = payments.map(item => {
        const tag = item.status === "Pending" ? "status-pending" : "status-approved";
        return `<tr>
          <td><strong>${esc(item.member)}</strong><small>${esc(item.email)}</small></td>
          <td>${esc(item.planLabel)}</td><td>${money(item.total)}</td><td>${esc(item.method)}</td>
          <td><span class="status-tag ${tag}">${esc(item.status)}</span></td>
          <td class="action-cell">${item.status === "Pending"
            ? `<button type="button" class="mini-button" data-pay="${esc(item.id)}">Process payment</button>`
            : (item.receiptId ? `<a class="text-link" href="./receipt.html?id=${encodeURIComponent(item.receiptId)}">View e-receipt <span aria-hidden="true">↗</span></a>` : "")}</td>
        </tr>`;
      }).join("");
      const receipts = loadList(KEY.receipts, []).slice(0, 6);
      $("receipt-log").innerHTML = receipts.length
        ? receipts.map(item => `<tr><td>${esc(item.id)}</td><td>${esc(item.name)}</td><td>${money(item.total)}</td><td>+${item.pointsEarned}</td><td>${esc(item.processedBy)}</td></tr>`).join("")
        : '<tr><td colspan="5" class="empty-row">No receipts yet.</td></tr>';
    }
    $("pay-body").addEventListener("click", event => {
      const button = event.target.closest("[data-pay]");
      if (!button) return;
      const payments = loadList(KEY.payments, SEED_PAYMENTS);
      const item = payments.find(entry => entry.id === button.dataset.pay);
      const receipt = issueReceipt({
        name: item.member, email: item.email, phone: item.phone || "", planLabel: item.planLabel,
        base: item.base, residentOff: item.residentOff, levelOff: item.levelOff,
        redeemOff: item.redeemOff, pointsUsed: item.pointsUsed, total: item.total, method: item.method, self: !!item.self
      }, `Staff: ${staff.name}`);
      item.status = "Processed"; item.receiptId = receipt.id;
      saveList(KEY.payments, payments);
      $("pay-feedback").innerHTML = `Payment ${esc(item.id)} processed. E-receipt ${esc(receipt.id)} generated and ${receipt.pointsEarned} loyalty points awarded to ${esc(item.member)}. ${item.self ? "Premium is now active for that member." : ""}`;
      renderPayments(); renderOverview();
    });

    // ----- Release review -----
    function renderReleases() {
      const releases = loadList(KEY.releases, SEED_RELEASES);
      $("rel-body").innerHTML = releases.map(item => {
        const tag = item.status === "Published" ? "status-approved" : item.status === "Changes requested" ? "status-changes" : "status-pending";
        return `<tr>
          <td><strong>${esc(item.title)}</strong><small>${esc(item.type)} · ${esc(item.detail)}</small></td>
          <td>${esc(item.artist)}</td><td>${esc(item.genre)}</td>
          <td><span class="status-tag ${tag}">${esc(item.status)}</span></td>
          <td class="action-cell">${item.status === "In review"
            ? `<button type="button" class="mini-button" data-rel="approve" data-id="${esc(item.id)}">Approve</button><button type="button" class="quiet-button" data-rel="changes" data-id="${esc(item.id)}">Request changes</button>` : ""}</td>
        </tr>`;
      }).join("");
    }
    $("rel-body").addEventListener("click", event => {
      const button = event.target.closest("[data-rel]");
      if (!button) return;
      const releases = loadList(KEY.releases, SEED_RELEASES);
      const item = releases.find(entry => entry.id === button.dataset.id);
      item.status = button.dataset.rel === "approve" ? "Published" : "Changes requested";
      saveList(KEY.releases, releases);
      $("rel-feedback").textContent = `${item.title}: ${item.status.toLowerCase()}.`;
      renderReleases(); renderCatalogue(); renderOverview();
    });

    // ----- Member snapshot (visual only) -----
    document.querySelectorAll("[data-demo-plan]").forEach(button => {
      button.addEventListener("click", () => {
        const row = button.closest(".member-row");
        const currentPlan = row.querySelector(".member-plan");
        const nextPlan = currentPlan.textContent.trim() === "Premium" ? "Basic" : "Premium";
        currentPlan.textContent = nextPlan;
        button.textContent = `Change to ${nextPlan === "Premium" ? "Basic" : "Premium"}`;
      });
    });

    renderOverview(); renderCatalogue(); renderRequests(); renderPayments(); renderReleases();
  }

  // =====================================================================
  // MANAGER REPORTS
  // =====================================================================
  const reportRoot = $("report-root");
  if (reportRoot && !(requires === "manager" && (getStaff() || {}).role !== "Manager")) {
    const SONGS = [["Jalan Pulang", "Noh Salleh", 48200], ["Blue Hour", "Luna Lee", 41900], ["Sinaran", "Midnight Fusic", 37450], ["City Lights", "Dabin", 33010], ["Bunga di Tepi Jalan", "Aisha Retno", 29880]];
    const ALBUMS = [["Malam Panjang", "Noh Salleh", 61300], ["Neon Hours", "Luna Lee", 55840], ["Ruang Kecil EP", "Maya Kecil", 30115], ["Cuaca Hujan", "Midnight Fusic", 27990], ["Concrete Bloom", "Dabin", 24310]];
    const ARTISTS = [["Noh Salleh", "Artist", 88400, 12310], ["Luna Lee", "Artist", 74250, 10880], ["Midnight Fusic", "Artist", 51200, 7640], ["Dabin", "Artist", 46800, 6310], ["Aisha Retno", "Artist", 39970, 5920]];
    const HOURS = {
      Week: [["Malay", 920], ["Indie", 760], ["K-pop", 640], ["Hip-hop", 410], ["Classical", 180]],
      Month: [["Malay", 3960], ["Indie", 3270], ["K-pop", 2750], ["Hip-hop", 1760], ["Classical", 780]],
      Year: [["Malay", 47900], ["Indie", 39500], ["K-pop", 33200], ["Hip-hop", 21300], ["Classical", 9400]]
    };
    const REVENUE = [["Jul", 1480], ["Aug", 1630], ["Sep", 1710], ["Oct", 1875], ["Nov", 2060]];
    const ACCOUNTS = [["Noh Salleh", "Artist", 14, "Published"], ["Luna Lee", "Artist", 9, "Published"], ["Maya Kecil", "Artist", 3, "1 in review"], ["Rafiq Iskandar", "Artist", 4, "1 in review"], ["Studio Awan Records", "Labelling Company", 26, "4 artists signed"]];
    const PAYOUTS = [["Independent artists", 214500, 2145.00], ["Label-signed artists", 301200, 3012.00]];

    const bars = (target, items, unit) => {
      const max = Math.max(...items.map(item => item[1]));
      $(target).innerHTML = items.map(item => `<li><span class="bar-label">${esc(item[0])}</span><span class="bar-track"><span class="bar-fill" style="width:${Math.round(item[1] / max * 100)}%"></span></span><span class="bar-value">${number(item[1])}${unit}</span></li>`).join("");
    };
    // Counts are the sample base plus whatever happened in this browser during the demo.
    const receipts = loadList(KEY.receipts, []);
    const protoRevenue = round2(receipts.reduce((sum, item) => sum + item.total, 0));
    const premiumNow = 184 + receipts.filter(item => item.self).length;
    const listeners = 1248;
    $("rp-free").textContent = number(listeners - premiumNow);
    $("rp-premium").textContent = number(premiumNow);
    $("rp-revenue").textContent = money(1260 + protoRevenue);
    $("rp-streams").textContent = number(515700 + Math.round(Number(readDemoValue(KEY.minutes, "0")) / 3));

    $("songs-body").innerHTML = SONGS.map((item, i) => `<tr><td>${i + 1}</td><td>${esc(item[0])}</td><td>${esc(item[1])}</td><td>${number(item[2])}</td></tr>`).join("");
    $("albums-body").innerHTML = ALBUMS.map((item, i) => `<tr><td>${i + 1}</td><td>${esc(item[0])}</td><td>${esc(item[1])}</td><td>${number(item[2])}</td></tr>`).join("");
    $("artists-body").innerHTML = ARTISTS.map((item, i) => `<tr><td>${i + 1}</td><td>${esc(item[0])}</td><td>${number(item[2])}</td><td>${number(item[3])}</td></tr>`).join("");
    bars("revenue-bars", REVENUE.concat([["Dec (so far)", Math.round(1260 + protoRevenue)]]), "");
    const period = $("rep-period");
    function renderHours() { bars("hours-bars", HOURS[period.value], " h"); $("hours-caption").textContent = `Listening hours by genre, ${period.value.toLowerCase()} (sample data).`; }
    period.addEventListener("change", renderHours);
    renderHours();

    $("accounts-body").innerHTML = ACCOUNTS.map(item => `<tr><td>${esc(item[0])}</td><td>${esc(item[1])}</td><td>${item[2]}</td><td>${esc(item[3])}</td></tr>`).join("");
    const releases = loadList(KEY.releases, SEED_RELEASES);
    $("content-body").innerHTML = releases.map(item => `<tr><td>${esc(item.title)}</td><td>${esc(item.artist)}</td><td>${esc(item.type)}</td><td>${esc(item.status)}</td></tr>`).join("");

    // Sustainability indicators
    const ereceipts = 612 + Number(readDemoValue(KEY.count, "0"));
    $("sus-receipts").textContent = number(ereceipts);
    $("sus-paper").textContent = number(ereceipts);
    let saverOn = false;
    try { saverOn = localStorage.getItem("rhythm-haven-data-saver") === "on"; } catch (error) { /* ignore */ }
    $("sus-saver").textContent = saverOn ? "37% of sessions (data saver is ON in this browser)" : "37% of sessions (data saver is OFF in this browser)";
    $("payout-body").innerHTML = PAYOUTS.map(item => `<tr><td>${esc(item[0])}</td><td>${number(item[1])}</td><td>${money(item[2])}</td><td>${money(item[2] / item[1] * 1000)}</td></tr>`).join("");
    $("btn-report-print").addEventListener("click", () => window.print());
  }

  // =====================================================================
  // ARTIST / LABEL STUDIO
  // =====================================================================
  const artistRoot = $("artist-root");
  if (artistRoot) {
    const requests = () => loadList(KEY.requests, SEED_REQUESTS);
    const mine = () => requests().find(item => item.self);
    const user = getDemoUser();
    function renderStudio() {
      const request = mine();
      const status = $("role-status");
      const requestPanel = $("request-panel");
      const studio = $("studio");
      studio.hidden = true;
      requestPanel.hidden = false;
      if (!request) {
        status.innerHTML = "<strong>Normal User</strong>. You can listen, make playlists and follow artists. Request Artist or Labelling Company access to upload music.";
      } else if (request.status === "Pending") {
        status.innerHTML = `<strong>${esc(request.role)}</strong> request is <span class="status-tag status-pending">Pending</span>. RH staff are reviewing your information. This usually takes a few days.`;
        requestPanel.hidden = true;
      } else if (request.status === "Rejected") {
        status.innerHTML = `Your <strong>${esc(request.role)}</strong> request was <span class="status-tag status-changes">Rejected</span>. Reason: ${esc(request.reason || "none given")}. You can send a new request below.`;
      } else {
        status.innerHTML = `You are a verified <strong>${esc(request.role)}</strong> <span class="status-tag status-approved">Approved</span>.`;
        requestPanel.hidden = true;
        studio.hidden = false;
        const isLabel = request.role === "Labelling Company";
        $("on-behalf-field").hidden = !isLabel;
        $("studio-title").textContent = isLabel ? "Label studio" : "Artist studio";
        $("st-streams").textContent = number(isLabel ? 96780 : 18420);
        $("st-listeners").textContent = number(isLabel ? 14030 : 3210);
        $("st-extra-label").textContent = isLabel ? "ARTISTS SIGNED" : "TOP TRACK";
        $("st-extra").textContent = isLabel ? "4" : "Sinaran";
        renderMine();
      }
    }
    function renderMine() {
      const items = loadList(KEY.releases, SEED_RELEASES).filter(item => item.self);
      $("mine-body").innerHTML = items.length
        ? items.map(item => `<tr><td><strong>${esc(item.title)}</strong><small>${esc(item.type)} · ${esc(item.detail)}</small></td><td>${esc(item.artist)}</td><td>${esc(item.genre)}</td><td><span class="status-tag ${item.status === "Published" ? "status-approved" : item.status === "Changes requested" ? "status-changes" : "status-pending"}">${esc(item.status)}</span></td></tr>`).join("")
        : '<tr><td colspan="4" class="empty-row">You have not submitted anything yet.</td></tr>';
    }
    const roleSelect = $("request-role");
    roleSelect.addEventListener("change", () => {
      const label = roleSelect.value === "Labelling Company";
      $("label-reg-field").hidden = !label;
      $("label-reg").required = label;
    });
    $("request-form").addEventListener("submit", event => {
      event.preventDefault();
      const f = event.target.elements;
      const list = requests().filter(item => !item.self);
      const info = [`ID type: ${f.idtype.value}`, f.proof.value.trim() ? `Proof: ${f.proof.value.trim()}` : "", f.labelreg.value.trim() ? `Label registration: ${f.labelreg.value.trim()}` : ""].filter(Boolean).join("; ");
      list.unshift({ id: "PR-" + (100 + list.length + 1), user: f.stage.value.trim() || user.name || "Listener", role: f.role.value, info, submitted: formatDate(new Date().toISOString()), status: "Pending", self: true });
      saveList(KEY.requests, list);
      event.target.reset();
      $("label-reg-field").hidden = true;
      renderStudio();
    });
    $("submit-form").addEventListener("submit", event => {
      event.preventDefault();
      const f = event.target.elements;
      const request = mine();
      const releases = loadList(KEY.releases, SEED_RELEASES);
      releases.unshift({
        id: "RL-" + (200 + releases.length + 1), title: f.title.value.trim(),
        artist: request.role === "Labelling Company" ? f.onbehalf.value : (request.user || "You"),
        type: f.kind.value, detail: f.language.value, genre: f.genre.value, status: "In review", source: request.role, self: true
      });
      saveList(KEY.releases, releases);
      $("submit-feedback").textContent = `"${f.title.value.trim()}" was sent to RH staff for review.`;
      event.target.reset();
      renderMine();
    });
    renderStudio();
  }

  // =====================================================================
  // PROFILE: membership, receipts, loyalty, accessibility, privacy
  // =====================================================================
  const profilePlan = $("profile-plan");
  if (profilePlan) {
    const state = getPlanState();
    profilePlan.textContent = state.plan;
    $("profile-plan-state").textContent = state.trial ? "TRIAL" : "ACTIVE";
    $("plan-description").textContent = state.plan === "Premium"
      ? (state.end ? `${state.trial ? "Your free trial" : "Your paid period"} ends on ${formatDate(state.end)}. Renew from Plans to keep Premium, otherwise you return to Basic.` : "Premium is active.")
      : "Your free Basic plan is ready for every sound. Upgrade any time.";
    const points = getPoints();
    const level = levelFor(points);
    $("profile-points").textContent = number(points);
    $("profile-level").textContent = `${level.name} level, ${Math.round(level.off * 100)}% off Premium`;
    const minutes = Number(readDemoValue(KEY.minutes, "0"));
    $("listen-hours").textContent = (142 + minutes / 60).toFixed(1);
    const receipts = loadList(KEY.receipts, []).filter(item => item.self);
    $("receipts-body").innerHTML = receipts.length
      ? receipts.map(item => `<tr><td>${esc(item.id)}</td><td>${esc(formatDate(item.issued))}</td><td>${esc(item.planLabel)}</td><td>${money(item.total)}</td><td><a class="text-link" href="./receipt.html?id=${encodeURIComponent(item.id)}">Open <span aria-hidden="true">↗</span></a></td></tr>`).join("")
      : '<tr><td colspan="5" class="empty-row">No receipts yet. They appear here after you pay for Premium.</td></tr>';

    // Accessibility and privacy settings are saved straight away and applied to every page.
    const prefs = Object.assign({ text: "", contrast: false, reduceMotion: false, personalise: true, analytics: true }, getObject(KEY.prefs));
    const root = document.documentElement;
    function applyPrefs() {
      if (prefs.text) root.setAttribute("data-text", prefs.text); else root.removeAttribute("data-text");
      if (prefs.contrast) root.setAttribute("data-contrast", "high"); else root.removeAttribute("data-contrast");
      writeDemoValue(KEY.prefs, JSON.stringify(prefs));
    }
    const textRadios = document.querySelectorAll('input[name="text-size"]');
    textRadios.forEach(radio => { radio.checked = radio.value === prefs.text; });
    $("a11y-contrast").checked = prefs.contrast;
    $("a11y-motion").checked = prefs.reduceMotion;
    $("priv-personalise").checked = prefs.personalise;
    $("priv-analytics").checked = prefs.analytics;
    textRadios.forEach(radio => radio.addEventListener("change", () => { prefs.text = radio.value; applyPrefs(); $("a11y-message").textContent = "Text size updated."; }));
    $("a11y-contrast").addEventListener("change", event => { prefs.contrast = event.target.checked; applyPrefs(); $("a11y-message").textContent = prefs.contrast ? "High contrast is on." : "High contrast is off."; });
    $("a11y-motion").addEventListener("change", event => { prefs.reduceMotion = event.target.checked; applyPrefs(); $("a11y-message").textContent = prefs.reduceMotion ? "Animations are reduced. The home page uses the simple cover grid." : "Animations are allowed again."; });
    $("priv-personalise").addEventListener("change", event => { prefs.personalise = event.target.checked; applyPrefs(); $("priv-message").textContent = prefs.personalise ? "Year Wrapped and recommendations are on." : "Your listening will not be used for Year Wrapped or recommendations."; });
    $("priv-analytics").addEventListener("change", event => { prefs.analytics = event.target.checked; applyPrefs(); $("priv-message").textContent = prefs.analytics ? "Anonymous usage statistics are on." : "Anonymous usage statistics are off."; });
    $("btn-export").addEventListener("click", () => {
      const data = {};
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key.startsWith("rhythm-haven-")) data[key] = localStorage.getItem(key);
        }
      } catch (error) { /* ignore */ }
      const link = document.createElement("a");
      link.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
      link.download = "my-rhythm-haven-data.json";
      link.click();
      $("priv-message").textContent = "Your data was downloaded as a JSON file.";
    });
    $("btn-delete").addEventListener("click", () => {
      if (!window.confirm("Delete all Rhythm Haven data saved in this browser? This cannot be undone.")) return;
      try {
        Object.keys(localStorage).filter(key => key.startsWith("rhythm-haven-")).forEach(key => localStorage.removeItem(key));
      } catch (error) { /* ignore */ }
      window.location.href = "./index.html";
    });
  }

  // =====================================================================
  // YEAR WRAPPED
  // =====================================================================
  const wrappedRoot = $("wrapped-root");
  if (wrappedRoot) {
    const prefs = Object.assign({ personalise: true }, getObject(KEY.prefs));
    if (!prefs.personalise) {
      wrappedRoot.hidden = true;
      $("wrapped-off").hidden = false;
    } else {
      const user = getDemoUser();
      const hours = 142 + Number(readDemoValue(KEY.minutes, "0")) / 60;
      const songs = [["Jalan Pulang", "Noh Salleh", 64], ["Blue Hour", "Luna Lee", 51], ["Sinaran", "Midnight Fusic", 47], ["After the Rain", "The Impatient Sisters", 39], ["Ruang Kecil", "Maya Kecil", 33]];
      const artists = [["Noh Salleh", 188], ["Luna Lee", 141], ["Midnight Fusic", 96], ["Maya Kecil", 72], ["Dabin", 58]];
      const genres = [["Malay", 38], ["Indie", 27], ["K-pop", 18], ["Hip-hop", 11], ["Classical", 6]];
      $("w-name").textContent = user.name || "Listener";
      $("w-hours").textContent = hours.toFixed(0);
      $("w-top-songs").innerHTML = songs.map((s, i) => `<li><span class="rank">${i + 1}</span><span><strong>${esc(s[0])}</strong><small>${esc(s[1])} · ${s[2]} plays</small></span></li>`).join("");
      $("w-top-artists").innerHTML = artists.map((a, i) => `<li><span class="rank">${i + 1}</span><span><strong>${esc(a[0])}</strong><small>${a[1]} plays</small></span></li>`).join("");
      $("w-genres").innerHTML = genres.map(g => `<li><span class="bar-label">${esc(g[0])}</span><span class="bar-track"><span class="bar-fill" style="width:${g[1] * 2}%"></span></span><span class="bar-value">${g[1]}%</span></li>`).join("");
      $("w-share").addEventListener("click", async () => {
        const text = `My 2026 on Rhythm Haven: ${hours.toFixed(0)} hours listened. Top song: ${songs[0][0]} by ${songs[0][1]}. Top genre: ${genres[0][0]}.`;
        try {
          if (navigator.share) { await navigator.share({ title: "My Year Wrapped", text }); $("w-feedback").textContent = "Shared."; }
          else { await navigator.clipboard.writeText(text); $("w-feedback").textContent = "Summary copied. Paste it on your favourite social app."; }
        } catch (error) { $("w-feedback").textContent = text; }
      });
    }
  }
})();
