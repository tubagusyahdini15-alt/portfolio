(function () {
  "use strict";
  var data = window.PORTFOLIO_DATA;
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* marquee: duplicate track for seamless loop */
  var track = document.getElementById("marqueeTrack");
  if (track) track.innerHTML += track.innerHTML;

  /* mobile nav */
  var toggle = document.getElementById("navToggle");
  var nav = document.getElementById("siteNav");
  if (toggle && nav) toggle.addEventListener("click", function () {
    var open = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
  });
  if (nav) nav.addEventListener("click", function (e) {
    if (e.target.tagName === "A") { nav.classList.remove("open"); toggle.setAttribute("aria-expanded", "false"); }
  });

  /* scroll reveal */
  function revealInViewport() {
    document.querySelectorAll(".reveal:not(.in)").forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) el.classList.add("in");
    });
  }
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduced) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  }
  /* Safety net: never leave in-viewport content (incl. buttons) invisible
     if IntersectionObserver misfires in a preview/embedded browser. */
  window.setTimeout(revealInViewport, 1200);
  window.addEventListener("load", function () { window.setTimeout(revealInViewport, 400); });

  /* count-up stats */
  document.querySelectorAll("[data-count]").forEach(function (el) {
    var target = parseInt(el.getAttribute("data-count"), 10);
    if (reduced) { el.textContent = target; return; }
    var start = null;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / 1100, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  });

  /* nav scroll-spy */
  var navLinks = nav ? nav.querySelectorAll("a[data-nav]") : [];
  var sections = [];
  navLinks.forEach(function (a) {
    var s = document.getElementById(a.getAttribute("data-nav"));
    if (s) sections.push({ link: a, el: s });
  });
  function spy() {
    var y = window.scrollY + window.innerHeight * 0.35, current = null;
    sections.forEach(function (s) { if (s.el.offsetTop <= y) current = s; });
    navLinks.forEach(function (a) { a.classList.toggle("active", !!current && a === current.link); });
  }
  window.addEventListener("scroll", spy, { passive: true });
  spy();

  /* work grid + filter + lightbox */
  if (!data || !data.works) return;
  var grid = document.getElementById("workGrid");
  if (!grid) return;
  var count = document.getElementById("filterCount");
  var cards = [];
  data.works.forEach(function (w, i) {
    var card = document.createElement("article");
    card.className = "work-card reveal" + (w.category === "landing-page" ? " tall" : (i === 4 ? " wide" : ""));
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", "Lihat " + w.title);
    card.dataset.category = w.category;
    card.dataset.index = i;
    card.innerHTML = '<img src="' + w.image + '" alt="' + w.alt + '" loading="lazy">' +
      '<div class="work-meta"><h3>' + w.title + '</h3><span>' + w.categoryLabel + "</span></div>";
    card.addEventListener("click", function () { openLightbox(i); });
    card.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openLightbox(i); }
    });
    grid.appendChild(card);
    cards.push(card);
  });
  /* reveal dynamically added cards */
  if ("IntersectionObserver" in window && !reduced) {
    var io2 = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io2.unobserve(en.target); }
      });
    }, { threshold: 0.08 });
    cards.forEach(function (c) { io2.observe(c); });
  } else {
    cards.forEach(function (c) { c.classList.add("in"); });
  }
  window.setTimeout(revealInViewport, 1300);

  var visible = data.works.map(function (_, i) { return i; });
  function applyFilter(f) {
    visible = [];
    cards.forEach(function (card, i) {
      var show = f === "semua" || card.dataset.category === f;
      if (show) visible.push(i);
      if (reduced) { card.classList.toggle("hide", !show); return; }
      if (show) {
        card.classList.remove("hide");
        requestAnimationFrame(function () { card.classList.remove("fading"); });
      } else {
        card.classList.add("fading");
        setTimeout(function () { card.classList.add("hide"); }, 320);
      }
    });
    count.textContent = visible.length + " dari " + data.works.length + " karya";
  }
  document.querySelectorAll(".filter-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      document.querySelectorAll(".filter-btn").forEach(function (b) { b.classList.remove("is-active"); });
      btn.classList.add("is-active");
      applyFilter(btn.dataset.filter);
    });
  });
  applyFilter("semua");

  var lightbox = document.getElementById("lightbox");
  var lbImg = document.getElementById("lightboxImg");
  var lbCap = document.getElementById("lightboxCaption");
  var current = 0, lastFocus = null;
  function show(i) {
    current = i;
    var w = data.works[i];
    lbImg.src = w.image; lbImg.alt = w.alt;
    lbCap.textContent = w.title + " — " + w.categoryLabel;
  }
  function openLightbox(i) {
    lastFocus = document.activeElement;
    show(i);
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
    document.getElementById("lightboxClose").focus();
  }
  function closeLightbox() {
    lightbox.hidden = true;
    document.body.style.overflow = "";
    if (lastFocus) lastFocus.focus();
  }
  function stepLightbox(dir) {
    var pos = visible.indexOf(current);
    if (pos === -1) pos = 0;
    show(visible[(pos + dir + visible.length) % visible.length]);
  }
  document.getElementById("lightboxClose").addEventListener("click", closeLightbox);
  document.getElementById("lightboxPrev").addEventListener("click", function () { stepLightbox(-1); });
  document.getElementById("lightboxNext").addEventListener("click", function () { stepLightbox(1); });
  lightbox.addEventListener("click", function (e) { if (e.target === lightbox) closeLightbox(); });
  document.addEventListener("keydown", function (e) {
    if (lightbox.hidden) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") stepLightbox(-1);
    if (e.key === "ArrowRight") stepLightbox(1);
  });
})();
