(function(){
  var els = document.querySelectorAll('.reveal');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!('IntersectionObserver' in window) || reduce) {
    for (var i = 0; i < els.length; i++) els[i].classList.add('is-in');
  } else {
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    for (var k = 0; k < els.length; k++) io.observe(els[k]);
  }

  var bar = document.querySelector('.progress');
  if (bar) {
    if (reduce) { bar.parentNode.removeChild(bar); }
    else {
      var tick = function(){
        var h = document.documentElement.scrollHeight - window.innerHeight;
        var p = h > 0 ? Math.min(1, Math.max(0, window.scrollY / h)) : 0;
        bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      };
      window.addEventListener('scroll', tick, {passive:true});
      window.addEventListener('resize', tick);
      tick();
    }
  }

  if (!reduce) {
    var btns = document.querySelectorAll('.btn--primary');
    for (var b = 0; b < btns.length; b++) {
      (function(btn){
        var raf = null, tx = 0, ty = 0;
        var apply = function(){
          btn.style.setProperty('--mx', tx.toFixed(2) + 'px');
          btn.style.setProperty('--my', ty.toFixed(2) + 'px');
          raf = null;
        };
        var queue = function(){ if (!raf) raf = requestAnimationFrame(apply); };
        btn.addEventListener('pointermove', function(e){
          var r = btn.getBoundingClientRect();
          tx = ((e.clientX - r.left) / r.width - 0.5) * 7;
          ty = ((e.clientY - r.top) / r.height - 0.5) * 5;
          queue();
        });
        var reset = function(){ tx = 0; ty = 0; queue(); };
        btn.addEventListener('pointerleave', reset);
        btn.addEventListener('pointercancel', reset);
        btn.addEventListener('blur', reset);
      })(btns[b]);
    }
  }

  /* CV slot: the download appears the moment the PDF exists at assets/cv/Emiel Halim Fahmy Saad - Updated CV.pdf */
  var cvs = document.querySelectorAll('[data-cv]');
  if (cvs.length) {
    fetch('assets/cv/Emiel%20Halim%20Fahmy%20Saad%20-%20Updated%20CV.pdf', {method: 'HEAD'}).then(function(r){
      if (!r || !r.ok) return;
      for (var c = 0; c < cvs.length; c++) {
        cvs[c].setAttribute('href', 'assets/cv/Emiel%20Halim%20Fahmy%20Saad%20-%20Updated%20CV.pdf');
        cvs[c].setAttribute('download', 'Emiel Halim Fahmy Saad - Updated CV.pdf');
        cvs[c].hidden = false;
      }
    }).catch(function(){});
  }
})();

/* Service worker: installable app, offline copy of the site, clean updates. */
(function(){
  if (!('serviceWorker' in navigator)) return;
  var hadController = !!navigator.serviceWorker.controller;
  var reloading = false;

  navigator.serviceWorker.addEventListener('controllerchange', function(){
    if (!hadController || reloading) return;
    reloading = true;
    window.location.reload();
  });

  window.addEventListener('load', function(){
    navigator.serviceWorker.register('sw.js').then(function(reg){
      function offerUpdate(worker){
        if (!worker) return;
        worker.addEventListener('statechange', function(){
          if (worker.state === 'installed' && navigator.serviceWorker.controller) {
            worker.postMessage({type: 'SKIP_WAITING'});
          }
        });
      }
      offerUpdate(reg.installing);
      reg.addEventListener('updatefound', function(){ offerUpdate(reg.installing); });
      reg.update().catch(function(){});
    }).catch(function(){});
  });
})();
