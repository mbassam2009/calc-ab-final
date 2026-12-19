/* Pen layer: write on the page with a stylus (Apple Pencil), or with a finger or mouse when that is switched on.
   Strokes are kept as points relative to the question sheet, so they stay in place when the page grows or resizes. */
(function () {
  'use strict';
  const KEY = 'calcab-ink-v1';
  const COLORS = { blue: '#1C39BB', red: '#C0271D' };
  const hasTouch = 'ontouchstart' in window;

  const app = document.getElementById('app');
  const foot = document.querySelector('.foot');
  const dialog = document.getElementById('sheet');
  const openBtn = document.getElementById('ink-open');

  const canvas = document.createElement('canvas');
  canvas.className = 'ink-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  const bar = document.createElement('div');
  bar.className = 'ink-bar';
  bar.setAttribute('role', 'toolbar');
  bar.setAttribute('aria-label', 'Pen tools');
  bar.hidden = true;
  bar.innerHTML = `
    <button type="button" data-ink="blue" aria-pressed="true"><i style="background:${COLORS.blue}"></i>Blue</button>
    <button type="button" data-ink="red" aria-pressed="false"><i style="background:${COLORS.red}"></i>Red</button>
    <button type="button" data-ink="eraser" aria-pressed="false">Eraser</button>
    <button type="button" data-ink="undo">Undo</button>
    <button type="button" data-ink="clear">Clear</button>
    <button type="button" data-ink="finger" aria-pressed="false">Finger or mouse</button>
    <button type="button" data-ink="off">Hide pen</button>
    <p class="ink-note" hidden>Finger and mouse are drawing now. Switch “Finger or mouse” off to tap answers.</p>`;
  document.body.appendChild(bar);

  let strokes = [];      // the page's ink; app.js swaps this array per question
  let history = [];
  let on = false, finger = false, tool = 'blue';
  let W = 0, H = 0, scale = 1;
  let cur = null;        // stroke in progress
  let stylusId = null, pointerId = null;

  /* ---------- geometry ---------- */
  function origin() { const r = app.getBoundingClientRect(); return { x: r.left + window.scrollX, y: r.top + window.scrollY }; }
  function layout() {
    if (!on) { canvas.style.display = 'none'; return; }
    canvas.style.display = 'block';
    const w = document.documentElement.clientWidth;
    const h = Math.max(window.innerHeight, Math.ceil(foot.getBoundingClientRect().bottom + window.scrollY) + 120);
    let s = Math.min(window.devicePixelRatio || 1, 2);
    if (w * h * s * s > 16e6) s = Math.sqrt(16e6 / (w * h));   // stay under the iPad canvas size limit
    if (w !== W || h !== H || s !== scale) {
      W = w; H = h; scale = s;
      canvas.width = Math.round(w * s); canvas.height = Math.round(h * s);
      canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    }
    redraw();
  }
  let queued = false;
  function queueLayout() { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; layout(); }); }

  /* ---------- drawing ---------- */
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const widthFor = (s, p) => s.size * (0.55 + 0.9 * p);
  function seg(s, i, o) {
    const pts = s.pts, a = i >= 2 ? mid(pts[i - 2], pts[i - 1]) : pts[0], b = mid(pts[i - 1], pts[i]), c = pts[i - 1];
    ctx.beginPath();
    ctx.moveTo(a[0] + o.x, a[1] + o.y);
    ctx.quadraticCurveTo(c[0] + o.x, c[1] + o.y, b[0] + o.x, b[1] + o.y);
    ctx.lineWidth = widthFor(s, (pts[i - 1][2] + pts[i][2]) / 2);
    ctx.strokeStyle = s.color;
    ctx.stroke();
  }
  function tail(s, o) {
    const pts = s.pts, n = pts.length;
    ctx.fillStyle = s.color; ctx.strokeStyle = s.color;
    if (n === 1) { ctx.beginPath(); ctx.arc(pts[0][0] + o.x, pts[0][1] + o.y, widthFor(s, pts[0][2]) * 0.6, 0, Math.PI * 2); ctx.fill(); return; }
    const a = mid(pts[n - 2], pts[n - 1]), b = pts[n - 1];
    ctx.beginPath(); ctx.moveTo(a[0] + o.x, a[1] + o.y); ctx.lineTo(b[0] + o.x, b[1] + o.y);
    ctx.lineWidth = widthFor(s, b[2]); ctx.stroke();
  }
  function prep() { ctx.setTransform(scale, 0, 0, scale, 0, 0); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; }
  function redraw() {
    if (!on) return;
    prep(); ctx.clearRect(0, 0, W, H);
    const o = origin();
    for (const s of strokes) { for (let i = 1; i < s.pts.length; i++) seg(s, i, o); tail(s, o); }
  }

  /* ---------- editing ---------- */
  function remember() { history.push(strokes.slice()); if (history.length > 60) history.shift(); }
  function restore(list) { strokes.length = 0; Array.prototype.push.apply(strokes, list); redraw(); }
  function undo() { if (history.length) restore(history.pop()); }
  function clear() { if (!strokes.length) return; remember(); restore([]); }
  function distToSeg(px, py, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], len = dx * dx + dy * dy;
    let t = len ? ((px - a[0]) * dx + (py - a[1]) * dy) / len : 0;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (a[0] + t * dx), py - (a[1] + t * dy));
  }
  function eraseAt(x, y) {
    const R = 13;
    const hit = s => s.pts.length === 1 ? Math.hypot(x - s.pts[0][0], y - s.pts[0][1]) < R : s.pts.some((p, i) => i > 0 && distToSeg(x, y, s.pts[i - 1], p) < R);
    if (!strokes.some(hit)) return;
    if (!cur.erased) { remember(); cur.erased = true; }
    restore(strokes.filter(s => !hit(s)));
  }

  /* ---------- one stroke, whatever the input device ---------- */
  const CONTROL = 'button, a, summary, label, select';
  function begin(x, y, p, target, canClick) {
    const o = origin();
    cur = { x0: x, y0: y, t0: Date.now(), far: 0, control: target && target.closest ? target.closest(CONTROL) : null, canClick: !!canClick, erase: tool === 'eraser', erased: false, drawn: false };
    if (cur.erase) { eraseAt(x - o.x, y - o.y); return; }
    cur.stroke = { color: COLORS[tool] || COLORS.blue, size: 2.4, pts: [[x - o.x, y - o.y, p]] };
  }
  function move(x, y, p) {
    if (!cur) return;
    const o = origin();
    cur.far = Math.max(cur.far, Math.hypot(x - cur.x0, y - cur.y0));
    if (cur.erase) { eraseAt(x - o.x, y - o.y); return; }
    const pts = cur.stroke.pts, last = pts[pts.length - 1], nx = x - o.x, ny = y - o.y;
    if (Math.hypot(nx - last[0], ny - last[1]) < 0.7) return;
    pts.push([nx, ny, p]);
    prep(); seg(cur.stroke, pts.length - 1, o);
    cur.drawn = true;
  }
  function end(cancelled) {
    const c = cur; cur = null;
    if (!c || c.erase) return;
    const tap = c.far < 7 && Date.now() - c.t0 < 450;
    if (cancelled || (tap && c.control)) {
      if (c.drawn) redraw();                        // wipe the few pixels already drawn
      if (!cancelled && c.canClick) c.control.click(); // a pencil tap on a button is a tap, not ink
      return;
    }
    remember(); strokes.push(c.stroke);
    prep(); tail(c.stroke, origin());
  }
  // Places where the pen should behave like a normal pointer.
  function leaveAlone(target) {
    if (dialog && dialog.open) return true;
    return !!(target && target.closest && target.closest('input, textarea, [contenteditable], .ink-bar, .top'));
  }

  /* ---------- Apple Pencil: stylus touches draw, fingers keep scrolling and tapping ---------- */
  const stylusIn = list => { for (let i = 0; i < list.length; i++) if (list[i].touchType === 'stylus') return list[i]; return null; };
  const byId = (list, id) => { for (let i = 0; i < list.length; i++) if (list[i].identifier === id) return list[i]; return null; };
  document.addEventListener('touchstart', e => {
    if (finger || stylusId !== null) return;
    const t = stylusIn(e.changedTouches);
    if (!t || leaveAlone(e.target)) return;
    if (!on) setOn(true);
    e.preventDefault();                              // stops the pencil from scrolling the page
    stylusId = t.identifier;
    begin(t.pageX, t.pageY, t.force || 0.5, e.target, true);
  }, { passive: false, capture: true });
  document.addEventListener('touchmove', e => {
    if (stylusId === null) return;
    const t = byId(e.changedTouches, stylusId);
    if (!t) return;
    e.preventDefault();
    move(t.pageX, t.pageY, t.force || 0.5);
  }, { passive: false, capture: true });
  function touchDone(e, cancelled) {
    if (stylusId === null || !byId(e.changedTouches, stylusId)) return;
    e.preventDefault();
    stylusId = null; end(cancelled);
  }
  document.addEventListener('touchend', e => touchDone(e, false), { passive: false, capture: true });
  document.addEventListener('touchcancel', e => touchDone(e, true), { passive: false, capture: true });

  /* ---------- pointer events: finger or mouse mode (canvas takes all input), and pens on devices without touch ---------- */
  const pressure = e => e.pointerType === 'pen' ? (e.pressure || 0.5) : 0.5;
  const px = e => e.clientX + window.scrollX, py = e => e.clientY + window.scrollY;
  function pointerDown(e, target) {
    if (pointerId !== null || stylusId !== null) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pointerId = e.pointerId;
    e.preventDefault();
    begin(px(e), py(e), pressure(e), target, false);
  }
  canvas.addEventListener('pointerdown', e => { if (!finger) return; try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } pointerDown(e, null); });
  document.addEventListener('pointerdown', e => {
    if (finger || hasTouch || e.pointerType !== 'pen' || leaveAlone(e.target)) return;
    if (!on) setOn(true);
    pointerDown(e, e.target);
  }, true);
  document.addEventListener('pointermove', e => {
    if (e.pointerId !== pointerId) return;
    const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    (list.length ? list : [e]).forEach(ev => move(px(ev), py(ev), pressure(ev)));
  }, true);
  function pointerDone(e, cancelled) { if (e.pointerId !== pointerId) return; pointerId = null; end(cancelled); }
  document.addEventListener('pointerup', e => pointerDone(e, false), true);
  document.addEventListener('pointercancel', e => pointerDone(e, true), true);

  /* ---------- controls ---------- */
  function paintBar() {
    bar.querySelectorAll('[data-ink]').forEach(b => {
      const k = b.dataset.ink;
      if (k === 'blue' || k === 'red' || k === 'eraser') b.setAttribute('aria-pressed', String(tool === k));
      if (k === 'finger') b.setAttribute('aria-pressed', String(finger));
    });
    bar.querySelector('.ink-note').hidden = !finger;
    canvas.classList.toggle('ink-capture', on && finger);
  }
  function setOn(v) {
    on = v;
    if (!v) finger = false;
    document.body.classList.toggle('ink-on', on);
    bar.hidden = !on;
    if (openBtn) openBtn.setAttribute('aria-pressed', String(on));
    try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) { /* ignore */ }
    paintBar(); layout();
  }
  bar.addEventListener('click', e => {
    const b = e.target.closest('[data-ink]'); if (!b) return;
    const k = b.dataset.ink;
    if (k === 'undo') undo();
    else if (k === 'clear') clear();
    else if (k === 'off') setOn(false);
    else if (k === 'finger') finger = !finger;
    else tool = k;
    paintBar();
  });
  if (openBtn) openBtn.addEventListener('click', () => setOn(!on));

  window.addEventListener('resize', queueLayout);
  if (window.ResizeObserver) { const ro = new ResizeObserver(queueLayout); ro.observe(app); ro.observe(foot); }

  // app.js hands over a fresh (or saved) array of strokes whenever the page changes.
  window.INK = {
    setPage(list) { strokes = list || []; history = []; cur = null; queueLayout(); },
    isOn: () => on,
    count: () => strokes.length,
    tool: () => tool
  };

  let saved = null; try { saved = localStorage.getItem(KEY); } catch (e) { /* ignore */ }
  if (saved === '1') setOn(true);
})();
