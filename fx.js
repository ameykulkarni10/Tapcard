// Tappio interaction layer: ripples, haptics, count-ups, success bursts.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const buzz = ms => { try{ navigator.vibrate?.(ms); }catch(e){} };

  // Ripple + light haptic on taps
  const RIP = '.pri,.sec,.pill,.side-nav button,.crm button,.acts button,.stat,.sw';
  document.addEventListener('pointerdown', e => {
    const b = e.target.closest('button,.sw,[role=button]');
    if(!b || b.disabled) return;
    buzz(6);
    if(still || !b.matches(RIP)) return;
    const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2.2;
    const s = document.createElement('span'); s.className = 'fx-rip';
    s.style.cssText = 'width:'+d+'px;height:'+d+'px;left:'+(e.clientX - r.left - d/2)+'px;top:'+(e.clientY - r.top - d/2)+'px';
    b.classList.add('fx-host'); b.appendChild(s); setTimeout(() => s.remove(), 650);
  }, {passive:true});

  // Numbers count up when the stats tiles are redrawn
  const countUp = root => {
    if(still) return;
    root.querySelectorAll('.stat b').forEach(el => {
      const to = parseInt(el.textContent, 10); if(!(to > 0) || el.dataset.fx == to) return;
      el.dataset.fx = to; const t0 = performance.now(), dur = 700;
      const step = t => { const k = Math.min(1, (t - t0) / dur); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if(k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  };
  const st = document.getElementById('stats');
  if(st) new MutationObserver(() => countUp(st)).observe(st, {childList:true});

  // Status messages pop in
  document.querySelectorAll('.msg').forEach(m => new MutationObserver(() => {
    if(!m.textContent.trim()) return; m.classList.remove('fx-pop'); void m.offsetWidth; m.classList.add('fx-pop');
    if(m.classList.contains('bad')) buzz([20,40,20]);
  }).observe(m, {childList:true, characterData:true, subtree:true}));

  // Success burst: orange sparks from a point (default: centre of screen)
  function burst(x, y){
    buzz([12,30,18]);
    if(still) return;
    x ??= innerWidth / 2; y ??= innerHeight / 2.4;
    const w = document.createElement('div'); w.className = 'fx-burst'; w.style.left = x+'px'; w.style.top = y+'px';
    const ring = document.createElement('i'); ring.className = 'ring'; w.appendChild(ring);
    for(let i = 0; i < 18; i++){
      const p = document.createElement('b'), a = (i / 18) * Math.PI * 2 + Math.random() * .3, dist = 70 + Math.random() * 70;
      p.style.setProperty('--dx', Math.cos(a) * dist + 'px'); p.style.setProperty('--dy', Math.sin(a) * dist + 'px');
      p.style.background = ['#ff5b1f','#ff8a4c','#ffd2bd','#c9c9c6'][i % 4]; p.style.animationDelay = (Math.random() * 60) + 'ms';
      w.appendChild(p);
    }
    document.body.appendChild(w); setTimeout(() => w.remove(), 1000);
  }

  // Card gently follows the phone's tilt when idle (Android; iOS needs a permission prompt, so it's skipped)
  const flip = document.getElementById('flip');
  if(flip && !still && 'DeviceOrientationEvent' in window && typeof DeviceOrientationEvent.requestPermission !== 'function'){
    let base = null, raf = 0;
    addEventListener('deviceorientation', e => {
      if(e.beta == null || flip.classList.contains('tilting') || flip.offsetParent === null) return;
      base ??= {b:e.beta, g:e.gamma};
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const rx = Math.max(-8, Math.min(8, (e.beta - base.b) * -.35)), ry = Math.max(-10, Math.min(10, (e.gamma - base.g) * .45));
        flip.style.setProperty('--rx', rx.toFixed(2)+'deg'); flip.style.setProperty('--ry', ry.toFixed(2)+'deg');
      });
    });
    setInterval(() => { base = null; }, 15000);   // re-centre to however they're holding it now
  }

  window.fx = {burst, buzz};
})();
