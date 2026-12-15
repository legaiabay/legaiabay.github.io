/* LearnVulCode — Attack Replay engine (data-driven GSAP/DOM sequence). */
window.LVC = window.LVC || {};

(function () {
  var ch = null, steps = [], idx = -1, playing = false, timer = null;
  var STEP_MS = 2500;
  var playBtn, pauseBtn, prevBtn, nextBtn, restartBtn;

  function setTab(side) {
    if (window.innerWidth > 900) return;
    var ed = document.getElementById('editors');
    ed.dataset.tab = side;
    document.querySelectorAll('.editor-tabs button').forEach(function (b) { b.classList.toggle('active', b.dataset.tab === side); });
  }

  function apply(i) {
    idx = i;
    var s = steps[i], ex = LVC.example;
    if (ch.isCve) {
      LVC.cve.apply(s);
    } else {
      var code = ex.activeExample();
      switch (s.kind) {
        case 'source':
          ex.clearHl(); ex.highlight(code.sourceLines, 'hl-source'); setTab('vuln'); LVC.audio.play('tick'); break;
        case 'inject':
          ex.clearHl(); ex.highlight(code.sourceLines, 'hl-source'); ex.highlight(code.sinkLines, 'hl-sink'); setTab('vuln'); LVC.audio.play('tick'); break;
        case 'break':
          ex.clearHl(); ex.highlight(code.sinkLines, 'hl-break'); setTab('vuln'); LVC.audio.play('tick'); break;
        case 'leak':
          ex.highlight(code.sinkLines, 'hl-break'); ex.showOut('vuln'); setTab('vuln'); LVC.audio.play('alarm'); break;
        case 'patch':
          ex.clearHl(); ex.highlightPatch(code.fixLines, 'hl-fix'); setTab('patch'); LVC.audio.play('chime'); break;
        case 'safe':
          ex.showOut('patch'); setTab('patch'); LVC.audio.play('chime'); break;
      }
    }
    ex.setCallout(s.text, i + 1);
    ex.setStep(i, steps.length);
    buttons();
  }

  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(function () {
      if (!playing) return;
      if (idx < steps.length - 1) { apply(idx + 1); schedule(); }
      else stop();
    }, STEP_MS);
  }

  function play() {
    if (playing || !steps.length) return;
    playing = true;
    if (idx < 0) apply(0); else if (idx < steps.length - 1) apply(idx + 1);
    schedule(); buttons();
  }
  function pause() { playing = false; clearTimeout(timer); buttons(); }
  function stop() { playing = false; clearTimeout(timer); buttons(); }
  function next() { pause(); if (idx < steps.length - 1) apply(idx + 1); }
  function prev() { pause(); if (idx > 0) apply(idx - 1); }
  function restart() {
    stop(); idx = -1;
    LVC.example.clearHl(); LVC.example.hideOuts(); LVC.example.setCallout(null);
    LVC.example.setStep(-1, steps.length);
    play();
  }

  function buttons() {
    playBtn.disabled = playing;
    pauseBtn.disabled = !playing;
    prevBtn.disabled = idx <= 0;
    nextBtn.disabled = idx >= steps.length - 1;
  }

  function reset(c) {
    stop(); ch = c; steps = c.replay; idx = -1;
    if (c.isCve) LVC.cve.resetStage();
    else { LVC.example.clearHl(); LVC.example.hideOuts(); }
    LVC.example.setCallout(null);
    LVC.example.setStep(-1, steps.length);
    buttons();
  }

  function init() {
    playBtn = document.getElementById('replay-play');
    pauseBtn = document.getElementById('replay-pause');
    prevBtn = document.getElementById('replay-prev');
    nextBtn = document.getElementById('replay-next');
    restartBtn = document.getElementById('replay-restart');
    playBtn.addEventListener('click', function () { LVC.audio.unlock(); play(); });
    pauseBtn.addEventListener('click', pause);
    prevBtn.addEventListener('click', prev);
    nextBtn.addEventListener('click', next);
    restartBtn.addEventListener('click', restart);
  }

  LVC.replay = { init: init, reset: reset, play: play, pause: pause, next: next, prev: prev, restart: restart, stop: stop };
})();
