"use strict";
/* TableFlow — QR table ordering + kitchen rail + GST bill split.
   Demo menu (labelled in UI). Orders/cart/table persist in localStorage. */

var TABLES = ["T1","T2","T3","T4","T5","T6","T7","T8"];
var STAGES = ["new","preparing","ready","served"];
var STAGE_LABEL = { new:"New", preparing:"Preparing", ready:"Ready", served:"Served" };
var NEXT_LABEL = { new:"Fire it → Preparing", preparing:"Plate it → Ready", ready:"Serve → Served" };
var GST_RATE = 0.05;
var LS_KEY = "tableflow-v1";

/* Sample menu — demo data, labelled as such in the UI. */
var MENU = [
  { id:"paneer-tikka", name:"Smoked Paneer Tikka", cat:"Starters", veg:true,  price:249, desc:"Charred cottage cheese, mint chutney, pickled onion rings.", tags:["bestseller"], spice:"medium" },
  { id:"crispy-corn",  name:"Crispy Corn Salt & Pepper", cat:"Starters", veg:true, price:199, desc:"Crackling corn kernels tossed with cracked pepper and spring onion.", tags:[], spice:"mild" },
  { id:"chicken-65",   name:"Chicken 65", cat:"Starters", veg:false, price:299, desc:"Fiery curry-leaf chicken, the rail's most-ordered red ticket.", tags:["bestseller"], spice:"hot" },
  { id:"fish-koliwada",name:"Fish Koliwada", cat:"Starters", veg:false, price:349, desc:"Coastal-spiced fried fish with lemon and green chutney.", tags:["chef's pick"], spice:"medium" },
  { id:"dal-tadka",    name:"Dal Tadka Fry", cat:"Mains", veg:true, price:229, desc:"Yellow dal finished with ghee, garlic and dried red chillies.", tags:[], spice:"mild" },
  { id:"paneer-butter",name:"Paneer Butter Masala", cat:"Mains", veg:true, price:289, desc:"Silky tomato-makhani gravy, kasuri methi, fresh cream swirl.", tags:["bestseller"], spice:"medium" },
  { id:"veg-kolhapuri",name:"Veg Kolhapuri", cat:"Mains", veg:true, price:259, desc:"Mixed vegetables in a bold Kolhapuri masala — bring water.", tags:[], spice:"hot" },
  { id:"butter-chicken",name:"Old Delhi Butter Chicken", cat:"Mains", veg:false, price:349, desc:"Tandoor chicken folded into tomato-butter gravy, charcoal finish.", tags:["bestseller"], spice:"medium" },
  { id:"mutton-rogan", name:"Mutton Rogan Josh", cat:"Mains", veg:false, price:429, desc:"Slow-braised mutton, Kashmiri chillies, whole garam masala.", tags:["chef's pick"], spice:"medium" },
  { id:"egg-curry",    name:"Dhaba Egg Curry", cat:"Mains", veg:false, price:219, desc:"Masala eggs in onion-tomato curry, highway-dhaba style.", tags:[], spice:"medium" },
  { id:"butter-naan",  name:"Butter Naan", cat:"Breads & Rice", veg:true, price:59, desc:"Pillow-soft tandoor naan brushed with white butter.", tags:[], spice:"none" },
  { id:"garlic-naan",  name:"Garlic Naan", cat:"Breads & Rice", veg:true, price:79, desc:"Garlic and coriander pressed in before the tandoor kiss.", tags:["bestseller"], spice:"none" },
  { id:"jeera-rice",   name:"Jeera Rice", cat:"Breads & Rice", veg:true, price:179, desc:"Basmati tempered with ghee and roasted cumin.", tags:[], spice:"none" },
  { id:"chicken-biryani",name:"Chicken Dum Biryani", cat:"Breads & Rice", veg:false, price:329, desc:"Layered basmati and chicken, sealed and slow-cooked, raita alongside.", tags:["bestseller"], spice:"medium" },
  { id:"masala-chaas", name:"Masala Chaas", cat:"Drinks & Dessert", veg:true, price:79, desc:"Churned buttermilk, roasted jeera, curry-leaf tempering.", tags:[], spice:"mild" },
  { id:"cold-coffee",  name:"Cold Coffee", cat:"Drinks & Dessert", veg:true, price:149, desc:"Blended thick with a scoop of vanilla — no shortcuts.", tags:[], spice:"none" },
  { id:"gulab-jamun",  name:"Gulab Jamun (2 pc)", cat:"Drinks & Dessert", veg:true, price:99, desc:"Warm khoya jamuns in rose-cardamom syrup.", tags:[], spice:"none" },
  { id:"brownie",      name:"Sizzling Brownie", cat:"Drinks & Dessert", veg:true, price:199, desc:"Hot brownie, vanilla scoop, chocolate poured at the table.", tags:["chef's pick"], spice:"none" }
];
var CATEGORIES = ["All","Starters","Mains","Breads & Rice","Drinks & Dessert"];
var MENU_BY_ID = {};
MENU.forEach(function (m) { MENU_BY_ID[m.id] = m; });

