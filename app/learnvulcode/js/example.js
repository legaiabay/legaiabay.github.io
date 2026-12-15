/* LearnVulCode — Example page rendering & interactions. */
window.LVC = window.LVC || {};

(function () {
  var current = null;
  var activeLang = null;
  var vulnPre, patchPre, vulnLines = [], patchLines = [];
  var outVuln, outPatch, editors, exScroll, callout, stepsEl;
  var stripBuilt = false;

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function buildLines(pre, code, lang, changed, flipIds) {
    var lines = code.split('\n');
    var grammar = Prism.languages[lang] || Prism.languages.php;
    pre.innerHTML = '';
    var els = [];
    lines.forEach(function (line, i) {
      var span = document.createElement('span');
      span.className = 'code-line' + (changed && changed.indexOf(i) >= 0 ? ' changed' : '');
      span.dataset.line = i;
      if (flipIds) span.setAttribute('data-flip-id', 'ln-' + i);
      var ln = document.createElement('span'); ln.className = 'ln'; ln.textContent = i + 1;
      var lc = document.createElement('span'); lc.className = 'lc';
      lc.innerHTML = line === '' ? '&nbsp;' : Prism.highlight(line, grammar, lang);
      span.appendChild(ln); span.appendChild(lc);
      pre.appendChild(span);
      els.push(span);
    });
    return els;
  }

  function renderOutput(panel, out, side) {
    var noteCls = side === 'vuln' ? 'bad' : 'good';
    var h = '<div class="out-caption">' + esc(out.caption) + '</div>';
    switch (out.kind) {
      case 'table':
        if (!out.rows.length) { h += '<div class="out-empty">(0 rows returned)</div>'; }
        else {
          h += '<table class="out-table"><thead><tr>' + out.columns.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>';
          out.rows.forEach(function (r) { h += '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; });
          h += '</tbody></table>';
        }
        break;
      case 'terminal':
        h += '<div class="out-term">' + out.lines.map(function (l) {
          var cls = side === 'vuln' && /:x:\d/.test(l) ? ' class="leak"' : (side === 'patch' ? ' class="ok"' : '');
          return '<span' + cls + '>' + esc(l) + '</span>';
        }).join('\n') + '</div>';
        break;
      case 'file':
        h += '<div class="out-file"><div class="fpath">' + esc(out.path) + '</div><div class="out-term">' +
          out.lines.map(function (l) { return '<span class="leak">' + esc(l) + '</span>'; }).join('\n') + '</div></div>';
        break;
      case 'json':
        var raw = JSON.stringify(out.data, null, 2);
        var colored = esc(raw).replace(/&quot;(\w+)&quot;(\s*:)/g, '<span class="k">&quot;$1&quot;</span>$2');
        h += (out.warn ? '<span class="out-warn">⚠ Someone else\'s private data</span>' : '') + '<div class="out-json">' + colored + '</div>';
        break;
      case 'http':
        h += '<div class="out-http"><span class="status err">HTTP ' + out.status + ' ' + esc(out.statusText) + '</span><div class="body">' + esc(out.body) + '</div></div>';
        break;
      case 'alert':
        h += '<div class="out-alert"><div class="alert-box"><div class="ab-head">' + esc(out.title) + '</div><div class="ab-body">' + esc(out.message) + '</div><div class="ab-btn">OK</div></div></div>';
        break;
      case 'text':
        h += '<div class="out-text">' + esc(out.message) + '</div>';
        break;
    }
    h += '<div class="out-note ' + noteCls + '">' + esc(out.note) + '</div>';
    panel.innerHTML = h;
  }

  function renderAnatomy(ch) {
    var wrap = document.getElementById('anatomy-payload');
    var co = document.getElementById('anatomy-callout');
    wrap.innerHTML = '';
    co.classList.remove('show');
    ch.anatomy.forEach(function (seg, i) {
      var b = document.createElement('button');
      b.className = 'seg'; b.type = 'button'; b.style.setProperty('--seg', seg.color);
      b.textContent = seg.text;
      b.setAttribute('aria-label', seg.label);
      function show() {
        wrap.querySelectorAll('.seg').forEach(function (s) { s.classList.remove('active'); });
        b.classList.add('active');
        co.style.setProperty('--seg', seg.color);
        co.innerHTML = '<b>' + esc(seg.label) + '</b>' + esc(seg.desc);
        co.classList.add('show');
        LVC.audio.play('tick');
      }
      b.addEventListener('mouseenter', show);
      b.addEventListener('click', show);
      b.addEventListener('focus', show);
      wrap.appendChild(b);
    });
  }

  function buildStrip() {
    var strip = document.getElementById('strip');
    strip.innerHTML = '';
    LVC.activeList().forEach(function (ch) {
      var b = document.createElement('button');
      b.className = 'strip-tile'; b.type = 'button'; b.dataset.id = ch.id;
      b.style.setProperty('--acc', ch.accent);
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-label', ch.name);
      b.innerHTML = '<span class="st-icon">' + LVC.icons[ch.icon] + '</span><span class="st-name">' + ch.short + '</span>';
      b.addEventListener('mouseenter', function () { LVC.audio.play('blip'); });
      b.addEventListener('click', function () { if (current && current.id !== ch.id) LVC.example.switchTo(ch.id); });
      strip.appendChild(b);
    });
  }

  function setActiveStrip(id) {
    document.querySelectorAll('.strip-tile').forEach(function (t) {
      var on = t.dataset.id === id;
      t.classList.toggle('active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      if (on) t.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    });
  }

  function renderCode(ch) {
    var ex = LVC.exampleFor(ch, activeLang);
    var vulnChanged = ex.sourceLines.concat(ex.sinkLines);
    vulnLines = buildLines(vulnPre, ex.vulnerable, ex.grammar, vulnChanged, true);
    patchLines = buildLines(patchPre, ex.patched, ex.grammar, ex.fixLines, false);
    document.querySelectorAll('.editor-head .lang').forEach(function (el) { el.textContent = ex.label; });
  }

  function renderLangTabs(ch) {
    var wrap = document.getElementById('lang-tabs');
    wrap.innerHTML = '';
    ch.langs.forEach(function (lang) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'lang-tab'; b.dataset.lang = lang;
      b.textContent = LVC.LANG_META[lang].label;
      b.setAttribute('role', 'tab');
      b.classList.toggle('active', lang === activeLang);
      b.addEventListener('click', function () { setLang(lang); });
      wrap.appendChild(b);
    });
  }

  function setLang(lang) {
    if (!current || lang === activeLang) return;
    activeLang = lang;
    renderCode(current);
    document.querySelectorAll('.lang-tab').forEach(function (b) { b.classList.toggle('active', b.dataset.lang === lang); });
    LVC.replay.reset(current);
    LVC.audio.play('tick');
  }

  function render(ch) {
    current = ch;
    var view = document.getElementById('example-view');
    view.style.setProperty('--acc', ch.accent);
    view.classList.toggle('cve-mode', !!ch.isCve);
    document.getElementById('ex-icon').innerHTML = LVC.icons[ch.icon];
    document.getElementById('ex-title').textContent = ch.name;
    var cwe = document.getElementById('ex-cwe'); cwe.textContent = ch.isCve ? ch.cve : ch.cwe;
    var sev = document.getElementById('ex-severity'); sev.textContent = ch.severity;
    sev.className = 'badge sev-' + ch.severity.toLowerCase();
    document.getElementById('ex-desc').textContent = ch.description;

    if (ch.isCve) {
      LVC.cve.render(ch);
    } else {
      activeLang = ch.language;
      renderLangTabs(ch);
      renderCode(ch);
      renderOutput(outVuln, ch.outputVuln, 'vuln');
      renderOutput(outPatch, ch.outputPatched, 'patch');
      outVuln.classList.remove('show'); outPatch.classList.remove('show');
      renderAnatomy(ch);
      editors.dataset.tab = 'vuln';
      document.querySelectorAll('.editor-tabs button').forEach(function (b) { b.classList.toggle('active', b.dataset.tab === 'vuln'); });
      editors.classList.remove('diff');
      document.getElementById('diff-toggle').setAttribute('aria-pressed', 'false');
    }

    setActiveStrip(ch.id);
    LVC.replay.reset(ch);
    exScroll.scrollTop = 0;
  }

  function switchTo(id, dir) {
    var ch = LVC.getChannel(id);
    if (!ch || (current && current.id === id)) return;
    var g = ch.isCve ? 'cve' : 'classes';
    if (LVC.group !== g) { LVC.group = g; if (LVC.syncGroupTabs) LVC.syncGroupTabs(); buildStrip(); }
    dir = dir || 1;
    LVC.audio.play('whoosh');
    var reduce = LVC.reducedMotion();
    if (reduce) { render(ch); LVC.setHash(id); return; }
    gsap.to(exScroll, {
      x: -56 * dir, opacity: 0, duration: 0.18, ease: 'power4.in',
      onComplete: function () {
        render(ch); LVC.setHash(id);
        gsap.fromTo(exScroll, { x: 56 * dir, opacity: 0 }, { x: 0, opacity: 1, duration: 0.28, ease: 'power4.out', clearProps: 'transform,opacity' });
      }
    });
  }

  function highlight(lines, cls) {
    (lines || []).forEach(function (i) {
      if (vulnLines[i]) { vulnLines[i].classList.add(cls); vulnLines[i].classList.add('pulse'); }
    });
  }
  function highlightPatch(lines, cls) {
    (lines || []).forEach(function (i) { if (patchLines[i]) patchLines[i].classList.add(cls); });
  }
  function clearHl() {
    vulnLines.concat(patchLines).forEach(function (l) { l.classList.remove('hl-source', 'hl-sink', 'hl-fix', 'hl-break', 'pulse'); });
  }
  function showOut(side) {
    if (side === 'vuln') outVuln.classList.add('show');
    else outPatch.classList.add('show');
  }
  function hideOuts() { outVuln.classList.remove('show'); outPatch.classList.remove('show'); }

  function setCallout(text, num) {
    if (!text) { callout.classList.remove('show'); return; }
    callout.innerHTML = (num != null ? '<span class="rc-num">' + num + '</span>' : '') + '<span>' + esc(text) + '</span>';
    callout.classList.add('show');
  }
  function setStep(i, total) {
    stepsEl.innerHTML = '';
    for (var k = 0; k < total; k++) {
      var d = document.createElement('span');
      d.className = 'step-dot' + (k < i ? ' done' : '') + (k === i ? ' active' : '');
      stepsEl.appendChild(d);
    }
  }

  function init() {
    vulnPre = document.getElementById('code-vuln');
    patchPre = document.getElementById('code-patch');
    outVuln = document.getElementById('out-vuln');
    outPatch = document.getElementById('out-patch');
    editors = document.getElementById('editors');
    exScroll = document.querySelector('.ex-scroll');
    callout = document.getElementById('replay-callout');
    stepsEl = document.getElementById('replay-steps');
    buildStrip();
    document.getElementById('strip-left').addEventListener('click', function () { document.getElementById('strip').scrollBy({ left: -220, behavior: 'smooth' }); });
    document.getElementById('strip-right').addEventListener('click', function () { document.getElementById('strip').scrollBy({ left: 220, behavior: 'smooth' }); });

    document.getElementById('diff-toggle').addEventListener('click', function () {
      var on = editors.classList.toggle('diff');
      this.setAttribute('aria-pressed', on ? 'true' : 'false');
      LVC.audio.play('tick');
    });
    document.querySelectorAll('.editor-tabs button').forEach(function (b) {
      b.addEventListener('click', function () {
        editors.dataset.tab = b.dataset.tab;
        document.querySelectorAll('.editor-tabs button').forEach(function (x) { x.classList.toggle('active', x === b); });
        LVC.audio.play('tick');
      });
    });
  }

  LVC.example = {
    init: init,
    render: render,
    switchTo: switchTo,
    get current() { return current; },
    highlight: highlight,
    highlightPatch: highlightPatch,
    clearHl: clearHl,
    showOut: showOut,
    hideOuts: hideOuts,
    setCallout: setCallout,
    setStep: setStep,
    setLang: setLang,
    rebuildStrip: buildStrip,
    activeExample: function () { return LVC.exampleFor(current, activeLang); },
    vulnLines: function () { return vulnLines; },
    patchLines: function () { return patchLines; }
  };
})();
