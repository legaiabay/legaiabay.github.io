/* LearnVulCode — hand-crafted SVG icons (stroke = currentColor). */
window.LVC = window.LVC || {};

(function () {
  var s = function (body, vb) {
    return '<svg viewBox="0 0 ' + (vb || '24 24') + '" fill="none" stroke="currentColor" ' +
      'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  };

  LVC.icons = {
    /* ---- channel icons ---- */
    database: s('<ellipse cx="12" cy="5.5" rx="7.5" ry="3"/><path d="M4.5 5.5v6c0 1.66 3.36 3 7.5 3s7.5-1.34 7.5-3v-6"/><path d="M4.5 11.5v6c0 1.66 3.36 3 7.5 3s7.5-1.34 7.5-3v-6"/>'),
    script: s('<path d="M8 4 3.5 12 8 20"/><path d="m16 4 4.5 8L16 20"/><path d="m13.5 3-3 18"/>'),
    idcard: s('<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><circle cx="8" cy="11" r="2.2"/><path d="M4.8 16.4c.5-1.7 1.7-2.6 3.2-2.6s2.7.9 3.2 2.6"/><path d="M14.5 10h4M14.5 13.5h4"/>'),
    terminal: s('<rect x="2.5" y="4" width="19" height="16" rx="2.5"/><path d="m6.5 9 3 3-3 3"/><path d="M12.5 15h5"/>'),
    folder: s('<path d="M3 7.5A2 2 0 0 1 5 5.5h3.6l1.8 2H19a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M7 13.5h6"/>'),
    shield: s('<path d="M12 3 5 5.8v5.4c0 4.3 2.9 7.6 7 9.3 4.1-1.7 7-5 7-9.3V5.8z"/>'),
    globe: s('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17"/><path d="M12 3.5c2.4 2.3 3.6 5.2 3.6 8.5s-1.2 6.2-3.6 8.5c-2.4-2.3-3.6-5.2-3.6-8.5S9.6 5.8 12 3.5z"/>'),
    code: s('<path d="M8.5 5 4 12l4.5 7"/><path d="m15.5 5 4.5 7-4.5 7"/>'),
    cloud: s('<path d="M7 18a4 4 0 0 1-.6-7.95 5.5 5.5 0 0 1 10.6-1.1A3.75 3.75 0 0 1 17.5 18z"/>'),
    package: s('<path d="M12 3 4 7v10l8 4 8-4V7z"/><path d="m4 7 8 4 8-4"/><path d="M12 11v10"/><path d="m8 5 8 4"/>'),
    upload: s('<path d="M12 16V4"/><path d="m7.5 8.5 4.5-4.5 4.5 4.5"/><path d="M4 16v2.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V16"/>'),
    layers: s('<path d="m12 3 9 5-9 5-9-5z"/><path d="m3.5 12.5 8.5 4.7 8.5-4.7"/><path d="m3.5 16.5 8.5 4.7 8.5-4.7"/>'),
    clock: s('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
    braces: s('<path d="M8 4c-2 0-2.5 1-2.5 2.5S6 9 4.5 9.5C6 10 5.5 11 5.5 12.5S6 16 8 16"/><path d="M16 4c2 0 2.5 1 2.5 2.5S18 9 19.5 9.5C18 10 18.5 11 18.5 12.5S18 16 16 16" transform="translate(0 2)"/>'),
    redirect: s('<path d="M4 7h9a5 5 0 0 1 5 5v0a5 5 0 0 1-5 5H8"/><path d="m11 14-3 3 3 3"/><path d="M4 7l3-3M4 7l3 3"/>'),
    key: s('<circle cx="8" cy="14" r="4.5"/><path d="m11.2 10.8 8-8"/><path d="m16 6 2.5 2.5"/><path d="m13.5 8.5 2 2"/>'),
    lock: s('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),

    /* ---- UI icons ---- */
    back: s('<path d="M15 5l-7 7 7 7"/>'),
    play: s('<path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="none"/>'),
    pause: s('<rect x="6.5" y="5" width="3.6" height="14" rx="1.2" fill="currentColor" stroke="none"/><rect x="13.9" y="5" width="3.6" height="14" rx="1.2" fill="currentColor" stroke="none"/>'),
    prev: s('<path d="M17 5 9 12l8 7z" fill="currentColor" stroke="none"/><rect x="5.5" y="5" width="2.2" height="14" rx="1" fill="currentColor" stroke="none"/>'),
    next: s('<path d="M7 5l8 7-8 7z" fill="currentColor" stroke="none"/><rect x="16.3" y="5" width="2.2" height="14" rx="1" fill="currentColor" stroke="none"/>'),
    restart: s('<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v4.5h-4.5"/>'),
    bolt: s('<path d="M13 2 4.5 13.5H11l-1 8.5 8.5-11.5H12z"/>'),
    warning: s('<path d="M12 3.5 21 19H3z"/><path d="M12 9.5v4.5"/><circle cx="12" cy="16.6" r="0.6" fill="currentColor"/>'),
    envelope: s('<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="m3.5 7 8.5 6 8.5-6"/>'),
    shieldcheck: s('<path d="M12 3 5 5.8v5.4c0 4.3 2.9 7.6 7 9.3 4.1-1.7 7-5 7-9.3V5.8z"/><path d="m9 11.8 2.2 2.2 4-4.2"/>'),
    diff: s('<path d="M6 3v12"/><circle cx="6" cy="17.5" r="2.5"/><circle cx="18" cy="6.5" r="2.5"/><path d="M18 9v3a4 4 0 0 1-4 4H9"/>'),
    close: s('<path d="M6 6l12 12M18 6 6 18"/>'),
    arrowL: s('<path d="M14 6l-6 6 6 6"/>'),
    arrowR: s('<path d="M10 6l6 6-6 6"/>'),
    cursor: s('<path d="M5 3l6 17 2.2-6.2L19.5 11z"/>')
  };
})();
