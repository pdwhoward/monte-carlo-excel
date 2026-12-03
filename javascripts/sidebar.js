// A button in the header that collapses the left sidebar (open by default; remembered)
(function () {
  var KEY = "mc-nav-collapsed";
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
        var c = !document.body.classList.contains("mc-nav-collapsed");
        try { localStorage.setItem(KEY, c ? "1" : "0"); } catch (e) {}
        apply(c);
      });
      inner.insertBefore(b, inner.firstChild);
    }
    var saved = null;
    try { saved = localStorage.getItem(KEY); } catch (e) {}
    apply(saved === "1");
  }
  if (typeof document$ !== "undefined") document$.subscribe(setup);   // (instant navigation)
  else document.addEventListener("DOMContentLoaded", setup);
})();
