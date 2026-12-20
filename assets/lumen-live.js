/* Live experience from Lumen (Smeet's college app).
   When an internship or LOR is added in Lumen, the app publishes a public copy of the experience list
   (company, role, dates, hours, points; never the documents). This script reads it and updates:
     [data-live="hours"]      total hours, e.g. "1100+"
     [data-live="companies"]  number of companies
     [data-live="headline"]   "1100+ hours, three companies."
     [data-live="roles"]      role cards: hours on existing cards (matched by data-company), new cards for new stints and companies
   If the copy can't be loaded, the page keeps its written content. */
(function () {
  var DOC = "https://firestore.googleapis.com/v1/projects/bell-app-a4ce8/databases/(default)/documents/public/smeet?key=AIzaSyCnz-_ixSo89qUZcFuxhNRnAl5OFMMcBvk";
  var mock = (location.search.match(/[?&]lumen=([^&]+)/) || [])[1]; // for testing with a local JSON file
  var WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function rich(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>"); }
  function key(s) { return String(s || "").trim().toLowerCase(); }
  function when(r) {
    var a = r.from || "", b = r.to || "";
    if (!b || /present/i.test(b)) return (a.match(/\d{4}/) || [a])[0];
    var ya = (a.match(/\d{4}/) || [""])[0], yb = (b.match(/\d{4}/) || [""])[0];
    if (ya && ya === yb && a.replace(ya, "").trim() && b.replace(yb, "").trim()) return a.replace(ya, "").trim() + "\u2013" + b; // Jun–Jul 2025
    return a === b ? a : a + "\u2013" + b;
  }
  function apply(d) {
    if (!d || !d.roles) return;
    var hours = d.totalHours + "+", n = d.companies;
    document.querySelectorAll('[data-live="hours"]').forEach(function (el) { el.textContent = hours; });
    document.querySelectorAll('[data-live="companies"]').forEach(function (el) { el.textContent = n; });
    document.querySelectorAll('[data-live="headline"]').forEach(function (el) { el.textContent = hours + " hours, " + (WORDS[n] || n) + (n === 1 ? " company." : " companies."); });
    var box = document.querySelector('[data-live="roles"]'); if (!box) return;
    var anchor = box.querySelector("[data-static]");
    // A company can have several stints (e.g. Vaelo's July internship and December extension): each stint gets its own card.
    // Stints with written points claim the page's existing cards first, so the hand-written card stays with the main stint.
    function free(r) { return box.querySelector('[data-company="' + key(r.company).replace(/"/g, "") + '"]:not([data-used])'); }
    function create(r) {
      var c = document.createElement("div"); c.className = "role reveal in"; c.setAttribute("data-company", key(r.company)); c.setAttribute("data-new", "");
      c.innerHTML = '<div class="role-when">' + esc(when(r)) + "<b></b></div><div><h4>" + esc(r.role) + '</h4><div class="org">' + esc(r.company) + (r.location ? " \u00b7 " + esc(r.location) : "") + "</div>" +
        (r.points && r.points.length ? "<ul>" + r.points.map(function (p) { return "<li>" + rich(p) + "</li>"; }).join("") + "</ul>" : "") + "</div>";
      return c;
    }
    var cards = d.roles.map(function () { return null; });
    d.roles.forEach(function (r, i) { if (r.points && r.points.length) { var c = free(r); if (c) { c.setAttribute("data-used", ""); cards[i] = c; } } });
    d.roles.forEach(function (r, i) { if (!cards[i]) { var c = free(r) || create(r); c.setAttribute("data-used", ""); cards[i] = c; } });
    cards.forEach(function (c, i) {
      var w = c.querySelector(".role-when"), b = w && w.querySelector("b");
      if (w && b) { w.firstChild.nodeType === 3 ? (w.firstChild.textContent = when(d.roles[i])) : w.insertBefore(document.createTextNode(when(d.roles[i])), b); } // dates from Lumen
      if (b) b.textContent = d.roles[i].hours ? d.roles[i].hours + " hrs" : "";
      box.insertBefore(c, anchor); // Lumen's order (newest first); education stays last
    });
  }
  fetch(mock ? decodeURIComponent(mock) : DOC, { cache: "no-store" })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (doc) {
      if (!doc) return;
      var json = doc.fields ? doc.fields.json && doc.fields.json.stringValue : JSON.stringify(doc);
      apply(JSON.parse(json));
    })
    .catch(function () {});
})();
