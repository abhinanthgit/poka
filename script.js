/* =====================================================
   FixNest - main script
   ===================================================== */

/* ---------- CONFIG: CHANGE THESE ---------- */
const CONFIG = {
  businessName: "FixNest",
  phone: "919876543210",            // WhatsApp/phone with country code, no + or spaces
  phoneDisplay: "+91 98765 43210",  // shown on the page

  // Google Apps Script web app URL (see setup steps below). Leave empty to skip.
  sheetUrl: "",
};

/* ---------- HOW TO SET UP GOOGLE SHEET (Apps Script) ----------
 1. Create a Google Sheet. Add header row in Sheet1:
    Type | Reference | Time | Name | Phone | Area | Service | Address | Date | Slot | Problem | Payment | Extra
 2. In the sheet: Extensions > Apps Script. Delete the sample code and paste:

    function doPost(e) {
      var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Sheet1");
      var d = JSON.parse(e.postData.contents);
      sheet.appendRow([d.type, d.ref, d.time, d.name, d.phone, d.area, d.service,
                       d.address, d.date, d.slot, d.problem, d.payment, d.extra]);
      return ContentService.createTextOutput("OK");
    }

 3. Click Deploy > New deployment > type: Web app.
    Execute as: Me. Who has access: Anyone. Deploy and authorise.
 4. Copy the Web app URL and paste it in CONFIG.sheetUrl above.
 5. (Optional) In the sheet: Tools > Notification rules, to get an email for each new row.
---------------------------------------------------------------- */

/* ---------- Page setup ---------- */
const waLink = (text) => `https://wa.me/${CONFIG.phone}?text=${encodeURIComponent(text || "Hi, I need a home service.")}`;
document.getElementById("heroWa").href = waLink();
document.getElementById("contactWa").href = waLink();
document.getElementById("waFloat").href = waLink();
const pl = document.getElementById("phoneLink");
pl.href = "tel:+" + CONFIG.phone; pl.textContent = CONFIG.phoneDisplay;
document.getElementById("footPhone").textContent = CONFIG.phoneDisplay;
document.getElementById("year").textContent = new Date().getFullYear();

/* Mobile menu */
const menuBtn = document.getElementById("menuBtn");
const menu = document.getElementById("menu");
menuBtn.addEventListener("click", () => {
  const open = menu.classList.toggle("open");
  menuBtn.setAttribute("aria-expanded", open);
});
menu.querySelectorAll("a").forEach(a => a.addEventListener("click", () => menu.classList.remove("open")));

/* Pre-select service from the "Book this service" buttons */
document.querySelectorAll(".book-service").forEach(btn => {
  btn.addEventListener("click", () => {
    document.getElementById("serviceSelect").value = btn.dataset.service;
    document.getElementById("book").scrollIntoView({ behavior: "smooth" });
  });
});

/* Date cannot be in the past */
const dateInput = document.getElementById("dateInput");
function todayStr() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().split("T")[0];
}
dateInput.min = todayStr();

/* ---------- Helpers ---------- */
function setError(field, msg) {
  const holder = field.closest("label") || field.parentElement;
  const err = holder.querySelector(".err");
  if (err) err.textContent = msg;
  field.classList.toggle("invalid", !!msg);
}
function validate(form, rules) {
  let ok = true;
  rules.forEach(r => {
    const f = form.elements[r.name];
    const v = (f.value || "").trim();
    let msg = "";
    if (!v) msg = "This field is required";
    else if (r.phone && !/^[6-9]\d{9}$/.test(v)) msg = "Enter a valid 10-digit mobile number";
    else if (r.future && v < todayStr()) msg = "Date cannot be in the past";
    setError(f, msg);
    if (msg) ok = false;
  });
  return ok;
}
function makeRef(prefix) {
  const d = new Date();
  const ymd = d.toISOString().slice(0, 10).replace(/-/g, "");
  return `${prefix}-${ymd}-${Math.floor(1000 + Math.random() * 9000)}`;
}
function saveLocal(key, item) {
  const list = JSON.parse(localStorage.getItem(key) || "[]");
  list.push(item);
  localStorage.setItem(key, JSON.stringify(list));
}
function sendToSheet(payload) {
  if (!CONFIG.sheetUrl) return Promise.resolve();
  return fetch(CONFIG.sheetUrl, {
    method: "POST",
    mode: "no-cors",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(payload),
  }).catch(() => {});
}