/* ---------- state ---------- */
var state = loadState();
function defaultState() {
  return { table:"T1", cart:{}, orders:[], seq:100, split:2, seeded:false };
}
function loadState() {
  try {
    var raw = localStorage.getItem(LS_KEY);
    if (!raw) return defaultState();
    var s = JSON.parse(raw);
    var d = defaultState();
    for (var k in d) if (s[k] === undefined) s[k] = d[k];
    if (TABLES.indexOf(s.table) < 0) s.table = "T1";
    if (!Array.isArray(s.orders)) s.orders = [];
    return s;
  } catch (e) { return defaultState(); }
}
function save() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) { /* private mode */ }
}

/* First visit: two clearly-labelled demo tickets so the rail is alive. */
function seedDemoOrders() {
  if (state.seeded) return;
  state.seeded = true;
  var now = Date.now();
  state.orders.push(makeOrder("T3", [{ id:"chicken-65", qty:1 }, { id:"garlic-naan", qty:2 }], "Extra spicy please", "preparing", now - 6 * 60000, true));
  state.orders.push(makeOrder("T5", [{ id:"paneer-tikka", qty:1 }, { id:"masala-chaas", qty:2 }], "", "new", now - 2 * 60000, true));
  save();
}
function makeOrder(table, items, note, status, createdAt, isDemo) {
  state.seq += 1;
  var lines = items.map(function (it) {
    var m = MENU_BY_ID[it.id];
    return { id: it.id, name: m.name, price: m.price, veg: m.veg, qty: it.qty };
  });
  var subtotal = lines.reduce(function (sum, l) { return sum + l.price * l.qty; }, 0);
  return {
    id: "TF-" + state.seq, table: table, items: lines, note: note || "",
    status: status || "new", createdAt: createdAt || Date.now(),
    subtotal: subtotal, paid: false, demo: !!isDemo
  };
}

/* ---------- helpers ---------- */
function $(id) { return document.getElementById(id); }
function inr(n) {
  var r = Math.round(n * 100) / 100;
  return "₹" + (Number.isInteger(r) ? r.toLocaleString("en-IN") : r.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
}
function esc(s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c];
  });
}
function tableLink(table) {
  var base = location.origin && location.origin !== "null"
    ? location.origin + location.pathname
    : "https://siddhesh3586.github.io/tableflow-qr-ordering/";
  return base + "?table=" + table;
}
var toastTimer = null;
function toast(msg) {
  var t = $("toast");
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { t.hidden = true; }, 3200);
}
function copyText(text, hintEl) {
  function done() { if (hintEl) hintEl.textContent = "Copied ✓"; toast("Copied to clipboard ✓"); }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done, function () { fallback(); });
  } else fallback();
  function fallback() {
    var ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); done(); }
    catch (e) { if (hintEl) hintEl.textContent = "Copy failed — long-press the text to copy it."; }
    document.body.removeChild(ta);
  }
}

