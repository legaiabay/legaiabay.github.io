/* LearnVulCode — CVE channel controller (flexible layout).
 * Renders brief + replay chain + fix panel; replay steps are declarative
 * ({upto} reveals chain nodes, {fix} highlights the fix panel).
 */
window.LVC = window.LVC || {};

(function () {
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function render(ch) {
    document.getElementById('cve-product').textContent = ch.product;
    document.getElementById('cve-affected').textContent = ch.affected;
    document.getElementById('cve-year').textContent = ch.year;
    document.getElementById('cve-cvss').textContent = ch.cvss.toFixed(1);

    var stage = document.getElementById('cve-stage');
    stage.innerHTML = ch.chain.map(function (c, i) {
      return (i ? '<div class="clink" data-i="' + i + '" aria-hidden="true">→</div>' : '') +
        '<div class="cnode ' + c.k + '" data-i="' + i + '">' + esc(c.t) + '</div>';
    }).join('');

    document.getElementById('cve-fix-title').textContent = ch.fix.title;
    var pre = document.getElementById('cve-fix-code');
    var g = Prism.languages[ch.fix.language] || Prism.languages.bash;
    pre.innerHTML = Prism.highlight(ch.fix.body, g, ch.fix.language);
    document.getElementById('cve-fix-summary').textContent = ch.fix.summary;
    document.getElementById('cve-refs').innerHTML = (ch.references || []).map(function (u) {
      return '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(u) + '</a>';
    }).join('');

    resetStage();
  }

  function resetStage() {
    document.querySelectorAll('#cve-stage .on, #cve-stage .hl').forEach(function (e) { e.classList.remove('on', 'hl'); });
    document.getElementById('cve-fix').classList.remove('hl');
  }

  function apply(step) {
    if (step.fix) {
      var f = document.getElementById('cve-fix');
      f.classList.add('hl');
      f.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      LVC.audio.play('chime');
      return;
    }
    var upto = step.upto || 0;
    document.querySelectorAll('#cve-stage [data-i]').forEach(function (e) {
      var i = +e.dataset.i;
      e.classList.toggle('on', i < upto);
      e.classList.toggle('hl', e.classList.contains('cnode') && i === upto - 1);
    });
    LVC.audio.play(step.upto >= 5 ? 'alarm' : 'tick');
  }

  LVC.cve = { render: render, apply: apply, resetStage: resetStage };
})();
