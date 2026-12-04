// The header slides away soon after you start scrolling down, and back as soon as you scroll up
// (sooner than the theme's own header.autohide, which waits for 400 px and 100 px of scrolling)
(function () {
  var START = 60;     // px from the top before it can hide
  var STEP = 6;       // px of scrolling in one direction that counts as a change of direction
  var last = window.scrollY;
  function header() { return document.querySelector(".md-header"); }
  function busy() {   // never hide it while search or the menu is open
    var s = document.getElementById("__search"), d = document.getElementById("__drawer");
    return (s && s.checked) || (d && d.checked);
  }
  function show(h, hide) {   // the body class moves the sidebar up into the header's space (extra.css)
    h.hidden = hide;
    document.body.classList.toggle("mc-header-hidden", hide);
  }
  // A jump to a section (a sidebar or other link to #section, or opening / refreshing such a link)
  // puts the heading at the very top, so the header gets out of the way for the jump
  var jumping = false, jumpTimer = null;
  function jump() {
    jumping = true;
    clearTimeout(jumpTimer);
    jumpTimer = setTimeout(function () { jumping = false; last = window.scrollY; }, 700);
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("a[href*='#']") : null;
    if (a && a.hash && a.hostname === location.hostname) jump();
  }, true);
  window.addEventListener("hashchange", jump);
  if (location.hash) jump();
  function update() {
    var h = header(), y = window.scrollY;
    if (!h) return;
    if (jumping && y >= START && !busy()) { show(h, true); last = y; return; }
    if (y < START || busy()) { show(h, false); last = y; return; }
    if (y - last > STEP) { show(h, true); last = y; }
    else if (last - y > STEP) { show(h, false); last = y; }
  }
  window.addEventListener("scroll", update, { passive: true });
  document.addEventListener("focusin", function (e) {
    var h = header();
    if (h && h.hidden && e.target && h.contains(e.target)) show(h, false);
  });
  if (typeof document$ !== "undefined" && document$.subscribe) {
    document$.subscribe(function () {
      var h = header();
      if (h && (!location.hash || window.scrollY < START)) show(h, false);
      last = window.scrollY;
    });
  }
})();

// Make the header logo icon and site title act as one Home button: wrap the title text in a link
// synced with the theme's logo href across initial load and instant-navigation transitions.
(function () {
  function setup() {
    var logo = document.querySelector(".md-header__button.md-logo");
    var title = document.querySelector(".md-header__title");
    if (!logo || !title) return;
    var href = logo.getAttribute("href") || ".";
    var label = logo.getAttribute("title") || logo.getAttribute("aria-label") || "Home";

    // Single keyboard Tab stop for the unified Home button (the title link stays visible at all
    // viewport widths, whereas the theme hides the logo icon on narrow screens).
    logo.setAttribute("tabindex", "-1");
    logo.setAttribute("aria-hidden", "true");

    var topics = title.querySelectorAll(".md-header__topic");
    for (var i = 0; i < topics.length; i++) {
      var topic = topics[i];
      var link = topic.querySelector("a.mc-home-link");
      if (!link) {
        var span = topic.querySelector(".md-ellipsis");
        if (!span) continue;
        link = document.createElement("a");
        link.className = "mc-home-link";
        span.parentNode.insertBefore(link, span);
        link.appendChild(span);
      }
      link.setAttribute("href", href);
      link.setAttribute("title", label);
      link.setAttribute("aria-label", label);
      if (i > 0) link.setAttribute("tabindex", "-1");
    }
  }
  if (typeof document$ !== "undefined" && document$.subscribe) document$.subscribe(setup);
  else document.addEventListener("DOMContentLoaded", setup);
})();
