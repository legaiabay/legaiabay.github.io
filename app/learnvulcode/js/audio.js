/* LearnVulCode — Web Audio synthesis engine.
 * All sounds are ORIGINAL, generated in real time (no third-party assets, no audio files).
 * SFX default ON, BGM default OFF. AudioContext unlocks on first user gesture (boot screen).
 */
window.LVC = window.LVC || {};

(function () {
  var ctx = null, master = null, sfxBus = null, bgmBus = null, noiseBuf = null;
  var state = {
    sfx: localStorage.getItem('lvc.sfx') !== '0',
    bgm: localStorage.getItem('lvc.bgm') !== '0',
    vol: parseFloat(localStorage.getItem('lvc.vol') || '0.8')
  };
  var bgmTimer = null, bgmStep = 0, bgmNextTime = 0, bgmPlaying = false;
  var lastBlip = 0;

  var BPM = 112, STEP = 60 / BPM / 2; /* swung 8th notes */
  var SWING = STEP * 0.18;
  var TOTAL_STEPS = 224; /* 28 bars x 8 eighths = ~60s: intro4 + verse8 + chorus8 + outro8 */
  /* Original lounge / bossa "shop muzak" progression: I - vi - ii - V */
  var CHORDS = [
    [261.63, 329.63, 392.00, 493.88], /* Cmaj7 */
    [220.00, 261.63, 329.63, 392.00], /* Am7   */
    [293.66, 349.23, 440.00, 523.25], /* Dm7   */
    [196.00, 246.94, 293.66, 349.23]  /* G7    */
  ];
  var BASS = [65.41, 55.00, 73.42, 98.00];
  var M_INTRO = [
    null, null, null, null, 659.25, null, null, null,
    null, null, 783.99, null, null, null, null, null,
    null, null, null, null, 880.00, null, 783.99, null,
    659.25, null, null, null, 587.33, null, null, null
  ];
  var M_VERSE = [
    659.25, null, 783.99, null, 880.00, null, 783.99, 659.25,
    523.25, null, 659.25, null, 783.99, null, 659.25, null,
    587.33, null, 698.46, null, 880.00, null, 698.46, 587.33,
    493.88, null, 587.33, null, 783.99, null, 698.46, 587.33,
    659.25, null, 783.99, null, 1046.50, null, 987.77, 783.99,
    440.00, null, 523.25, null, 659.25, null, 523.25, 440.00,
    698.46, null, 880.00, null, 1174.66, null, 1046.50, 880.00,
    783.99, null, 493.88, null, 587.33, null, 493.88, 392.00
  ];
  var M_CHORUS = [
    783.99, null, 1046.50, null, 1318.51, null, 1174.66, 1046.50,
    880.00, null, 1046.50, null, 1318.51, null, 1046.50, 880.00,
    880.00, null, 1174.66, null, 1396.91, null, 1318.51, 1174.66,
    987.77, null, 1174.66, null, 1567.98, null, 1396.91, 1174.66,
    1318.51, null, 1174.66, 1046.50, null, 783.99, null, 1046.50, null,
    1318.51, null, 1046.50, 880.00, null, 659.25, null, 880.00, null,
    1396.91, null, 1318.51, 1174.66, null, 880.00, null, 1174.66, null,
    1567.98, null, 1396.91, 1174.66, null, 493.88, null, 783.99, null
  ];
  var M_OUTRO = [
    659.25, null, 783.99, null, 880.00, null, 783.99, 659.25,
    523.25, null, 659.25, null, 783.99, null, 659.25, null,
    587.33, null, 698.46, null, 880.00, null, 698.46, 587.33,
    493.88, null, 587.33, null, 783.99, null, 698.46, 587.33,
    659.25, null, 783.99, null, 1046.50, null, 987.77, 783.99,
    440.00, null, 523.25, null, 659.25, null, 523.25, null,
    null, null, null, null, null, null, null, null,
    null, null, null, null, null, null, null, null
  ];
  var MELODY = M_INTRO.concat(M_VERSE, M_CHORUS, M_OUTRO);

  function ensure() {
    if (ctx) return true;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = state.vol; master.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.gain.value = state.sfx ? 1 : 0; sfxBus.connect(master);
    bgmBus = ctx.createGain(); bgmBus.gain.value = 0; bgmBus.connect(master);
    /* white-noise buffer for whoosh / thud */
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    var d = noiseBuf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }

  function unlock() {
    if (!ensure()) return;
    if (ctx.state === 'suspended') ctx.resume();
    if (state.bgm && !bgmPlaying) startBgm();
  }

  function env(g, t, a, peak, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }

  function tone(type, f0, f1, t, dur, peak, dest) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(g, t, 0.006, peak, dur);
    o.connect(g); g.connect(dest || sfxBus);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function noise(t, dur, peak, filterType, f0, f1, q) {
    var src = ctx.createBufferSource(); src.buffer = noiseBuf;
    var filt = ctx.createBiquadFilter(); filt.type = filterType; filt.Q.value = q || 1;
    filt.frequency.setValueAtTime(f0, t);
    if (f1) filt.frequency.exponentialRampToValueAtTime(f1, t + dur);
    var g = ctx.createGain(); env(g, t, 0.01, peak, dur);
    src.connect(filt); filt.connect(g); g.connect(sfxBus);
    src.start(t); src.stop(t + dur + 0.02);
  }

  function playSfx(name) {
    if (!state.sfx || !ensure() || ctx.state !== 'running') return;
    var t = ctx.currentTime;
    switch (name) {
      case 'blip':
        if (t - lastBlip < 0.04) return; lastBlip = t;
        tone('triangle', 760, 1040, t, 0.07, 0.16); break;
      case 'pop':
        tone('sine', 540, 300, t, 0.10, 0.22); break;
      case 'whoosh':
        noise(t, 0.34, 0.20, 'bandpass', 500, 3200, 1.2);
        tone('sine', 300, 720, t, 0.30, 0.08); break;
      case 'thud':
        tone('sine', 130, 58, t, 0.14, 0.28);
        noise(t, 0.08, 0.10, 'lowpass', 400, 160, 0.7); break;
      case 'tick':
        tone('square', 1180, 1180, t, 0.03, 0.05); break;
      case 'alarm':
        tone('triangle', 880, 440, t, 0.26, 0.16);
        tone('triangle', 660, 330, t + 0.05, 0.24, 0.10); break;
      case 'chime':
        tone('sine', 784.0, 784.0, t, 0.5, 0.16);
        tone('sine', 1046.5, 1046.5, t + 0.07, 0.55, 0.13);
        tone('sine', 1568.0, 1568.0, t + 0.07, 0.4, 0.05); break;
      case 'spin':
        noise(t, 0.5, 0.12, 'bandpass', 800, 2600, 2);
        tone('sine', 400, 900, t, 0.45, 0.07); break;
    }
  }

  /* ---- BGM: sparse pluck melody + soft chord pad ---- */
  /* ---- BGM: ~60s arranged lounge/bossa tune (intro / verse / chorus / outro) ---- */
  function epiano(freqs, t, dec) {
    dec = dec || 0.42;
    freqs.forEach(function (f) {
      var o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), g2 = ctx.createGain(), lp = ctx.createBiquadFilter();
      o.type = 'triangle'; o.frequency.value = f;
      o2.type = 'sine'; o2.frequency.value = f * 2; g2.gain.value = 0.25;
      lp.type = 'lowpass'; lp.frequency.value = 3200;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.085, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dec);
      o.connect(g); o2.connect(g2); g2.connect(g); g.connect(lp); lp.connect(bgmBus);
      o.start(t); o.stop(t + dec + 0.1); o2.start(t); o2.stop(t + dec + 0.1);
    });
  }

  function bassNote(f, t, dec) {
    dec = dec || 0.34;
    var o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
    o.type = 'sine'; o.frequency.value = f;
    lp.type = 'lowpass'; lp.frequency.value = 600;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.17, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dec);
    o.connect(lp); lp.connect(g); g.connect(bgmBus);
    o.start(t); o.stop(t + dec + 0.1);
  }

  function shaker(t, accent) {
    var src = ctx.createBufferSource(); src.buffer = noiseBuf;
    var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 6500;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(accent ? 0.05 : 0.028, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    src.connect(hp); hp.connect(g); g.connect(bgmBus);
    src.start(t); src.stop(t + 0.08);
  }

  function rim(t) {
    var src = ctx.createBufferSource(); src.buffer = noiseBuf;
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1900; bp.Q.value = 6;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.06, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    src.connect(bp); bp.connect(g); g.connect(bgmBus);
    src.start(t); src.stop(t + 0.06);
  }

  function hat(t) {
    var src = ctx.createBufferSource(); src.buffer = noiseBuf;
    var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 8000;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.04, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    src.connect(hp); hp.connect(g); g.connect(bgmBus);
    src.start(t); src.stop(t + 0.16);
  }

  function lead(f, t, dec) {
    dec = dec || 0.30;
    var o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), g2 = ctx.createGain(), lp = ctx.createBiquadFilter();
    o.type = 'triangle'; o.frequency.value = f;
    o2.type = 'sine'; o2.frequency.value = f; o2.detune.value = 6; g2.gain.value = 0.5;
    lp.type = 'lowpass'; lp.frequency.value = 4200;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.12, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dec);
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(lp); lp.connect(bgmBus);
    o.start(t); o.stop(t + dec + 0.1); o2.start(t); o2.stop(t + dec + 0.1);
  }

  function scheduleStep(step, t) {
    var bar = Math.floor(step / 8), pos = step % 8;
    var sec = bar < 4 ? 0 : bar < 12 ? 1 : bar < 20 ? 2 : 3; /* intro / verse / chorus / outro */
    var lastBar = bar === 27;
    if (pos % 2 === 1) t += SWING;

    /* percussion */
    if (sec === 0) { if (pos === 2 || pos === 6) shaker(t, false); }
    else if (sec === 3) { if (bar < 26 && pos % 2 === 0) shaker(t, false); if (bar < 26 && (pos === 3 || pos === 6)) rim(t); }
    else { shaker(t, pos % 2 === 1); if (pos === 3 || pos === 6) rim(t); if (sec === 2 && pos === 4) hat(t); }

    /* harmony + bass */
    if (lastBar) {
      if (pos === 0) { epiano(CHORDS[0], t, 1.8); bassNote(BASS[0], t, 1.8); }
    } else if (sec === 0) {
      if (pos === 0 || pos === 6) epiano(CHORDS[bar % 4], t, 0.8);
      if (bar >= 2 && (pos === 0 || pos === 6)) bassNote(BASS[bar % 4], t, 0.5);
    } else if (sec === 3) {
      if (pos === 0 || pos === 6) epiano(CHORDS[bar % 4], t, 0.7);
      if (bar < 26 && (pos === 0 || pos === 6)) bassNote(BASS[bar % 4], t, 0.5);
    } else {
      if (pos === 0 || pos === 3 || pos === 6) { epiano(CHORDS[bar % 4], t); bassNote(pos === 3 ? BASS[bar % 4] * 1.5 : BASS[bar % 4], t); }
      if (sec === 2 && pos === 7) bassNote(BASS[bar % 4] * 2, t, 0.2);
    }

    /* lead */
    var m = MELODY[step];
    if (m && !lastBar) lead(m, t, sec === 2 ? 0.32 : 0.3);
  }

  function scheduler() {
    while (bgmNextTime < ctx.currentTime + 0.25) {
      scheduleStep(bgmStep, bgmNextTime);
      bgmNextTime += STEP;
      bgmStep = (bgmStep + 1) % TOTAL_STEPS;
    }
  }

  function startBgm() {
    if (!ensure() || bgmPlaying) return;
    bgmPlaying = true;
    bgmStep = 0; bgmNextTime = ctx.currentTime + 0.1;
    bgmBus.gain.cancelScheduledValues(ctx.currentTime);
    bgmBus.gain.setValueAtTime(bgmBus.gain.value, ctx.currentTime);
    bgmBus.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 1.2);
    bgmTimer = setInterval(scheduler, 25);
  }

  function stopBgm() {
    if (!bgmPlaying) return;
    bgmPlaying = false;
    clearInterval(bgmTimer); bgmTimer = null;
    if (ctx) {
      bgmBus.gain.cancelScheduledValues(ctx.currentTime);
      bgmBus.gain.setValueAtTime(bgmBus.gain.value, ctx.currentTime);
      bgmBus.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.4);
    }
  }

  function setSfx(on) {
    state.sfx = on; localStorage.setItem('lvc.sfx', on ? '1' : '0');
    if (sfxBus) sfxBus.gain.value = on ? 1 : 0;
    if (on) playSfx('pop');
  }
  function setBgm(on) {
    state.bgm = on; localStorage.setItem('lvc.bgm', on ? '1' : '0');
    if (on) { unlock(); startBgm(); } else stopBgm();
  }
  function setVolume(v) {
    state.vol = v; localStorage.setItem('lvc.vol', String(v));
    if (master) master.gain.value = v;
  }

  LVC.audio = {
    unlock: unlock,
    play: playSfx,
    setSfx: setSfx,
    setBgm: setBgm,
    setVolume: setVolume,
    getState: function () { return { sfx: state.sfx, bgm: state.bgm, vol: state.vol }; }
  };
})();