/* ---------- QR-style drawing (demo) ----------
   Deterministic module pattern hashed from the encoded text, with real
   finder squares so it reads as a QR at a glance. It is a drawing, not a
   scannable code — the UI labels it demo and shows the link text. */
function drawQrStyle(canvas, text) {
  var ctx = canvas.getContext("2d");
  var size = canvas.width, modules = 25, quiet = 2;
  var cell = size / (modules + quiet * 2);
  ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = "#123524";
  var seed = 2166136261;
  for (var i = 0; i < text.length; i++) { seed ^= text.charCodeAt(i); seed = Math.imul(seed, 16777619); }
  function rnd() { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return ((seed >>> 0) % 1000) / 1000; }
  function inFinder(x, y) {
    return (x < 8 && y < 8) || (x >= modules - 8 && y < 8) || (x < 8 && y >= modules - 8);
  }
  for (var y = 0; y < modules; y++) {
    for (var x = 0; x < modules; x++) {
      if (inFinder(x, y)) continue;
      if (x === 6 || y === 6) { if ((x + y) % 2 === 0) fill(x, y); continue; } /* timing pattern */
      if (rnd() < 0.46) fill(x, y);
    }
  }
  function fill(x, y) { ctx.fillRect((x + quiet) * cell, (y + quiet) * cell, Math.ceil(cell), Math.ceil(cell)); }
  function finder(fx, fy) {
    ctx.fillStyle = "#123524"; ctx.fillRect((fx + quiet) * cell, (fy + quiet) * cell, 7 * cell, 7 * cell);
    ctx.fillStyle = "#ffffff"; ctx.fillRect((fx + quiet + 1) * cell, (fy + quiet + 1) * cell, 5 * cell, 5 * cell);
    ctx.fillStyle = "#d8402a"; ctx.fillRect((fx + quiet + 2) * cell, (fy + quiet + 2) * cell, 3 * cell, 3 * cell);
    ctx.fillStyle = "#123524";
  }
  finder(0, 0); finder(modules - 7, 0); finder(0, modules - 7);
}

/* ---------- views ---------- */
var currentView = "order";
function setView(view) {
  currentView = view;
  document.querySelectorAll(".view-tab").forEach(function (b) {
    var active = b.dataset.view === view;
    b.classList.toggle("is-active", active);
    b.setAttribute("aria-selected", active ? "true" : "false");
  });
  ["order","kitchen","bill"].forEach(function (v) {
    $("view-" + v).classList.toggle("is-active", v === view);
  });
  renderCart();
  if (view === "bill") renderBill();
  if (view === "kitchen") renderKitchen();
  window.scrollTo({ top: 0, behavior: "smooth" });
}
document.querySelectorAll(".view-tab").forEach(function (b) {
  b.addEventListener("click", function () { setView(b.dataset.view); });
});

/* ---------- tables + QR ---------- */
function tablesWithOpenOrders() {
  var set = {};
  state.orders.forEach(function (o) { if (!o.paid) set[o.table] = true; });
  return set;
}
function renderTables() {
  var open = tablesWithOpenOrders();
  $("tableGrid").innerHTML = TABLES.map(function (t) {
    var cls = "table-btn" + (t === state.table ? " is-active" : "") + (open[t] ? " has-orders" : "");
    return '<button type="button" class="' + cls + '" data-table="' + t + '" aria-pressed="' + (t === state.table) + '">' +
      t + "<small>" + (open[t] ? "ticket open" : "free") + "</small></button>";
  }).join("");
  $("tableGrid").querySelectorAll("[data-table]").forEach(function (b) {
    b.addEventListener("click", function () { setTable(b.dataset.table); });
  });
  var link = tableLink(state.table);
  $("tableLink").textContent = link;
  $("qrCaption").textContent = "TABLE " + state.table;
  drawQrStyle($("qrCanvas"), link);
  $("cartTableLabel").textContent = "TABLE " + state.table;
  $("statTable").textContent = state.table;
}
function setTable(t) {
  state.table = t; billTable = t; save();
  renderTables(); renderMyOrders(); renderBill();
  toast("You're at table " + t + " — ticket updated 🎟️");
}
$("copyLinkBtn").addEventListener("click", function () {
  copyText(tableLink(state.table), $("copyHint"));
});

