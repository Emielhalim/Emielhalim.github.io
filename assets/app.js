(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- reveal on scroll ---- */
  var els = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window) || reduce) {
    for (var i = 0; i < els.length; i++) els[i].classList.add('is-in');
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    for (var k = 0; k < els.length; k++) io.observe(els[k]);
  }

  /* ---- numbers that count up when they come into view ---- */
  function paint(el, value) {
    var prefix = el.getAttribute('data-prefix') || '';
    var suffix = el.getAttribute('data-suffix') || '';
    var text = Math.round(value).toLocaleString('en-US');
    el.textContent = prefix + text + suffix;
  }
  function run(el) {
    var target = parseFloat(el.getAttribute('data-count')) || 0;
    if (reduce) { paint(el, target); return; }
    var dur = parseInt(el.getAttribute('data-duration') || '1100', 10);
    var t0 = null;
    function step(ts) {
      if (t0 === null) t0 = ts;
      var p = Math.min(1, (ts - t0) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      paint(el, target * eased);
      if (p < 1) requestAnimationFrame(step);
      else paint(el, target);
    }
    requestAnimationFrame(step);
  }
  var counters = document.querySelectorAll('[data-count]');
  if (!('IntersectionObserver' in window) || reduce) {
    for (var c = 0; c < counters.length; c++) paint(counters[c], parseFloat(counters[c].getAttribute('data-count')));
  } else {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { run(e.target); cio.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.4 });
    for (var d = 0; d < counters.length; d++) cio.observe(counters[d]);
  }

  /* ---- the instrument panel boots once ---- */
  var panel = document.querySelector('.panel');
  if (panel) {
    var go = function () { panel.classList.add('is-live'); };
    if (reduce) { go(); }
    else { setTimeout(go, 180); }
  }

  /* ---- scroll progress ---- */
  var bar = document.querySelector('.progress');
  if (bar) {
    if (reduce) { bar.parentNode.removeChild(bar); }
    else {
      var tick = function () {
        var h = document.documentElement.scrollHeight - window.innerHeight;
        var p = h > 0 ? Math.min(1, Math.max(0, window.scrollY / h)) : 0;
        bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      };
      window.addEventListener('scroll', tick, { passive: true });
      window.addEventListener('resize', tick);
      tick();
    }
  }

  /* ---- primary button: a small magnetic pull ---- */
  if (!reduce && window.matchMedia('(hover: hover)').matches) {
    var btns = document.querySelectorAll('.btn--primary');
    for (var b = 0; b < btns.length; b++) {
      (function (btn) {
        var raf = null, tx = 0, ty = 0;
        var apply = function () {
          btn.style.transform = 'translate3d(' + tx.toFixed(2) + 'px,' + (ty - 2).toFixed(2) + 'px,0)';
          raf = null;
        };
        var queue = function () { if (!raf) raf = requestAnimationFrame(apply); };
        btn.addEventListener('pointermove', function (e) {
          var r = btn.getBoundingClientRect();
          tx = ((e.clientX - r.left) / r.width - 0.5) * 6;
          ty = ((e.clientY - r.top) / r.height - 0.5) * 4;
          queue();
        });
        var reset = function () { tx = 0; ty = 0; btn.style.transform = ''; };
        btn.addEventListener('pointerleave', reset);
        btn.addEventListener('pointercancel', reset);
        btn.addEventListener('blur', reset);
      })(btns[b]);
    }
  }

  /* ---- CV slot: shown only if the PDF is there ---- */
  var cvs = document.querySelectorAll('[data-cv]');
  if (cvs.length) {
    fetch('assets/cv/Emiel%20Halim%20Fahmy%20Saad%20-%20Updated%20CV.pdf', { method: 'HEAD' }).then(function (r) {
      if (!r || !r.ok) return;
      for (var c2 = 0; c2 < cvs.length; c2++) {
        cvs[c2].setAttribute('href', 'assets/cv/Emiel%20Halim%20Fahmy%20Saad%20-%20Updated%20CV.pdf');
        cvs[c2].setAttribute('download', 'Emiel Halim Fahmy Saad - Updated CV.pdf');
        cvs[c2].hidden = false;
      }
    }).catch(function () {});
  }
})();

/* ---- installable app, offline copy, clean updates ---- */
(function () {
  if (!('serviceWorker' in navigator)) return;
  var hadController = !!navigator.serviceWorker.controller;
  var reloading = false;

  navigator.serviceWorker.addEventListener('controllerchange', function () {
    if (!hadController || reloading) return;
    reloading = true;
    window.location.reload();
  });

  window.addEventListener('load', function () {
    navigator.serviceWorker.register('sw.js').then(function (reg) {
      function offerUpdate(worker) {
        if (!worker) return;
        worker.addEventListener('statechange', function () {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) {
            worker.postMessage({ type: 'SKIP_WAITING' });
          }
        });
      }
      offerUpdate(reg.installing);
      reg.addEventListener('updatefound', function () { offerUpdate(reg.installing); });
      reg.update().catch(function () {});
    }).catch(function () {});
  });
})();

/* ---- email buttons: open a mail app, and cover the desktop that has none ---- */
(function () {
  if (!window.matchMedia) return;
  /* phones always have a mail app behind mailto; nothing to cover there */
  if (window.matchMedia('(hover:none)').matches) return;

  var TO = 'emielehalim18@gmail.com';
  var WEBMAIL = 'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(TO) +
    '&su=' + encodeURIComponent('Portfolio enquiry');

  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href^="mailto:"]') : null;
    if (!a) return;

    /* opened here, inside the click, so the browser does not treat it as a popup */
    var spare = window.open('about:blank', '_blank');

    var handedOff = false;
    var mark = function () { handedOff = true; };
    window.addEventListener('blur', mark);
    document.addEventListener('visibilitychange', mark);

    setTimeout(function () {
      window.removeEventListener('blur', mark);
      document.removeEventListener('visibilitychange', mark);
      if (handedOff || document.hidden) {
        if (spare && !spare.closed) spare.close();
        return;
      }
      if (spare && !spare.closed) {
        try { spare.location.href = WEBMAIL; return; } catch (err) { spare.close(); }
      }
      window.location.href = WEBMAIL;
    }, 1200);
  });
})();
