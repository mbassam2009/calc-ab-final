/* Adaptive engine and interface. Question content lives in questions.js. */
(function () {
  'use strict';
  const { SKILLS, TEMPLATES, FS, FS_LEFT, FS_RIGHT, NOT_ON_SHEET } = window.CALC;
  const KEY = 'calcab-drill-v1';
  const LEVEL = ['', 'Basics', 'Exam level', 'Written questions'];
  const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

  const byId = {}, bySkill = {}, maxLevel = {}, skillById = {};
  TEMPLATES.forEach(t => { byId[t.id] = t; });
  SKILLS.forEach(s => {
    skillById[s.id] = s;
    bySkill[s.id] = TEMPLATES.filter(t => t.skill === s.id);
    maxLevel[s.id] = Math.max.apply(null, bySkill[s.id].map(t => t.level));
  });

  const app = document.getElementById('app');
  const topStatus = document.getElementById('top-status');

  /* ---------- saved progress ---------- */
  function fresh() {
    const st = { n: 0, skills: {}, tpl: {}, review: [], recent: [] };
    SKILLS.forEach(s => { st.skills[s.id] = { m: 0, level: 1, streak: 0, miss: 0, seen: 0, right: 0 }; });
    return st;
  }
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const st = JSON.parse(raw), f = fresh();
        st.skills = st.skills || {};
        SKILLS.forEach(s => { st.skills[s.id] = Object.assign(f.skills[s.id], st.skills[s.id] || {}); });
        st.tpl = st.tpl || {};
        st.review = (st.review || []).filter(r => byId[r.id]);
        st.recent = st.recent || [];
        st.n = st.n || 0;
        return st;
      }
    } catch (e) { /* storage unavailable: progress lasts for this visit only */ }
    return fresh();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ } }

  let state = load();
  let current = null;   // practice question in progress
  let focus = null;     // skill id when practising one topic
  let mock = null;      // mock test in progress
  let clock = null;

  /* ---------- helpers ---------- */
  const pct = m => Math.round(m * 100);
  const overall = () => SKILLS.reduce((a, s) => a + state.skills[s.id].m, 0) / SKILLS.length;
  const totals = () => SKILLS.reduce((a, s) => { a.seen += state.skills[s.id].seen; a.right += state.skills[s.id].right; return a; }, { seen: 0, right: 0 });
  function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  function typeset(el) {
    if (window.renderMathInElement) {
      window.renderMathInElement(el, { delimiters: [{ left: '\\(', right: '\\)', display: false }], throwOnError: false });
    }
  }
  let inkPage = null;   // strokes to show on the next page; a new empty page unless set
  function show(html) {
    app.innerHTML = html; typeset(app); window.scrollTo(0, 0);
    if (window.INK) window.INK.setPage(inkPage || []);
    inkPage = null;
  }
  const WORKSPACE = '<div class="workspace"><span>Working space</span></div>';
  function stroke(m, extra) { return `<span class="stroke${m >= 0.8 ? ' ready' : ''} ${extra || ''}"><i style="width:${pct(m)}%"></i></span>`; }
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function weighted(items, wfn) {
    const ws = items.map(wfn), tot = ws.reduce((a, b) => a + b, 0);
    let r = Math.random() * tot;
    for (let i = 0; i < items.length; i++) { r -= ws[i]; if (r <= 0 && ws[i] > 0) return items[i]; }
    return items.filter((x, i) => ws[i] > 0).pop() || items[0];
  }
  function parseNum(s) {
    s = String(s).trim().replace(/[\u2212\u2013]/g, '-').replace(/\s+/g, '').replace(/,/g, '.');
    if (!s) return null;
    const fr = s.match(/^(-?\d*\.?\d+)\/(-?\d*\.?\d+)$/);
    if (fr) { const d = parseFloat(fr[2]); return d === 0 ? null : parseFloat(fr[1]) / d; }
    return /^-?\d*\.?\d+$/.test(s) ? parseFloat(s) : null;
  }
  const numOK = (v, ans) => v !== null && Math.abs(v - ans) <= 0.006;
  const stopClock = () => { if (clock) { clearInterval(clock); clock = null; } };

  /* ---------- formula sheet ---------- */
  const sheet = document.getElementById('sheet');
  let sheetUsed = { lines: [], skill: null };
  (function buildSheet() {
    const col = rows => '<ul>' + rows.map(r => `<li data-fs="${r[0]}">\\(${r[1]}\\)</li>`).join('') + '</ul>';
    document.getElementById('sheet-cols').innerHTML = col(FS_LEFT) + col(FS_RIGHT);
    document.getElementById('sheet-memo').innerHTML = SKILLS.filter(s => NOT_ON_SHEET[s.id]).map(s => `<li data-memo="${s.id}"><b>${esc(s.name)}</b>${NOT_ON_SHEET[s.id]}</li>`).join('');
    typeset(sheet);
  })();
  function markSheet(lines, skill) {
    sheetUsed = { lines: lines || [], skill: skill || null };
    sheet.querySelectorAll('[data-fs]').forEach(li => li.classList.toggle('used', sheetUsed.lines.indexOf(li.dataset.fs) >= 0));
    sheet.querySelectorAll('[data-memo]').forEach(li => li.classList.toggle('used', li.dataset.memo === sheetUsed.skill));
    document.getElementById('sheet-used').innerHTML = (sheetUsed.lines.length || sheetUsed.skill) ? 'Lines for the question you just worked on are <span class="used-key">highlighted</span>.' : '';
  }
  function toggleSheet() {
    if (sheet.open) { sheet.close(); return; }
    if (sheet.showModal) sheet.showModal(); else sheet.setAttribute('open', '');
  }
  function fsFor(tpl, q) { return (q.fs && q.fs.length ? q.fs : tpl.fs) || []; }
  function fsBlock(tpl, q) {
    const lines = fsFor(tpl, q), memo = NOT_ON_SHEET[tpl.skill];
    if (!lines.length && !memo) return '';
    return `<div class="fs-lines">${lines.length ? `<p>On the formula sheet</p><ul>${lines.map(id => `<li>\\(${FS[id].tex}\\)</li>`).join('')}</ul>` : ''}${memo ? `<p class="memo"><b>Not on the formula sheet:</b> ${memo}</p>` : ''}</div>`;
  }

  /* ---------- adaptive engine ---------- */
  function nextTemplate() {
    state.n++;
    const dueIdx = state.review.findIndex(r => r.due <= state.n && (!focus || byId[r.id].skill === focus));
    if (dueIdx >= 0) { const r = state.review.splice(dueIdx, 1)[0]; return { tpl: byId[r.id], review: true }; }
    const recent = state.recent.slice(-2);
    const skill = focus || weighted(SKILLS, s => {
      const k = state.skills[s.id];
      let w = Math.pow(1 - k.m, 1.6) + 0.06;
      if (k.seen === 0) w += 0.6;
      if (recent.length === 2 && recent[0] === s.id && recent[1] === s.id) w *= 0.05;
      else if (recent[recent.length - 1] === s.id) w *= 0.5;
      return w;
    }).id;
    const lv = Math.min(state.skills[skill].level, maxLevel[skill]);
    const lastId = current && current.tpl.id;
    const tpl = weighted(bySkill[skill], t => {
      let w = t.level === lv ? 1 : t.level < lv ? (lv - t.level === 1 ? 0.3 : 0.12) : 0;
      if (!w) return 0;
      const rec = state.tpl[t.id];
      w *= rec ? Math.min(4, 0.3 + (state.n - rec.last) / 3) : 4;
      if (t.id === lastId) w *= 0.05;
      return w;
    });
    return { tpl, review: false };
  }

  function record(tpl, score, hintUsed) {
    const k = state.skills[tpl.skill], before = k.m;
    const rec = state.tpl[tpl.id] || (state.tpl[tpl.id] = { seen: 0, right: 0, last: 0 });
    k.seen++; rec.seen++; rec.last = state.n;
    const gain = [0, 0.15, 0.22, 0.3][tpl.level] * (hintUsed ? 0.5 : 1);
    let change = null;
    if (score >= 0.999) {
      k.m += (1 - k.m) * gain; k.right++; rec.right++; k.miss = 0;
      if (!hintUsed) k.streak++;
      if (k.streak >= 3 && k.level < maxLevel[tpl.skill]) { k.level++; k.streak = 0; change = 'up'; }
    } else {
      k.m += (1 - k.m) * gain * score * 0.6 - k.m * 0.22 * (1 - score);
      k.streak = 0; k.miss++;
      if (k.miss >= 2 && k.level > 1) { k.level--; k.miss = 0; change = 'down'; }
      if (!state.review.some(r => r.id === tpl.id)) state.review.push({ id: tpl.id, due: state.n + 3 });
    }
    // Mastery cannot run ahead of the level reached: basics alone never reads as exam ready.
    const cap = k.level >= maxLevel[tpl.skill] ? 1 : (k.level === 1 ? 0.5 : 0.8);
    k.m = Math.max(0, Math.min(cap, k.m));
    state.recent.push(tpl.skill); if (state.recent.length > 6) state.recent.shift();
    save();
    return { before, after: k.m, change, level: k.level };
  }

  /* ---------- home ---------- */
  function renderTop() {
    const t = totals();
    topStatus.textContent = t.seen ? `Overall mastery ${pct(overall())}%` : '';
  }

  function home() {
    stopClock(); current = null; focus = null; mock = null; markSheet([], null);
    const t = totals(), o = overall();
    const rows = SKILLS.map(s => {
      const k = state.skills[s.id];
      return `<li><button class="topic" type="button" data-skill="${s.id}">
        <span class="t-name">${esc(s.name)}<small>${esc(s.blurb)}</small></span>
        <span class="t-level">${k.seen ? LEVEL[Math.min(k.level, maxLevel[s.id])] : 'Not started'}</span>
        <span class="t-bar">${stroke(k.m)}<b>${pct(k.m)}%</b></span>
      </button></li>`;
    }).join('');
    show(`
      <h1>Every question type in the revision booklet, with new numbers each time.</h1>
      <p class="lede">Questions get harder as you get them right, and the ones you miss come back a few questions later until you get them.</p>
      <div class="actions">
        <button class="btn btn-primary" type="button" data-act="practice">${t.seen ? 'Continue practice' : 'Start practice'}</button>
        <button class="btn" type="button" data-act="mock">Take a mock test</button>
      </div>
      <p class="sheet-tip">The exam formula sheet is built in. Open it from the yellow button or press <kbd>F</kbd>, the same way you would look at it in the exam. It never costs you marks here.</p>
      <p class="sheet-tip">On an iPad, just start writing on any question with Apple Pencil. Your finger still scrolls and taps. With a mouse, press Pen and switch on “Finger or mouse”.</p>
      <div class="overall">
        <div class="overall-num">${pct(o)}%</div>
        <div class="overall-label">Overall mastery</div>
        ${stroke(o)}
        <p class="overall-note">${t.seen ? `${t.seen} question${t.seen === 1 ? '' : 's'} answered, ${t.right} fully correct. A topic turns green at 80%.` : 'Nothing answered yet. Start practice and the page will work out what you need.'}</p>
      </div>
      <div class="topics-head"><h2>Topics</h2><span>Choose one to practise only that topic</span></div>
      <ul class="topics">${rows}</ul>`);
    renderTop();
  }

  /* ---------- question rendering ---------- */
  function modeFor(q, lv) {
    if (q.parts) return 'multi';
    if (q.numeric !== undefined && (!q.options || lv >= 2)) return 'input';
    return 'mcq';
  }
  function optionsHTML(options, name) {
    return `<ul class="options" data-group="${name}">` + options.map((o, i) =>
      `<li><button class="opt" type="button" aria-pressed="false" data-group="${name}" data-i="${i}">
        <span class="bubble">${LETTERS[i]}</span><span class="opt-text">${o.html}</span><span class="mark"></span>
      </button></li>`).join('') + '</ul>';
  }
  function inputHTML(name, label) {
    return `<div class="answer-line"><label for="in-${name}">${label}</label>
      <input class="num" id="in-${name}" data-group="${name}" type="text" inputmode="text" autocomplete="off" autocapitalize="off" spellcheck="false">
      <span class="num-verdict" data-verdict="${name}"></span></div>
      <p class="num-help">Type a number or a fraction, like -3/4 or 2.5.</p>`;
  }

  function nextQuestion() {
    const pick = nextTemplate();
    const tpl = pick.tpl, q = tpl.gen();
    const k = state.skills[tpl.skill];
    const mode = modeFor(q, Math.max(k.level, tpl.level));
    current = { tpl, q, mode, review: pick.review, hintUsed: false, done: false, sel: null, partModes: null, partSel: null };
    markSheet([], null);
    let body;
    if (mode === 'mcq') body = optionsHTML(q.options, 'main');
    else if (mode === 'input') body = inputHTML('main', 'Your answer');
    else {
      current.partModes = q.parts.map(p => (p.numeric !== undefined ? 'input' : 'mcq'));
      current.partSel = q.parts.map(() => null);
      body = '<ol class="parts">' + q.parts.map((p, i) =>
        `<li class="part"><div><p class="part-stem">${p.stem}</p>${current.partModes[i] === 'input' ? inputHTML('p' + i, 'Answer') : optionsHTML(p.options, 'p' + i)}<div data-partsol="${i}"></div></div></li>`).join('') + '</ol>';
    }
    const s = skillById[tpl.skill];
    show(`
      <div class="qbar">
        <span class="qbar-topic">${esc(s.name)}</span>
        <span class="qbar-meta">${LEVEL[tpl.level]}, mastery <span id="m-now">${pct(k.m)}</span>%</span>
        <span class="qbar-stroke" id="m-stroke">${stroke(k.m)}</span>
      </div>
      ${pick.review ? '<p class="review-note">You missed this type earlier. Same idea, new numbers.</p>' : ''}
      <div class="stem">${q.stem}</div>
      ${body}
      <div id="warn"></div>
      <div id="hint-zone"></div>
      <div class="q-actions" id="q-actions">
        <button class="btn btn-primary" type="button" data-act="check">${mode === 'multi' ? 'Check answers' : 'Check answer'}</button>
        ${q.hint ? '<button class="link" type="button" data-act="hint">Show a hint</button>' : ''}
        <button class="link" type="button" data-act="giveup">I don’t know, show the solution</button>
        <button class="link" type="button" data-act="home">Back to topics</button>
      </div>
      ${WORKSPACE}
      <div id="feedback"></div>`);
    const first = app.querySelector('.num');
    if (first && mode === 'input') first.focus();
    renderTop();
  }

  function selectOption(btn) {
    if (!current || current.done) return;
    const group = btn.dataset.group, i = +btn.dataset.i;
    app.querySelectorAll(`.opt[data-group="${group}"]`).forEach(b => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
    if (group === 'main') current.sel = i; else current.partSel[+group.slice(1)] = i;
    document.getElementById('warn').innerHTML = '';
  }

  function markOptions(group, options, sel) {
    let right = false;
    app.querySelectorAll(`.opt[data-group="${group}"]`).forEach((b, i) => {
      b.disabled = true;
      const mark = b.querySelector('.mark');
      if (options[i].correct) { b.classList.add('is-right'); mark.textContent = sel === i ? 'Correct' : 'Answer'; if (sel === i) right = true; }
      else if (sel === i) { b.classList.add('is-wrong'); mark.textContent = 'Your answer'; }
      b.setAttribute('aria-pressed', 'false');
    });
    return right;
  }
  function markInput(group, ans, tex, gaveUp) {
    const el = document.getElementById('in-' + group), v = parseNum(el.value), ok = !gaveUp && numOK(v, ans);
    el.disabled = true; el.classList.add(ok ? 'is-right' : 'is-wrong');
    const verdict = app.querySelector(`[data-verdict="${group}"]`);
    verdict.className = 'num-verdict ' + (ok ? 'good' : 'bad');
    verdict.innerHTML = ok ? 'Correct' : `Answer: \\(${tex}\\)`;
    return ok;
  }

  function check(gaveUp) {
    const c = current; if (!c || c.done) return;
    const q = c.q, warn = document.getElementById('warn');
    let score = 0, summary = '';
    if (!gaveUp) {
      // make sure everything has an answer before marking
      let missing = false, bad = false;
      if (c.mode === 'mcq') missing = c.sel === null;
      else if (c.mode === 'input') { const raw = document.getElementById('in-main').value; missing = !raw.trim(); bad = !missing && parseNum(raw) === null; }
      else q.parts.forEach((p, i) => {
        if (c.partModes[i] === 'mcq') { if (c.partSel[i] === null) missing = true; }
        else { const raw = document.getElementById('in-p' + i).value; if (!raw.trim()) missing = true; else if (parseNum(raw) === null) bad = true; }
      });
      if (missing) { warn.innerHTML = `<p class="warn">${c.mode === 'multi' ? 'Answer every part first, or use “I don’t know”.' : 'Choose or type an answer first.'}</p>`; return; }
      if (bad) { warn.innerHTML = '<p class="warn">That is not a number I can read. Use digits, a minus sign, a decimal point or a fraction like 5/2.</p>'; return; }
    }
    warn.innerHTML = '';
    c.done = true;
    if (c.mode === 'mcq') {
      const ok = markOptions('main', q.options, gaveUp ? null : c.sel);
      score = ok ? 1 : 0;
    } else if (c.mode === 'input') {
      score = markInput('main', q.numeric, q.numTex, gaveUp) ? 1 : 0;
    } else {
      let right = 0;
      q.parts.forEach((p, i) => {
        const ok = c.partModes[i] === 'mcq' ? markOptions('p' + i, p.options, gaveUp ? null : c.partSel[i]) : markInput('p' + i, p.numeric, p.numTex, gaveUp);
        if (ok) right++;
        if (!q.sol && p.sol) app.querySelector(`[data-partsol="${i}"]`).innerHTML = `<p class="part-sol">${p.sol.join('<br>')}</p>`;
      });
      score = right / q.parts.length;
      summary = `${right} of ${q.parts.length} parts correct.`;
    }
    const res = record(c.tpl, score, c.hintUsed);
    const s = skillById[c.tpl.skill];
    const full = score >= 0.999;
    let line = `<strong>${esc(s.name)}</strong> mastery went from ${pct(res.before)}% to ${pct(res.after)}%.`;
    if (res.change === 'up') line += ` Three in a row, so this topic moves up to ${LEVEL[res.level].toLowerCase()}.`;
    if (res.change === 'down') line += ` Two misses, so this topic drops back to ${LEVEL[res.level].toLowerCase()} for now.`;
    if (!full) line += ' This type will come back in a few questions with different numbers.';
    if (full && c.hintUsed) line += ' You used the hint, so it counted for half.';
    const sol = (q.sol ? `<details class="solution"${full ? '' : ' open'}><summary>Worked solution</summary><ol>${q.sol.map(x => `<li>${x}</li>`).join('')}</ol></details>` : '') + (full ? '' : fsBlock(c.tpl, q));
    markSheet(fsFor(c.tpl, q), c.tpl.skill);
    document.getElementById('q-actions').innerHTML = '';
    document.getElementById('hint-zone').innerHTML = '';
    const fb = document.getElementById('feedback');
    fb.innerHTML = `<div class="feedback">
      <p class="verdict ${full ? 'good' : 'bad'}">${gaveUp ? 'Here is how it works.' : full ? 'Correct.' : (c.mode === 'multi' && score > 0 ? 'Partly right.' : 'Not quite.')}</p>
      ${summary ? `<p class="verdict-sub">${summary}</p>` : ''}
      ${sol}
      <p class="progress-line">${line}</p>
      <p class="src-note">Booklet reference: ${esc(c.tpl.src)}</p>
      <div class="q-actions">
        <button class="btn btn-primary" type="button" data-act="next" id="next-btn">Next question</button>
        <button class="link" type="button" data-act="home">Back to topics</button>
      </div></div>`;
    typeset(app);
    document.getElementById('m-now').textContent = pct(res.after);
    document.getElementById('m-stroke').innerHTML = stroke(res.before);
    requestAnimationFrame(() => { const bar = document.querySelector('#m-stroke i'); if (bar) { bar.style.width = pct(res.after) + '%'; bar.parentNode.classList.toggle('ready', res.after >= 0.8); } });
    renderTop();
    document.getElementById('next-btn').focus({ preventScroll: true });
  }

  function showHint() {
    if (!current || current.done || !current.q.hint) return;
    current.hintUsed = true;
    const z = document.getElementById('hint-zone');
    z.innerHTML = `<div class="hint">${current.q.hint}${fsBlock(current.tpl, current.q)}</div>`;
    markSheet(fsFor(current.tpl, current.q), current.tpl.skill);
    typeset(z);
    const b = app.querySelector('[data-act="hint"]'); if (b) b.remove();
  }

  /* ---------- mock test ---------- */
  function startMock() {
    stopClock(); current = null; focus = null; markSheet([], null);
    const items = [];
    const draw = (skillId, used) => {
      for (const t of shuffle(bySkill[skillId].filter(x => x.level <= 2 && !used.has(x.id)))) {
        const q = t.gen();
        if (q.options && !q.parts) { used.add(t.id); return { tpl: t, q, sel: null }; }
      }
      return null;
    };
    const used = new Set();
    SKILLS.forEach(s => { for (let i = 0; i < 2; i++) { const it = draw(s.id, used); if (it) items.push(it); } });
    for (const s of shuffle(SKILLS)) { if (items.length >= 25) break; const it = draw(s.id, used); if (it) items.push(it); }
    mock = { items: shuffle(items), i: 0, start: Date.now(), done: false };
    renderMock();
    clock = setInterval(() => { const el = document.getElementById('mock-clock'); if (el && mock) el.textContent = clockText(); }, 1000);
  }
  function clockText() { const s = Math.floor((Date.now() - mock.start) / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
  function renderMock() {
    const it = mock.items[mock.i], n = mock.items.length, last = mock.i === n - 1;
    const left = mock.items.filter(x => x.sel === null).length;
    inkPage = it.ink || (it.ink = []);   // each mock question keeps its own working
    show(`
      <div class="mock-head"><strong>Mock test, question ${mock.i + 1} of ${n}</strong><span class="mock-clock" id="mock-clock">${clockText()}</span></div>
      <div class="stem">${it.q.stem}</div>
      ${optionsHTML(it.q.options, 'mock')}
      <div class="q-actions">
        ${last ? '' : '<button class="btn btn-primary" type="button" data-act="mock-next">Next</button>'}
        ${mock.i > 0 ? '<button class="btn" type="button" data-act="mock-prev">Previous</button>' : ''}
        <button class="${last ? 'btn btn-primary' : 'link'}" type="button" data-act="mock-finish">Finish and mark${left ? ` (${left} unanswered)` : ''}</button>
        <button class="link" type="button" data-act="home">Quit test</button>
      </div>
      ${WORKSPACE}
      <ul class="dots">${mock.items.map((x, i) => `<li><button type="button" class="${x.sel !== null ? 'done' : ''}${i === mock.i ? ' here' : ''}" data-goto="${i}" aria-label="Go to question ${i + 1}">${i + 1}</button></li>`).join('')}</ul>
      <p class="num-help">No marking until the end. The booklet suggests about 45 seconds per multiple choice question. The formula sheet is allowed, so use it.</p>`);
    if (it.sel !== null) { const b = app.querySelector(`.opt[data-i="${it.sel}"]`); if (b) b.setAttribute('aria-pressed', 'true'); }
  }
  function finishMock() {
    stopClock();
    const time = clockText(), n = mock.items.length;
    const per = {}; let right = 0;
    mock.items.forEach(it => {
      const ok = it.sel !== null && it.q.options[it.sel].correct;
      state.n++;
      record(it.tpl, ok ? 1 : 0, false);
      const p = per[it.tpl.skill] || (per[it.tpl.skill] = { r: 0, n: 0 });
      p.n++; if (ok) { p.r++; right++; }
      it.ok = ok;
    });
    const rows = SKILLS.filter(s => per[s.id]).map(s => `<tr class="${per[s.id].r < per[s.id].n ? 'low' : ''}"><td>${esc(s.name)}</td><td>${per[s.id].r} / ${per[s.id].n}</td></tr>`).join('');
    const missed = mock.items.filter(it => !it.ok).map(it => {
      const c = it.q.options.find(o => o.correct);
      return `<li><div class="stem">${it.q.stem}</div>
        <p class="yours">Your answer: ${it.sel === null ? 'left blank' : it.q.options[it.sel].html}</p>
        <p class="right">Correct answer: ${c.html}</p>
        <details class="solution"><summary>Worked solution</summary><ol>${it.q.sol.map(x => `<li>${x}</li>`).join('')}</ol></details></li>`;
    }).join('');
    mock = null;
    show(`
      <h2>Mock test result</h2>
      <p class="score">${right} / ${n} <small>in ${time}</small></p>
      <p class="lede">${right === n ? 'Full marks. Try the written questions in practice next.' : 'Your topic levels have been updated, so practice will now lean toward what you missed here.'}</p>
      <div class="actions">
        <button class="btn btn-primary" type="button" data-act="practice">Practise what I missed</button>
        <button class="btn" type="button" data-act="mock">Take another mock test</button>
        <button class="link" type="button" data-act="home">Back to topics</button>
      </div>
      <h2 class="section-gap">Score by topic</h2>
      <table class="results"><thead><tr><th>Topic</th><th>Score</th></tr></thead><tbody>${rows}</tbody></table>
      ${missed ? `<h2 class="section-gap">Questions to go over</h2><ul class="missed">${missed}</ul>` : ''}`);
    renderTop();
  }

  /* ---------- events ---------- */
  document.addEventListener('click', e => {
    const opt = e.target.closest('.opt');
    if (opt && !opt.disabled) {
      if (mock) {
        mock.items[mock.i].sel = +opt.dataset.i;
        app.querySelectorAll('.opt').forEach(b => b.setAttribute('aria-pressed', b === opt ? 'true' : 'false'));
        const d = app.querySelector('.dots .here'); if (d) d.classList.add('done');
        const f = app.querySelector('[data-act="mock-finish"]'); const left = mock.items.filter(x => x.sel === null).length;
        if (f) f.textContent = 'Finish and mark' + (left ? ` (${left} unanswered)` : '');
      } else selectOption(opt);
      return;
    }
    const topic = e.target.closest('.topic');
    if (topic) { focus = topic.dataset.skill; nextQuestion(); return; }
    const go = e.target.closest('[data-goto]');
    if (go && mock) { mock.i = +go.dataset.goto; renderMock(); return; }
    const act = e.target.closest('[data-act]');
    if (!act) return;
    switch (act.dataset.act) {
      case 'practice': focus = null; nextQuestion(); break;
      case 'mock': startMock(); break;
      case 'home': home(); break;
      case 'check': check(false); break;
      case 'giveup': check(true); break;
      case 'hint': showHint(); break;
      case 'next': nextQuestion(); break;
      case 'mock-next': if (mock.i < mock.items.length - 1) { mock.i++; renderMock(); } break;
      case 'mock-prev': if (mock.i > 0) { mock.i--; renderMock(); } break;
      case 'mock-finish': finishMock(); break;
    }
  });

  document.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const typing = e.target.matches && e.target.matches('input');
    if (e.key === 'Enter') {
      if (!current || current.done) return;
      const unpicked = e.target.closest && e.target.closest('.opt[aria-pressed="false"]');
      const onControl = e.target.closest && e.target.closest('.btn, .link, summary');
      if (typing || (!unpicked && !onControl && current.mode === 'mcq' && current.sel !== null)) { e.preventDefault(); check(false); }
      return;
    }
    if (typing) return;
    if (e.key.toLowerCase() === 'f') { e.preventDefault(); toggleSheet(); return; }
    if (sheet.open) return;
    const idx = 'abcd'.indexOf(e.key.toLowerCase()) >= 0 ? 'abcd'.indexOf(e.key.toLowerCase()) : '1234'.indexOf(e.key);
    if (idx < 0) return;
    const single = (current && !current.done && current.mode === 'mcq') || mock;
    if (!single) return;
    const b = app.querySelectorAll('.opt')[idx];
    if (b && !b.disabled) b.click();
  });

  document.getElementById('brand').addEventListener('click', home);
  document.getElementById('sheet-open').addEventListener('click', toggleSheet);
  document.getElementById('sheet-close').addEventListener('click', () => sheet.close());
  sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); });

  const resetZone = document.getElementById('reset-zone');
  resetZone.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'reset') resetZone.innerHTML = 'Erase all progress on this device? <button class="link" id="reset-yes" type="button">Yes, erase it</button> <button class="link" id="reset-no" type="button">Keep it</button>';
    else {
      if (b.id === 'reset-yes') { state = fresh(); save(); home(); }
      resetZone.innerHTML = '<button class="link" id="reset" type="button">Reset my progress</button>';
    }
  });

  home();
})();