/* ---------- menu ---------- */
var activeCat = "All";
function renderCatChips() {
  $("catChips").innerHTML = CATEGORIES.map(function (c) {
    return '<button type="button" class="cat-chip' + (c === activeCat ? " is-active" : "") +
      '" data-cat="' + esc(c) + '" aria-pressed="' + (c === activeCat) + '">' + esc(c) + "</button>";
  }).join("");
  $("catChips").querySelectorAll("[data-cat]").forEach(function (b) {
    b.addEventListener("click", function () { activeCat = b.dataset.cat; renderCatChips(); renderMenu(); });
  });
}
function renderMenu() {
  var vegOnly = $("vegOnly").checked;
  var items = MENU.filter(function (m) {
    return (activeCat === "All" || m.cat === activeCat) && (!vegOnly || m.veg);
  });
  $("menuEmpty").hidden = items.length > 0;
  $("menuList").innerHTML = items.map(function (m) {
    var qty = state.cart[m.id] || 0;
    var tags = m.tags.map(function (t) { return "<span>" + esc(t) + "</span>"; }).join("");
    if (m.spice === "hot") tags += '<span class="hot">🌶 hot</span>';
    else if (m.spice === "medium") tags += "<span>🌶 medium</span>";
    var foot = qty === 0
      ? '<button type="button" class="add-btn" data-add="' + m.id + '">Add +</button>'
      : '<span class="qty-stepper"><button type="button" data-dec="' + m.id + '" aria-label="Remove one ' + esc(m.name) + '">−</button><b>' + qty +
        '</b><button type="button" data-inc="' + m.id + '" aria-label="Add one more ' + esc(m.name) + '">+</button></span>';
    return '<article class="dish">' +
      '<div class="dish-top"><h3><i class="veg-dot ' + (m.veg ? "veg" : "nonveg") + '" title="' + (m.veg ? "Veg" : "Non-veg") + '"></i>' + esc(m.name) + "</h3>" +
      '<span class="price">' + inr(m.price) + "</span></div>" +
      "<p>" + esc(m.desc) + "</p>" +
      (tags ? '<div class="dish-tags">' + tags + "</div>" : "") +
      '<div class="dish-foot"><span class="dish-cat">' + esc(m.cat) + " · " + (m.veg ? "veg" : "non-veg") + "</span>" + foot + "</div>" +
      "</article>";
  }).join("");
  bindQtyButtons($("menuList"));
}
function bindQtyButtons(root) {
  root.querySelectorAll("[data-add],[data-inc]").forEach(function (b) {
    b.addEventListener("click", function () { changeQty(b.dataset.add || b.dataset.inc, 1); });
  });
  root.querySelectorAll("[data-dec]").forEach(function (b) {
    b.addEventListener("click", function () { changeQty(b.dataset.dec, -1); });
  });
}
function changeQty(id, delta) {
  var qty = (state.cart[id] || 0) + delta;
  if (qty <= 0) delete state.cart[id]; else state.cart[id] = qty;
  save(); renderMenu(); renderCart();
}
$("vegOnly").addEventListener("change", renderMenu);

