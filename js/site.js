(function () {
  "use strict";
  var d = document, root = d.documentElement;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasIO = "IntersectionObserver" in window;

  /* hero entrance, after the fonts are in */
  function ready() {
    var hero = d.querySelector(".hero");
    if (!hero) return;
    requestAnimationFrame(function () { requestAnimationFrame(function () { hero.classList.add("is-ready"); }); });
  }
  if (root.classList.contains("fl-wait")) root.addEventListener("flready", ready, { once: true });
  else ready();

  /* header turns solid once the first screen is passed */
  var hdr = d.getElementById("hdr");
  var sent = d.querySelector(".sent");
  if (hdr && sent && hasIO) {
    new IntersectionObserver(function (es) {
      hdr.classList.toggle("is-solid", !es[0].isIntersecting);
    }).observe(sent);
  }

  /* drawer */
  var burger = d.querySelector(".hdr__burger");
  var drawer = d.getElementById("drawer");
  if (burger && drawer) {
    var closeBtn = drawer.querySelector(".drawer__close");
    var setNav = function (open, restore) {
      drawer.classList.toggle("is-open", open);
      root.classList.toggle("nav-open", open);
      burger.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) closeBtn.focus(); else if (restore) burger.focus();
    };
    burger.addEventListener("click", function () { setNav(true); });
    closeBtn.addEventListener("click", function () { setNav(false, true); });
    drawer.addEventListener("click", function (e) {
      var a = e.target.closest("a");
      if (a) setNav(false);
    });
    d.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && drawer.classList.contains("is-open")) setNav(false, true);
    });
    window.matchMedia("(min-width:960px)").addEventListener("change", function (m) { if (m.matches) setNav(false); });
  }

  /* reveal on scroll */
  var rv = [].slice.call(d.querySelectorAll(".rv, .status"));
  if (rv.length) {
    if (!hasIO || reduce) {
      rv.forEach(function (el) { el.classList.add("in"); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        var n = 0;
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          en.target.style.transitionDelay = Math.min(n * 70, 280) + "ms";
          en.target.classList.add("in");
          io.unobserve(en.target);
          n++;
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
      rv.forEach(function (el) { io.observe(el); });
    }
  }

  /* love people / love coffee switch */
  var sw = d.querySelector(".switch");
  if (sw) {
    var stage = d.getElementById("stage");
    var sets = [].slice.call(stage.querySelectorAll(".set"));
    var titles = [].slice.call(d.querySelectorAll("[data-title]"));
    var btns = [].slice.call(sw.querySelectorAll("button"));
    var cur = "people";
    window.__toggleCount = 0;
    var show = function (name) {
      if (name === cur) return;
      cur = name;
      window.__toggleCount++;
      sets.forEach(function (s) {
        var on = s.getAttribute("data-set") === name;
        s.classList.toggle("is-off", !on);
        s.setAttribute("aria-hidden", on ? "false" : "true");
      });
      titles.forEach(function (t) {
        var on = t.getAttribute("data-title") === name;
        t.classList.toggle("is-off", !on);
        t.setAttribute("aria-hidden", on ? "false" : "true");
      });
      btns.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-set") === name ? "true" : "false"); });
    };
    btns.forEach(function (b) {
      b.addEventListener("click", function () { show(b.getAttribute("data-set")); });
      b.addEventListener("keydown", function (e) {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        e.preventDefault();
        var next = e.key === "ArrowRight" ? "coffee" : "people";
        show(next);
        btns.filter(function (x) { return x.getAttribute("data-set") === next; })[0].focus();
      });
    });
    var sx = 0, sy = 0, tracking = false;
    stage.addEventListener("touchstart", function (e) {
      if (e.touches.length !== 1) { tracking = false; return; }
      sx = e.touches[0].clientX; sy = e.touches[0].clientY; tracking = true;
    }, { passive: true });
    stage.addEventListener("touchend", function (e) {
      if (!tracking) return;
      tracking = false;
      var t = e.changedTouches[0];
      var dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) show(dx < 0 ? "coffee" : "people");
    }, { passive: true });
  }

  /* menu chips */
  var chipBar = d.querySelector(".chips__in");
  if (chipBar) {
    var chips = [].slice.call(chipBar.querySelectorAll(".chip"));
    var secs = chips.map(function (c) { return d.querySelector(c.getAttribute("href")); });
    var activate = function (i) {
      chips.forEach(function (c, k) { c.setAttribute("aria-current", k === i ? "true" : "false"); });
      var c = chips[i];
      var left = c.offsetLeft - (chipBar.clientWidth - c.offsetWidth) / 2;
      if (chipBar.scrollWidth > chipBar.clientWidth) chipBar.scrollTo({ left: left, behavior: reduce ? "auto" : "smooth" });
    };
    chips.forEach(function (c, i) { c.addEventListener("click", function () { activate(i); lock = Date.now(); }); });
    var lock = 0;
    var hh = function () { return (parseInt(getComputedStyle(root).getPropertyValue("--hdr"), 10) || 70) + 84; };
    if (hasIO) {
      var visible = {};
      var so = new IntersectionObserver(function (es) {
        es.forEach(function (en) { visible[secs.indexOf(en.target)] = en.isIntersecting; });
        if (Date.now() - lock < 900) return;
        for (var i = secs.length - 1; i >= 0; i--) { if (visible[i]) { activate(i); break; } }
      }, { rootMargin: "-" + hh() + "px 0px -55% 0px" });
      secs.forEach(function (s) { if (s) so.observe(s); });
    }
  }

  /* open now, Cairo time */
  var status = d.getElementById("status");
  if (status) {
    var close = { 0: 1440, 1: 1440, 2: 1440, 3: 1440, 4: 1500, 5: 1500, 6: 1440 };
    var OPEN = 420;
    var fmt = function (mins) {
      var h = Math.floor(mins / 60) % 24, ap = h >= 12 ? "pm" : "am";
      h = h % 12; if (h === 0) h = 12;
      return h + " " + ap;
    };
    var cairo = function () {
      var p = {};
      new Intl.DateTimeFormat("en-US", { timeZone: "Africa/Cairo", weekday: "short", hour: "numeric", minute: "numeric", hourCycle: "h23" })
        .formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
      var wd = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[p.weekday];
      return { wd: wd, m: (parseInt(p.hour, 10) % 24) * 60 + parseInt(p.minute, 10) };
    };
    var render = function () {
      var t = cairo(), y = (t.wd + 6) % 7, txt;
      if (close[y] > 1440 && t.m < close[y] - 1440) txt = "Open now until " + fmt(close[y]);
      else if (t.m >= OPEN && t.m < close[t.wd]) txt = "Open now until " + fmt(close[t.wd]);
      else txt = "Closed now, opens at " + fmt(OPEN);
      if (status.textContent !== txt) status.textContent = txt;
    };
    render();
    setInterval(render, 60000);
  }
})();