/* ---------- Booking form ---------- */
const bookingForm = document.getElementById("bookingForm");
bookingForm.elements["phone"].addEventListener("input", e => e.target.value = e.target.value.replace(/\D/g, ""));

bookingForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const ok = validate(bookingForm, [
    { name: "name" }, { name: "phone", phone: true }, { name: "area" },
    { name: "service" }, { name: "address" }, { name: "date", future: true },
    { name: "slot" }, { name: "problem" },
  ]);
  if (!ok) { bookingForm.querySelector(".invalid").focus(); return; }

  const f = bookingForm.elements;
  const photo = f["photo"].files[0];
  const booking = {
    type: "BOOKING",
    ref: makeRef("FN"),
    time: new Date().toLocaleString("en-IN"),
    name: f["name"].value.trim(),
    phone: f["phone"].value.trim(),
    area: f["area"].value.trim(),
    service: f["service"].value,
    address: f["address"].value.trim(),
    date: f["date"].value,
    slot: f["slot"].value,
    problem: f["problem"].value.trim(),
    payment: f["payment"].value,
    extra: photo ? "Photo: " + photo.name : "",
    // Admin fields
    status: "New", assigned: "", amount: 0,
  };

  saveLocal("fixnest_bookings", booking);   // for admin.html
  await sendToSheet(booking);               // Google Sheet

  // Open WhatsApp with details
  const msg =
`New booking ${booking.ref}
Name: ${booking.name}
Phone: ${booking.phone}
Service: ${booking.service}
Area: ${booking.area}
Address: ${booking.address}
Date: ${booking.date} (${booking.slot})
Problem: ${booking.problem}
Payment: ${booking.payment}`;
  window.open(waLink(msg), "_blank");

  document.getElementById("refNo").textContent = booking.ref;
  bookingForm.hidden = true;
  document.getElementById("bookingSuccess").hidden = false;
  document.getElementById("bookingSuccess").scrollIntoView({ behavior: "smooth", block: "center" });
});

document.getElementById("newBooking").addEventListener("click", () => {
  bookingForm.reset();
  bookingForm.hidden = false;
  document.getElementById("bookingSuccess").hidden = true;
});

/* ---------- Join as professional ---------- */
const joinForm = document.getElementById("joinForm");
joinForm.elements["phone"].addEventListener("input", e => e.target.value = e.target.value.replace(/\D/g, ""));

joinForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const ok = validate(joinForm, [
    { name: "name" }, { name: "phone", phone: true }, { name: "skill" },
    { name: "experience" }, { name: "area" },
  ]);
  const agreeErr = document.getElementById("agreeErr");
  const agreed = joinForm.elements["agree"].checked;
  agreeErr.textContent = agreed ? "" : "Please accept the agreement to continue";
  if (!ok || !agreed) return;

  const f = joinForm.elements;
  const pro = {
    type: "PROFESSIONAL",
    ref: makeRef("PRO"),
    time: new Date().toLocaleString("en-IN"),
    name: f["name"].value.trim(),
    phone: f["phone"].value.trim(),
    area: f["area"].value.trim(),
    service: f["skill"].value,
    address: "", date: "", slot: "",
    problem: f["intro"].value.trim(),
    payment: "",
    extra: "Experience: " + f["experience"].value + " yrs" +
           (f["idproof"].files[0] ? " | ID file: " + f["idproof"].files[0].name : ""),
  };
  saveLocal("fixnest_pros", pro);
  await sendToSheet(pro);
  joinForm.hidden = true;
  document.getElementById("joinSuccess").hidden = false;
});