/* ---------- cart ---------- */
function cartLines() {
  return Object.keys(state.cart).map(function (id) {
    var m = MENU_BY_ID[id];
    return { id: id, name: m.name, price: m.price, veg: m.veg, qty: state.cart[id] };
  }).filter(function (l) { return l.qty > 0; });
}
function renderCart() {
  var lines = cartLines();
  var subtotal = lines.reduce(function (s, l) { return s + l.price * l.qty; }, 0);
  var gst = subtotal * GST_RATE;
  var count = lines.reduce(function (s, l) { return s + l.qty; }, 0);
  $("cartEmpty").hidden = lines.length > 0;
  $("cartItems").innerHTML = lines.map(function (l) {
    return '<div class="cart-row"><div class="ci-name">' + esc(l.name) +
      "<small>" + inr(l.price) + " each</small></div>" +
      '<span class="mini-stepper"><button type="button" data-dec="' + l.id + '" aria-label="Remove one ' + esc(l.name) + '">−</button><b>' + l.qty +
      '</b><button type="button" data-inc="' + l.id + '" aria-label="Add one more ' + esc(l.name) + '">+</button></span>' +
      '<span class="ci-amt">' + inr(l.price * l.qty) + "</span></div>";
  }).join("");
  bindQtyButtons($("cartItems"));
  $("cartSubtotal").textContent = inr(subtotal);
  $("cartGst").textContent = inr(gst);
  $("cartTotal").textContent = inr(subtotal + gst);
  $("placeOrderBtn").disabled = lines.length === 0;
  var bar = $("cartBar");
  bar.hidden = !(lines.length > 0 && currentView === "order");
  $("cartBarText").textContent = count + (count === 1 ? " item" : " items") + " · " + state.table;
  $("cartBarBtn").textContent = "View ticket · " + inr(subtotal + gst);
}
$("cartBarBtn").addEventListener("click", function () {
  document.querySelector(".cart-ticket").scrollIntoView({ behavior: "smooth", block: "center" });
});

$("placeOrderBtn").addEventListener("click", function () {
  var lines = cartLines();
  if (!lines.length) return;
  var note = $("orderNote").value.trim();
  var order = makeOrder(state.table, lines, note, "new", Date.now(), false);
  state.orders.push(order);
  state.cart = {};
  $("orderNote").value = "";
  save();
  renderMenu(); renderCart(); renderTables(); renderMyOrders(); renderKitchen(); renderStats();
  $("orderHint").textContent = "Ticket " + order.id + " is on the rail for " + order.table + " ✓ Watch it in the Kitchen tab.";
  toast("🎟️ Ticket " + order.id + " sent to kitchen — " + order.table);
  if (window.__tableflowStamp) window.__tableflowStamp();
});

/* ---------- my orders ---------- */
function renderMyOrders() {
  var mine = state.orders.filter(function (o) { return o.table === state.table && !o.paid; })
    .slice().sort(function (a, b) { return b.createdAt - a.createdAt; });
  $("myOrdersEmpty").hidden = mine.length > 0;
  $("myOrders").innerHTML = mine.map(function (o) {
    var summary = o.items.map(function (l) { return l.qty + "× " + l.name; }).join(", ");
    return '<div class="my-order"><div><b>' + o.id + "</b> · " + inr(o.subtotal) +
      "<small>" + esc(summary) + "</small></div>" +
      '<span class="status-pill st-' + o.status + '">' + STAGE_LABEL[o.status] + "</span></div>";
  }).join("");
}

