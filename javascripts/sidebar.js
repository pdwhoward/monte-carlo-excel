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

// Only the part of the sidebar you are in is open: the major section holding the current page
// (the theme ticks its box; click another section's title to open it too), and on the page, the
// section holding the subsection you are reading. The sidebar follows you smoothly, scrolling
// only when the highlighted line would leave its view (the theme's toc.follow re-centred it
// at every heading, instantly while you scrolled, so it jumped).
(function () {
  var timer = null, observer = null;
  function scroller(el) {
    for (var e = el.parentElement; e; e = e.parentElement) {
      var o = getComputedStyle(e).overflowY;
      if ((o === "auto" || o === "scroll") && e.scrollHeight > e.clientHeight) return e;
    }
    return null;
  }
  function follow() {
    var links = document.querySelectorAll(".md-nav--secondary .md-nav__link--active");
    var a = links[links.length - 1];
    if (!a || !a.offsetHeight) return;
    var box = scroller(a);
    if (!box) return;
    var r = a.getBoundingClientRect(), b = box.getBoundingClientRect(), pad = 48, dy = 0;
    if (r.top < b.top + pad) dy = r.top - (b.top + pad);
    else if (r.bottom > b.bottom - pad) dy = r.bottom - (b.bottom - pad);
    if (Math.abs(dy) > 1) box.scrollBy({ top: dy, behavior: "smooth" });
  }
  function update() {
    var toc = document.querySelector(".md-nav--secondary");
    if (!toc) return;
    var items = toc.querySelectorAll(".md-nav__item");
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      it.classList.toggle("mc-open", !!it.querySelector(".md-nav__link--active"));
    }
    clearTimeout(timer);
    timer = setTimeout(follow, 320);   // after a section has finished opening (extra.css)
  }
  function setup() {
    if (observer) observer.disconnect();
    var toc = document.querySelector(".md-nav--secondary");
    if (!toc) return;
    observer = new MutationObserver(update);
    observer.observe(toc, { attributes: true, attributeFilter: ["class"], subtree: true });
    update();
  }
  if (typeof document$ !== "undefined") document$.subscribe(setup);
  else document.addEventListener("DOMContentLoaded", setup);
})();
