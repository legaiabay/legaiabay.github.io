/* LearnVulCode — orchestrator: boot, views, launch zoom, settings, routing, keyboard. */
window.LVC = window.LVC || {};

(function () {
  var homeView, exampleView, app, boot, settings, fxLayer;
  var view = 'home', launchedId = null, busy = false;

  function motionOn() { return localStorage.getItem('lvc.motion') !== '0'; }
  function reduced() { return !motionOn(); }
  LVC.reducedMotion = reduced;
  LVC.motionOn = motionOn;
  LVC.isHome = function () { return view === 'home'; };

  /* ---- channel groups: classes (16) vs cve (real-world) ---- */
  LVC.group = 'classes';
  LVC.activeList = function () { return LVC.group === 'cve' ? LVC.cves : LVC.channels; };
  function syncGroupTabs() {
    document.querySelectorAll('.group-tab').forEach(function (b) { b.classList.toggle('active', b.dataset.group === LVC.group); });
  }
  LVC.syncGroupTabs = syncGroupTabs;
  LVC.setGroup = function (g) {
    if (LVC.group === g) return;
    LVC.group = g; syncGroupTabs();
    LVC.home.clearSearch();
    LVC.home.render(); LVC.example.rebuildStrip(); LVC.home.enter();
    LVC.audio.play('whoosh');
  };

  /* stagger the example content in after the launch zoom (quint ease-out) */
  function revealExample() {
    var els = exampleView.querySelectorAll('.ex-desc, .replay-bar, .cve-brief, .cve-stage, .cve-fix, .editors-toolbar, .editors, .anatomy');
    gsap.fromTo(els, { y: 22, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.5, ease: 'power4.out', stagger: 0.06, delay: 0.1, clearProps: 'transform,opacity' });
  }

  /* uniform "cover" scale + center offset to zoom a tile rect to fill the viewport */
  function coverParams(r) {
    var S = Math.max(window.innerWidth / r.width, window.innerHeight / r.height);
    return { S: S, x: window.innerWidth / 2 - (r.left + r.width / 2), y: window.innerHeight / 2 - (r.top + r.height / 2) };
  }

  function parseHash() {
    var m = (location.hash || '').match(/#\/channel\/([a-z0-9]+)/);
    return m ? m[1] : null;
  }
  LVC.setHash = function (id) {
    var h = id ? '#/channel/' + id : '#/';
    if (location.hash !== h) history.replaceState(null, '', h);
  };

  /* ---------- Launch: tile zooms to fullscreen (console channel launch) ---------- */
  function launch(id, tile) {
    var ch = LVC.getChannel(id);
    if (!ch || busy) return;
    LVC.group = ch.isCve ? 'cve' : 'classes';
    syncGroupTabs();
    LVC.example.rebuildStrip();
    var pt = LVC.home.prepareTile(id);
    if (pt) tile = pt;
    LVC.audio.unlock();
    LVC.example.render(ch);
    launchedId = id;
    LVC.setHash(id);

    if (reduced() || !tile) {
      homeView.hidden = true; exampleView.hidden = false;
      gsap.set(exampleView, { opacity: 1 }); view = 'example';
      LVC.audio.play('whoosh'); return;
    }
    busy = true;
    LVC.audio.play('whoosh');
    /* settle any in-flight entrance stagger so the clone starts from a resting tile */
    var grid = document.getElementById('channel-grid');
    if (grid.classList.contains('entering')) {
      var items = gsap.utils.toArray(grid.children);
      gsap.killTweensOf(items);
      gsap.set(items, { clearProps: 'transform,opacity' });
      grid.classList.remove('entering');
    }
    var r = tile.getBoundingClientRect();
    var clone = tile.cloneNode(true);
    clone.classList.add('fx-clone');
    clone.style.setProperty('--acc', ch.accent);
    fxLayer.appendChild(clone);
    var cp = coverParams(r);
    gsap.set(clone, { position: 'absolute', left: r.left, top: r.top, width: r.width, height: r.height, margin: 0, aspectRatio: 'auto', borderRadius: 16, transformOrigin: '50% 50%' });

    exampleView.hidden = false;
    gsap.set(exampleView, { opacity: 0 });
    gsap.to(homeView, { opacity: 0, duration: 0.25, ease: 'power2.in', onComplete: function () { homeView.hidden = true; } });
    /* zoom the channel artwork itself until it fills the screen (console channel launch) */
    gsap.to(clone, {
      scale: cp.S, x: cp.x, y: cp.y, borderRadius: 0,
      duration: 0.5, ease: 'power2.in',
      onComplete: function () {
        view = 'example';
        /* brief hold at fullscreen, then reveal the lesson over the zoomed channel */
        gsap.to(exampleView, { opacity: 1, duration: 0.25, delay: 0.1 });
        revealExample();
        gsap.to(clone, { opacity: 0, duration: 0.3, delay: 0.1, onComplete: function () { clone.remove(); busy = false; } });
      }
    });
  }
  LVC.launch = launch;

  /* ---------- Back: reverse zoom to the tile ---------- */
  function goHome() {
    if (view === 'home' || busy) return;
    LVC.replay.stop();
    LVC.audio.play('pop');
    LVC.setHash(null);
    var tile = LVC.home.tileFor(launchedId);
    homeView.hidden = false;
    gsap.set(homeView, { opacity: 0 });

    if (reduced() || !tile) {
      exampleView.hidden = true; gsap.to(homeView, { opacity: 1, duration: 0.2 }); view = 'home'; return;
    }
    busy = true;
    var r = tile.getBoundingClientRect();
    var clone = tile.cloneNode(true);
    clone.classList.add('fx-clone');
    clone.style.setProperty('--acc', (LVC.getChannel(launchedId) || {}).accent || '#12a7e8');
    fxLayer.appendChild(clone);
    var cp = coverParams(r);
    /* start fullscreen-cover, then zoom back out into the tile */
    gsap.set(clone, { position: 'absolute', left: r.left, top: r.top, width: r.width, height: r.height, margin: 0, aspectRatio: 'auto', transformOrigin: '50% 50%', scale: cp.S, x: cp.x, y: cp.y, borderRadius: 0, opacity: 1 });
    gsap.to(exampleView, { opacity: 0, duration: 0.2, onComplete: function () { exampleView.hidden = true; } });
    gsap.to(clone, {
      scale: 1, x: 0, y: 0, borderRadius: 16,
      duration: 0.45, ease: 'power2.inOut',
      onComplete: function () {
        view = 'home';
        gsap.to(homeView, { opacity: 1, duration: 0.25 });
        gsap.to(clone, { opacity: 0, duration: 0.2, onComplete: function () { clone.remove(); busy = false; } });
        LVC.home.focusById(launchedId);
      }
    });
  }
  LVC.goHome = goHome;

  /* ---------- Settings overlay ---------- */
  function cursorOn() { return localStorage.getItem('lvc.cursor') === '1'; }
  function applyCursor() { document.body.classList.toggle('wii-cursor', cursorOn()); }
  function applyMotion() { document.body.classList.toggle('no-motion', !motionOn()); }

  function openSettings() {
    var st = LVC.audio.getState();
    document.getElementById('set-music').checked = st.bgm;
    document.getElementById('set-sfx').checked = st.sfx;
    document.getElementById('set-cursor').checked = cursorOn();
    document.getElementById('set-motion').checked = motionOn();
    document.getElementById('set-vol').value = st.vol;
    settings.hidden = false;
    LVC.audio.play('pop');
    document.getElementById('settings-close').focus();
  }
  function closeSettings() { settings.hidden = true; LVC.audio.play('pop'); }

  function initSettings() {
    document.getElementById('wii-btn').addEventListener('click', openSettings);
    document.getElementById('settings-close').addEventListener('click', closeSettings);
    settings.addEventListener('click', function (e) { if (e.target === settings) closeSettings(); });
    document.getElementById('set-music').addEventListener('change', function () { LVC.audio.setBgm(this.checked); });
    document.getElementById('set-sfx').addEventListener('change', function () { LVC.audio.setSfx(this.checked); });
    document.getElementById('set-cursor').addEventListener('change', function () {
      localStorage.setItem('lvc.cursor', this.checked ? '1' : '0'); applyCursor(); LVC.audio.play('tick');
    });
    document.getElementById('set-motion').addEventListener('change', function () {
      localStorage.setItem('lvc.motion', this.checked ? '1' : '0'); applyMotion(); LVC.audio.play('tick');
    });
    document.getElementById('set-vol').addEventListener('input', function () { LVC.audio.setVolume(parseFloat(this.value)); });
    document.getElementById('set-boot').addEventListener('click', function () {
      localStorage.removeItem('lvc.boot'); closeSettings(); showBoot();
    });
  }

  /* ---------- Boot screen ---------- */
  function showBoot() {
    boot.hidden = false; app.setAttribute('aria-hidden', 'true');
    document.getElementById('boot-continue').focus();
  }
  function dismissBoot() {
    if (boot.hidden) return;
    LVC.audio.unlock(); LVC.audio.play('chime');
    gsap.to(boot, { opacity: 0, duration: 0.4, onComplete: function () { boot.hidden = true; gsap.set(boot, { opacity: 1 }); } });
    app.setAttribute('aria-hidden', 'false');
    var id = parseHash();
    gsap.fromTo(homeView, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'power2.out' });
    if (id && LVC.getChannel(id)) {
      setTimeout(function () { launch(id, LVC.home.tileFor(id)); }, 300);
    } else {
      LVC.home.enter();
    }
  }

  /* ---------- Global keyboard ---------- */
  function onKey(e) {
    if (!boot.hidden) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); dismissBoot(); }
      return;
    }
    if (e.key === 'Escape') {
      if (!settings.hidden) closeSettings();
      else if (view === 'example') goHome();
      return;
    }
    if (view === 'example' && !e.target.closest('input,textarea')) {
      var ids = LVC.activeList().map(function (c) { return c.id; });
      var i = ids.indexOf(launchedId);
      if (e.key === 'ArrowRight' && i < ids.length - 1) { e.preventDefault(); LVC.example.switchTo(ids[i + 1], 1); }
      else if (e.key === 'ArrowLeft' && i > 0) { e.preventDefault(); LVC.example.switchTo(ids[i - 1], -1); }
    }
  }

  /* ---------- Routing ---------- */
  function onHash() {
    var id = parseHash();
    if (id && LVC.getChannel(id)) {
      if (view === 'home') launch(id, LVC.home.tileFor(id));
      else if (launchedId !== id) LVC.example.switchTo(id);
    } else if (view === 'example') goHome();
  }

  function init() {
    homeView = document.getElementById('home-view');
    exampleView = document.getElementById('example-view');
    app = document.getElementById('app');
    boot = document.getElementById('boot');
    settings = document.getElementById('settings');
    fxLayer = document.getElementById('fx-layer');

    gsap.registerPlugin(Flip);
    LVC.home.init();
    LVC.example.init();
    LVC.replay.init();
    initSettings();
    applyCursor();
    applyMotion();

    document.getElementById('boot-continue').addEventListener('click', dismissBoot);
    document.getElementById('back-btn').addEventListener('click', goHome);
    document.addEventListener('keydown', onKey);
    window.addEventListener('hashchange', onHash);

    /* unlock audio on first gesture if boot was skipped */
    var unlockOnce = function () { LVC.audio.unlock(); window.removeEventListener('pointerdown', unlockOnce); window.removeEventListener('keydown', unlockOnce); };
    window.addEventListener('pointerdown', unlockOnce);
    window.addEventListener('keydown', unlockOnce);

    /* safety warning always shows on every visit; it is also the audio-unlock gesture */
    showBoot();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
