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
// section holding the subsection you are reading. The sidebar glides along as you scroll, so the
// highlighted line stays in view (the theme's toc.follow snapped it at every heading).
(function () {
  var observer = null;
  function scroller(el) {   // the sidebar's own scrolling box, never the page
    var e = el.closest(".md-sidebar__scrollwrap");
    return e && e.scrollHeight > e.clientHeight ? e : null;
  }
  // Each frame, ease the sidebar a little toward the place where the highlighted line sits a
  // third of the way down it; this runs while you scroll and while a section slides open, so
  // the sidebar glides along with you rather than jumping
  var running = false;
  function target() {
    var links = document.querySelectorAll(".md-nav--secondary .md-nav__link--active");
    var a = links[links.length - 1];
    if (!a || !a.offsetHeight) return null;
    var box = scroller(a);
    if (!box) return null;
    var r = a.getBoundingClientRect(), b = box.getBoundingClientRect();
    var want = box.scrollTop + (r.top - b.top) - b.height / 3;
    want = Math.max(0, Math.min(want, box.scrollHeight - box.clientHeight));
    return { box: box, want: want };
  }
  var last = 0;
  function step(now) {
    var t = target();
    if (!t) { running = false; return; }
    var d = t.want - t.box.scrollTop;
    if (Math.abs(d) < 0.5) { running = false; return; }
    var dt = last > 0 ? Math.max(0, Math.min(now - last, 500)) : 16;
    last = now;
    var k = 1 - Math.exp(-dt / 120);   // by time, not frames: ~1/4 s to settle
    var delta = Math.abs(d) < 2 ? d : d * k;
    if (Math.abs(delta) < 1) delta = d > 0 ? Math.min(1, d) : Math.max(-1, d);   // avoid integer-scrollTop spin (#182)
    var before = t.box.scrollTop;
    t.box.scrollTop = before + delta;
    if (t.box.scrollTop === before) { running = false; return; }
    requestAnimationFrame(step);
  }
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
  function follow() {
    if (reduceMotion && reduceMotion.matches) {
      var t = target();
      if (t) t.box.scrollTop = t.want;
      return;
    }
    if (!running) { running = true; last = 0; requestAnimationFrame(step); }
  }
  window.addEventListener("scroll", follow, { passive: true });
  function update() {
    var toc = document.querySelector(".md-nav--secondary");
    if (!toc) return;
    var items = toc.querySelectorAll(".md-nav__item");
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      it.classList.toggle("mc-open", !!it.querySelector(".md-nav__link--active"));
    }
    follow();
  }
  function setupSectionKeys() {
    var labels = document.querySelectorAll(".md-nav--primary > .md-nav__list > .md-nav__item--section > label.md-nav__link");
    for (var i = 0; i < labels.length; i++) {
      (function (lbl) {
        var forId = lbl.getAttribute("for");
        var inp = forId ? document.getElementById(forId) : null;
        if (!inp) return;
        lbl.setAttribute("tabindex", "0");
        lbl.setAttribute("role", "button");
        lbl.setAttribute("aria-expanded", inp.checked ? "true" : "false");
        if (!lbl.dataset.mcKeyBound) {
          lbl.dataset.mcKeyBound = "1";
          inp.addEventListener("change", function () {
            lbl.setAttribute("aria-expanded", inp.checked ? "true" : "false");
          });
          lbl.addEventListener("keydown", function (e) {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              e.stopPropagation();
              inp.checked = !inp.checked;
              inp.dispatchEvent(new Event("change", { bubbles: true }));
            }
          });
        }
      })(labels[i]);
    }
  }
  function setup() {
    setupSectionKeys();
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