/* ---------- kitchen rail ---------- */
function ageLabel(ts) {
  var mins = Math.floor((Date.now() - ts) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return mins + " min ago";
  return Math.floor(mins / 60) + "h " + (mins % 60) + "m ago";
}
function renderKitchen() {
  var open = state.orders.filter(function (o) { return !o.paid; });
  $("railBoard").innerHTML = STAGES.map(function (stage) {
    var tickets = open.filter(function (o) { return o.status === stage; })
      .sort(function (a, b) { return a.createdAt - b.createdAt; });
    var body = tickets.length ? tickets.map(ticketHtml).join("")
      : '<p class="col-empty">rail is clear here ✦</p>';
    return '<div class="rail-col"><div class="rail-col-head"><b>' + STAGE_LABEL[stage] + "</b><span>" + tickets.length + "</span></div>" +
      '<div class="rail-col-body">' + body + "</div></div>";
  }).join("");
  $("railBoard").querySelectorAll("[data-advance]").forEach(function (b) {
    b.addEventListener("click", function () { advanceOrder(b.dataset.advance); });
  });
  var active = open.filter(function (o) { return o.status !== "served"; }).length;
  var badge = $("kitchenBadge");
  badge.hidden = active === 0;
  badge.textContent = active;
}
function ticketHtml(o) {
  var items = o.items.map(function (l) {
    return "<li><span><b>" + l.qty + "×</b> " + esc(l.name) + "</span><span>" + inr(l.price * l.qty) + "</span></li>";
  }).join("");
  var foot = o.status === "served"
    ? '<span class="served-stamp">SERVED ✓</span>'
    : '<button type="button" class="advance-btn" data-advance="' + o.id + '">' + NEXT_LABEL[o.status] + "</button>";
  return '<article class="k-ticket' + (o.demo ? " is-demo" : "") + '">' +
    '<div class="k-top"><b>' + o.table + '</b><span class="k-age">' + ageLabel(o.createdAt) + "</span></div>" +
    '<p class="k-id">' + o.id + (o.demo ? " · DEMO TICKET" : "") + "</p>" +
    '<ul class="k-items">' + items + "</ul>" +
    (o.note ? '<p class="k-note">' + esc(o.note) + "</p>" : "") +
    '<div class="k-foot"><span class="k-total">' + inr(o.subtotal) + "</span>" + foot + "</div></article>";
}
function advanceOrder(id) {
  var order = state.orders.filter(function (o) { return o.id === id; })[0];
  if (!order) return;
  var idx = STAGES.indexOf(order.status);
  if (idx < STAGES.length - 1) order.status = STAGES[idx + 1];
  save();
  renderKitchen(); renderMyOrders(); renderStats();
  toast(order.id + " (" + order.table + ") → " + STAGE_LABEL[order.status]);
}

/* Auto demo timer: advances the oldest open ticket every 9 seconds. */
var autoTimerId = null;
$("autoTimer").addEventListener("change", function () {
  if (this.checked) {
    $("kitchenHint").textContent = "Auto demo timer on — the kitchen advances the oldest ticket every 9 seconds.";
    autoTimerId = setInterval(function () {
      var open = state.orders.filter(function (o) { return !o.paid && o.status !== "served"; })
        .sort(function (a, b) { return a.createdAt - b.createdAt; });
      if (open.length) advanceOrder(open[0].id);
    }, 9000);
  } else {
    clearInterval(autoTimerId); autoTimerId = null;
    $("kitchenHint").textContent = "Auto demo timer off — you're running the pass.";
  }
});
$("demoOrderBtn").addEventListener("click", function () {
  var table = TABLES[Math.floor(Math.random() * TABLES.length)];
  var picks = [];
  var pool = MENU.slice();
  for (var i = 0; i < 2 + Math.floor(Math.random() * 2); i++) {
    var idx = Math.floor(Math.random() * pool.length);
    picks.push({ id: pool.splice(idx, 1)[0].id, qty: 1 + Math.floor(Math.random() * 2) });
  }
  var order = makeOrder(table, picks, "", "new", Date.now(), true);
  state.orders.push(order); save();
  renderKitchen(); renderTables(); renderMyOrders(); renderStats();
  toast("Demo ticket " + order.id + " hung on the rail for " + table);
});
$("clearServedBtn").addEventListener("click", function () {
  var before = state.orders.length;
  state.orders = state.orders.filter(function (o) { return o.paid || o.status !== "served"; });
  save();
  renderKitchen(); renderTables(); renderMyOrders(); renderStats(); renderBill();
  toast(before === state.orders.length ? "No served tickets to clear." : "Served tickets cleared off the rail ✓");
});

/* ---------- bill & split ---------- */
var billTable = null;
function billOrders() {
  return state.orders.filter(function (o) { return o.table === billTable && !o.paid; })
    .sort(function (a, b) { return a.createdAt - b.createdAt; });
}
function renderBill() {
  if (!billTable || TABLES.indexOf(billTable) < 0) billTable = state.table;
  var sel = $("billTableSelect");
  sel.innerHTML = TABLES.map(function (t) {
    return '<option value="' + t + '"' + (t === billTable ? " selected" : "") + ">Table " + t + "</option>";
  }).join("");
  $("billTableLabel").textContent = "TABLE " + billTable;
  var orders = billOrders();
  /* merge identical dishes across tickets */
  var merged = {}, order = [];
  orders.forEach(function (o) {
    o.items.forEach(function (l) {
      if (!merged[l.id]) { merged[l.id] = { name: l.name, price: l.price, qty: 0 }; order.push(l.id); }
      merged[l.id].qty += l.qty;
    });
  });
  $("billEmpty").hidden = orders.length > 0;
  $("billItems").innerHTML = order.map(function (id) {
    var l = merged[id];
    return '<div class="bill-row"><span>' + l.qty + "× " + esc(l.name) +
      "<small>" + inr(l.price) + " each</small></span><b>" + inr(l.price * l.qty) + "</b></div>";
  }).join("");
  var subtotal = orders.reduce(function (s, o) { return s + o.subtotal; }, 0);
  var cgst = subtotal * (GST_RATE / 2), sgst = subtotal * (GST_RATE / 2);
  var total = subtotal + cgst + sgst;
  $("billSubtotal").textContent = inr(subtotal);
  $("billCgst").textContent = inr(cgst);
  $("billSgst").textContent = inr(sgst);
  $("billTotal").textContent = inr(total);
  var split = Math.max(1, Math.min(20, state.split || 2));
  state.split = split;
  $("splitCountLabel").textContent = split + (split === 1 ? " person" : " people");
  $("splitEach").textContent = inr(total / split);
  var allServed = orders.length > 0 && orders.every(function (o) { return o.status === "served"; });
  $("billStatus").textContent = orders.length === 0
    ? "Unpaid · demo bill"
    : (allServed ? "All served · ready to pay · demo bill" : "Kitchen still working · demo bill");
  /* demo UPI intent — placeholder payee, labelled demo in UI */
  var upi = "upi://pay?pa=demo@upi&pn=TableFlow%20Demo&am=" + total.toFixed(2) +
    "&cu=INR&tn=Table%20" + billTable + "%20bill%20(demo)";
  $("upiLink").textContent = upi;
  $("upiAmount").textContent = inr(total);
  drawQrStyle($("upiCanvas"), upi);
  $("markPaidBtn").disabled = orders.length === 0;
}
$("billTableSelect").addEventListener("change", function () { billTable = this.value; renderBill(); });
$("splitMinus").addEventListener("click", function () { state.split = Math.max(1, (state.split || 2) - 1); save(); renderBill(); });
$("splitPlus").addEventListener("click", function () { state.split = Math.min(20, (state.split || 2) + 1); save(); renderBill(); });
$("copyUpiBtn").addEventListener("click", function () { copyText($("upiLink").textContent, $("billHint")); });
$("markPaidBtn").addEventListener("click", function () {
  var orders = billOrders();
  if (!orders.length) return;
  orders.forEach(function (o) { o.paid = true; o.status = "served"; });
  save();
  renderBill(); renderTables(); renderMyOrders(); renderKitchen(); renderStats();
  $("billHint").textContent = "Table " + billTable + " marked paid ✓ Ticket rail cleared for the next guests.";
  toast("💸 Table " + billTable + " paid — dhanyavaad!");
});
$("printBillBtn").addEventListener("click", function () { window.print(); });

/* ---------- header stats ---------- */
function renderStats() {
  var open = state.orders.filter(function (o) { return !o.paid && o.status !== "served"; }).length;
  var served = state.orders.filter(function (o) { return o.status === "served"; }).length;
  $("statOpen").textContent = open;
  $("statServed").textContent = served;
}

/* ---------- init ---------- */
(function init() {
  var params = new URLSearchParams(location.search);
  var fromQr = (params.get("table") || "").toUpperCase();
  if (TABLES.indexOf(fromQr) >= 0) state.table = fromQr;
  seedDemoOrders();
  billTable = state.table;
  renderTables();
  renderCatChips();
  renderMenu();
  renderCart();
  renderMyOrders();
  renderKitchen();
  renderBill();
  renderStats();
  if (TABLES.indexOf(fromQr) >= 0) toast("Welcome to table " + fromQr + " 🍽️ Order away!");
  /* keep "x min ago" fresh without re-rendering under the user's finger */
  setInterval(function () { if (currentView === "kitchen") renderKitchen(); }, 60000);
})();
