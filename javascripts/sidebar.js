// A button in the header that collapses the left sidebar. It is open whenever a page is first
// opened; a collapsed sidebar stays collapsed while you move between pages.
(function () {
  var collapsed = false;
  try { localStorage.removeItem("mc-nav-collapsed"); } catch (e) {}   // (an earlier version remembered it)
  function apply(collapsed) {
    document.body.classList.toggle("mc-nav-collapsed", collapsed);
    var b = document.querySelector(".mc-nav-toggle");
    if (b) {
      b.setAttribute("aria-expanded", collapsed ? "false" : "true");
      b.title = collapsed ? "Show the sidebar" : "Hide the sidebar";
    }
  }
  function setup() {
    var inner = document.querySelector(".md-header__inner");
    if (inner && !inner.querySelector(".mc-nav-toggle")) {
      var b = document.createElement("button");
      b.className = "md-header__button md-icon mc-nav-toggle";
      b.type = "button";
      b.setAttribute("aria-label", "Show or hide the sidebar");
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h18v2H3V4m0 7h12v2H3v-2m0 7h18v2H3v-2"/></svg>';
      b.addEventListener("click", function () {
        collapsed = !collapsed;
        apply(collapsed);
      });
      inner.insertBefore(b, inner.firstChild);
    }
    apply(collapsed);
  }
  if (typeof document$ !== "undefined") document$.subscribe(setup);   // (instant navigation)
  else document.addEventListener("DOMContentLoaded", setup);
})();
