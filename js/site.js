(function () {
  "use strict";
  document.documentElement.classList.add("js");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Bar Council disclaimer: shown once per browser */
  var KEY = "db-disclaimer-agreed";
  var modal = document.getElementById("disclaimer");
  var agree = document.getElementById("disclaimer-agree");
  var lastFocus = null;

  function openDisclaimer() {
    lastFocus = document.activeElement;
    modal.hidden = false;
    document.body.classList.add("is-locked");
    agree.focus();
  }
  function closeDisclaimer() {
    modal.hidden = true;
    document.body.classList.remove("is-locked");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  agree.addEventListener("click", function () {
    try { localStorage.setItem(KEY, "1"); } catch (e) {}
    closeDisclaimer();
  });
  modal.addEventListener("keydown", function (e) {
    if (e.key !== "Tab") return;
    var f = modal.querySelectorAll("button, a[href]");
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  var agreed = false;
  try { agreed = localStorage.getItem(KEY) === "1"; } catch (e) {}
  if (!agreed) openDisclaimer();
  document.getElementById("show-disclaimer").addEventListener("click", openDisclaimer);

  /* Header: shadow on scroll, mobile menu */
  var header = document.querySelector(".site-header");
  var onScroll = function () { header.classList.toggle("is-scrolled", window.scrollY > 8); };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  toggle.addEventListener("click", function () {
    var open = nav.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(open));
  });
  nav.addEventListener("click", function (e) {
    if (e.target.closest("a")) {
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
    }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && nav.classList.contains("is-open")) {
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.focus();
    }
  });

  /* Current section in nav */
  var links = Array.prototype.slice.call(nav.querySelectorAll('a[href^="#"]:not(.btn)'));
  if ("IntersectionObserver" in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (l) {
          l.setAttribute("aria-current", l.getAttribute("href") === "#" + en.target.id ? "true" : "false");
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    links.forEach(function (l) {
      var s = document.querySelector(l.getAttribute("href"));
      if (s) spy.observe(s);
    });
  }

  /* Reveal on scroll + count-up */
  function countUp(el) {
    var target = parseInt(el.getAttribute("data-count"), 10);
    if (reduceMotion || !target) return;
    var start = null, dur = 1400;
    function step(t) {
      if (!start) start = t;
      var p = Math.min((t - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased) + "+";
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var items = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add("is-in");
        var n = en.target.querySelector("[data-count]");
        if (n) countUp(n);
        io.unobserve(en.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    items.forEach(function (el, i) {
      el.style.transitionDelay = (i % 4) * 70 + "ms";
      io.observe(el);
    });
  } else {
    items.forEach(function (el) { el.classList.add("is-in"); });
  }

  /* Contact form: inline validation + async submit to Formspree */
  var form = document.querySelector(".contact__form");
  var status = form.querySelector(".form-status");
  var checks = [
    { id: "f-name", ok: function (v) { return v.trim().length > 1; } },
    { id: "f-email", ok: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()); } },
    { id: "f-message", ok: function (v) { return v.trim().length > 5; } }
  ];
  function validate(c) {
    var input = document.getElementById(c.id);
    var err = document.getElementById(c.id + "-err");
    var valid = c.ok(input.value);
    input.setAttribute("aria-invalid", valid ? "false" : "true");
    err.hidden = valid;
    if (valid) input.removeAttribute("aria-errormessage");
    else input.setAttribute("aria-errormessage", c.id + "-err");
    return valid;
  }
  checks.forEach(function (c) {
    document.getElementById(c.id).addEventListener("blur", function () { validate(c); });
  });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var firstBad = null;
    checks.forEach(function (c) {
      if (!validate(c) && !firstBad) firstBad = document.getElementById(c.id);
    });
    if (firstBad) { firstBad.focus(); return; }

    var btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = "Sending…";
    status.className = "form-status";
    status.textContent = "";
    fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } })
      .then(function (r) {
        if (!r.ok) throw new Error("bad");
        form.reset();
        status.className = "form-status is-ok";
        status.textContent = "Thank you. Your message has been received and you will get a reply soon.";
      })
      .catch(function () {
        status.className = "form-status is-err";
        status.textContent = "Your message could not be sent. Please email office@divyanshubhardwaj.in instead.";
      })
      .then(function () {
        btn.disabled = false;
        btn.textContent = "Book a consultation";
      });
  });

  document.getElementById("year").textContent = new Date().getFullYear();
})();
