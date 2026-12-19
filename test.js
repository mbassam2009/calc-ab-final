// Runs every generator many times and checks structure, maths self-checks and LaTeX validity.
const { SKILLS, TEMPLATES, FS, FS_LEFT, FS_RIGHT, NOT_ON_SHEET } = require('./questions.js');
let katex = null; try { katex = require('katex'); } catch (e) {}
const N = +process.argv[2] || 400;
let fails = 0, total = 0; const failSet = {};
function fail(id, msg, q) { fails++; failSet[id + ': ' + msg] = (failSet[id + ': ' + msg] || 0) + 1; if (failSet[id + ': ' + msg] === 1) console.log('FAIL', id, msg, q ? JSON.stringify(q).slice(0, 400) : ''); }
function tex(id, s) {
  if (!katex || typeof s !== 'string') return;
  if (/NaN|\[object|Infinity/.test(s)) fail(id, 'bad text: ' + s.slice(0, 120));
  const maths = (s.match(/\\\((.+?)\\\)/gs) || []).join(' ').replace(/\\overset\{\\text\{[^}]*\}\}/g, '').replace(/\\text\{[^}]*\}/g, 'T');
  if (/undefined|\+ -|- -|\{\}|--|\+ \+|\b1x|\{1\}\}|[^0-9]0x/.test(maths)) fail(id, 'maths glitch: ' + s.slice(0, 160));
  const re = /\\\((.+?)\\\)/gs; let mt;
  while ((mt = re.exec(s))) { try { katex.renderToString(mt[1], { throwOnError: true, strict: 'error' }); } catch (e) { fail(id, 'katex: ' + e.message.slice(0, 80) + ' :: ' + mt[1].slice(0, 80)); } }
  const stripped = s.replace(/\\\((.+?)\\\)/gs, '');
  if (/\\[a-zA-Z(]/.test(stripped)) fail(id, 'tex outside delimiters: ' + stripped.slice(0, 100));
}
function checkQ(id, q, isPart) {
  tex(id, q.stem); tex(id, q.hint); (q.sol || []).forEach(s => tex(id, s));
  if (!q.stem) fail(id, 'no stem');
  if (q.chk && !q.chk.every(Boolean)) fail(id, 'maths self-check failed', { stem: q.stem, chk: q.chk });
  (q.fs || []).forEach(k => { if (!FS[k]) fail(id, 'unknown fs ' + k); });
  if (q.parts) { if (q.parts.length < 2) fail(id, 'too few parts'); q.parts.forEach(p => checkQ(id, p, true)); if (!q.sol && !q.parts.every(p => p.sol)) fail(id, 'multi without solution'); return; }
  if (!isPart && (!q.sol || !q.sol.length)) fail(id, 'no solution');
  if (!q.options && q.numeric === undefined) fail(id, 'no answer mode');
  if (q.options) {
    if (q.options.length !== 4) fail(id, 'options != 4 (' + q.options.length + ')', q.options);
    if (q.options.filter(o => o.correct).length !== 1) fail(id, 'need exactly one correct');
    if (new Set(q.options.map(o => o.html)).size !== q.options.length) fail(id, 'duplicate option text', q.options);
    const vs = q.options.filter(o => o.v !== undefined).map(o => o.v.toFixed(6));
    if (new Set(vs).size !== vs.length) fail(id, 'duplicate option value', q.options);
    q.options.forEach(o => tex(id, o.html));
    const c = q.options.find(o => o.correct);
    if (q.numeric !== undefined && c && c.v !== undefined && Math.abs(c.v - q.numeric) > 1e-9) fail(id, 'numeric != correct option');
  }
  if (q.numeric !== undefined) { if (!Number.isFinite(q.numeric)) fail(id, 'numeric not finite'); if (!q.numTex) fail(id, 'no numTex'); tex(id, '\\(' + q.numTex + '\\)'); }
}
Object.values(FS).forEach(l => tex('formula sheet ' + l.id, '\\(' + l.tex + '\\)'));
Object.entries(NOT_ON_SHEET).forEach(([k, v]) => { tex('not on sheet ' + k, v); if (!SKILLS.find(s => s.id === k)) fail(k, 'unknown skill in NOT_ON_SHEET'); });
if (FS_LEFT.length !== 10 || FS_RIGHT.length !== 12) fail('formula sheet', 'line count');
const perSkill = {};
for (const t of TEMPLATES) {
  perSkill[t.skill] = perSkill[t.skill] || {}; perSkill[t.skill][t.level] = (perSkill[t.skill][t.level] || 0) + 1;
  t.fs.forEach(id => { if (!FS[id]) fail(t.id, 'unknown formula sheet line ' + id); });
  for (let i = 0; i < N; i++) { total++; let q; try { q = t.gen(); } catch (e) { fail(t.id, 'threw: ' + e.message); continue; } checkQ(t.id, q, false); }
}
for (const s of SKILLS) { if (!perSkill[s.id]) fail(s.id, 'skill has no templates'); else if (!perSkill[s.id][1]) fail(s.id, 'no level 1 template'); }
console.log(`${TEMPLATES.length} templates, ${total} questions generated, katex ${katex ? 'on' : 'OFF'}, failures: ${fails}`);
console.log(Object.entries(perSkill).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join('\n'));
process.exit(fails ? 1 : 0);
