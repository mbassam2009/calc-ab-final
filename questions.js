/* Question generators for the AP Calculus AB Semester 1 final revision booklet.
   Every template is tied to a question in the booklet (see `src`) and re-rolls the numbers each time. */
(function (root) {
  'use strict';

  const L = String.raw;
  const m = s => '\\(' + s + '\\)';

  const R = {
    int(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); },
    pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; },
    nz(a, b) { let v = 0; while (v === 0) v = R.int(a, b); return v; },
    shuffle(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      return a;
    }
  };

  /* ---------- formatting helpers ---------- */
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a || 1; }
  function frac(n, d) {
    if (d === undefined) d = 1;
    if (d < 0) { n = -n; d = -d; }
    const g = gcd(n, d); n /= g; d /= g;
    if (d === 1) return String(n);
    return (n < 0 ? '-' : '') + L`\dfrac{${Math.abs(n)}}{${d}}`;
  }
  function fmt(v) { return Number.isInteger(v) ? String(v) : String(parseFloat(v.toFixed(3))); }
  const cf = a => a === 1 ? '' : a === -1 ? '-' : String(a);
  const par = a => a < 0 ? `(${a})` : String(a);
  // sparse polynomial: [[coef, power], ...]
  function sp(terms, v) {
    v = v || 'x';
    let s = '';
    for (const [a, p] of terms) {
      if (a === 0) continue;
      const abs = Math.abs(a);
      const body = p === 0 ? String(abs) : ((abs === 1 ? '' : abs) + v + (p === 1 ? '' : `^{${p}}`));
      s += s === '' ? ((a < 0 ? '-' : '') + body) : ((a < 0 ? ' - ' : ' + ') + body);
    }
    return s || '0';
  }
  const poly = (c, v) => sp(c.map((a, i) => [a, c.length - 1 - i]), v);
  const fac = r => r === 0 ? 'x' : `(x ${r > 0 ? '-' : '+'} ${Math.abs(r)})`;
  const half = v => Number.isInteger(v) ? String(v) : frac(Math.round(v * 2), 2);
  function iv(a, b) {
    const t = v => v === -Infinity ? L`-\infty` : v === Infinity ? L`\infty` : (typeof v === 'number' ? half(v) : v);
    return m(`(${t(a)},\\ ${t(b)})`);
  }
  function ek(c, p) {
    const e = p === 0 ? '' : p === 1 ? 'e' : `e^{${p}}`;
    if (e === '') return String(c);
    return (c === 1 ? '' : c === -1 ? '-' : c) + e;
  }
  function sqrtFrac(n, d) {
    const g = gcd(n, d); n /= g; d /= g;
    const rn = Math.round(Math.sqrt(n)), rd = Math.round(Math.sqrt(d));
    if (rn * rn === n && rd * rd === d) return frac(rn, rd);
    if (d === 1) return L`\sqrt{${n}}`;
    return L`\sqrt{\dfrac{${n}}{${d}}}`;
  }
  const lt = (mm, b) => 'y = ' + poly([mm, b]);

  /* ---------- option builders ---------- */
  function mc(correct, ds) {
    const norm = o => (typeof o === 'string') ? { h: o, k: o } : o;
    const c = norm(correct);
    const seen = new Set([c.k]);
    const out = [{ html: c.h, correct: true, v: c.v }];
    for (const d0 of ds) {
      const d = norm(d0);
      if (seen.has(d.k)) continue;
      seen.add(d.k);
      out.push({ html: d.h, correct: false, v: d.v });
      if (out.length === 4) break;
    }
    return R.shuffle(out);
  }
  function qv(n, d) { if (d === undefined) d = 1; return { h: m(frac(n, d)), k: '#' + (n / d).toFixed(6), v: n / d, tex: frac(n, d) }; }
  function qd(v, unit) { return { h: m(fmt(v) + (unit || '')), k: '#' + v.toFixed(6), v: v, tex: fmt(v) }; }
  function mcNum(c, ds) {
    const list = ds.slice();
    const base = Math.round(c.v);
    for (let i = 1; i <= 4; i++) { list.push(qv(base + i)); list.push(qv(base - i)); }
    return mc(c, list);
  }
  const TXT = {
    dne: { h: 'Does not exist', k: 'dne' },
    inf: { h: m(L`\infty`), k: 'inf' }
  };

  /* ---------- numeric self-checks (used by the test suite) ---------- */
  function dOK(f, df, pts) {
    pts = pts || [0.4, 0.9, 1.7, -0.7];
    return pts.every(x => {
      const h = 1e-5, nd = (f(x + h) - f(x - h)) / (2 * h);
      return Math.abs(nd - df(x)) < 1e-4 * (1 + Math.abs(nd));
    });
  }
  function lOK(f, at, v) {
    const xs = at === Infinity ? [1e6, 1e7] : [at + 1e-3, at - 1e-3];
    return xs.every(x => Math.abs(f(x) - v) < 2e-2 * (1 + Math.abs(v)));
  }
  const near = (a, b) => Math.abs(a - b) < 1e-9;

  /* ---------- shared maths objects ---------- */
  const PAIRS = [[-1, 3], [1, 3], [-3, 1], [-2, 2], [-1, 1], [0, 2], [-2, 0], [2, 4], [-3, -1], [1, 5]];
  function cubic(p, q, d) {
    const c2 = -3 * (p + q) / 2, c1 = 3 * p * q;
    const f = x => x ** 3 + c2 * x * x + c1 * x + d;
    return {
      p, q, d, c2, c1, f, infl: (p + q) / 2,
      tex: poly([1, c2, c1, d]), d1: poly([3, 2 * c2, c1]), d2: poly([6, 2 * c2]),
      d1fac: `3${fac(p)}${fac(q)}`,
      df: x => 3 * x * x + 2 * c2 * x + c1
    };
  }
  function randCubic() { const [p, q] = R.pick(PAIRS); return cubic(p, q, R.int(-4, 9)); }
  const pair = (a, b) => { const lo = Math.min(a, b), hi = Math.max(a, b); return m(`x = ${lo}`) + ' and ' + m(`x = ${hi}`); };

  /* ---------- the exam formula sheet, line for line ---------- */
  const D = L`\dfrac{d}{dx}`;
  const FS_LEFT = [
    ['c', L`${D}[c] = 0`],
    ['pow', L`${D}[x^{n}] = n\cdot x^{n-1}`],
    ['km', L`${D}[k\cdot f(x)] = k\cdot f'(x)`],
    ['sum', L`${D}[f(x)\pm g(x)] = f'(x)\pm g'(x)`],
    ['prod', L`${D}[f(x)\cdot g(x)] = f'(x)g(x) + f(x)g'(x)`],
    ['quot', L`${D}\left[\dfrac{f(x)}{g(x)}\right] = \dfrac{f'(x)g(x) - f(x)g'(x)}{[g(x)]^{2}}`],
    ['chain', L`${D}[f(g(x))] = f'(g(x))\cdot g'(x)`],
    ['gpow', L`${D}[(g(x))^{n}] = n\cdot (g(x))^{n-1}\cdot g'(x)`],
    ['ex', L`${D}[e^{x}] = e^{x}`],
    ['eg', L`${D}[e^{g(x)}] = e^{g(x)}\cdot g'(x)`]
  ];
  const FS_RIGHT = [
    ['sin', L`${D}[\sin x] = \cos x`],
    ['cos', L`${D}[\cos x] = -\sin x`],
    ['tan', L`${D}[\tan x] = \sec^{2} x`],
    ['cot', L`${D}[\cot x] = -\csc^{2} x`],
    ['sec', L`${D}[\sec x] = \sec x\cdot \tan x`],
    ['csc', L`${D}[\csc x] = -\csc x\cdot \cot x`],
    ['bx', L`${D}[b^{x}] = b^{x}\cdot \ln b`],
    ['bg', L`${D}[b^{g(x)}] = b^{g(x)}\cdot g'(x)\cdot \ln b`],
    ['ln', L`${D}[\ln x] = \dfrac{1}{x}`],
    ['lng', L`${D}[\ln(g(x))] = \dfrac{g'(x)}{g(x)}`],
    ['logb', L`${D}[\log_{b} x] = \dfrac{1}{x\cdot \ln b}`],
    ['logbg', L`${D}[\log_{b}(g(x))] = \dfrac{g'(x)}{g(x)\cdot \ln b}`]
  ];
  const FS = {};
  FS_LEFT.concat(FS_RIGHT).forEach(r => { FS[r[0]] = { id: r[0], tex: r[1] }; });
  // Which sheet lines each question type uses.
  const FSMAP = {
    rules_poly: ['pow', 'km', 'sum', 'c'], rules_eval: ['pow', 'sum'], rules_sqrt: ['pow', 'km'], rules_trig: ['sin', 'cos', 'chain'], rules_split: ['pow', 'sum'],
    explog_exp_eval: ['eg'], explog_ln_eval: ['lng'], explog_ln_lin: ['lng'], explog_ln_quad: ['lng'], explog_exp_chain: ['eg'], explog_logbase: ['logb'], explog_written: ['eg', 'lng'],
    pq_basic: ['prod', 'ex', 'pow'], pq_prod1: ['prod', 'ex'], pq_prod2: ['prod', 'eg'], pq_quot: ['quot'], pq_quot_exp: ['quot', 'eg'], pq_written: ['prod', 'quot', 'eg', 'lng'],
    tan_slope: ['pow'], tan_line_poly: ['pow'], tan_line_ln: ['ln'], tan_written: ['pow'],
    imp_ellipse_expr: ['pow', 'gpow'], imp_ellipse_slope: ['pow', 'gpow'], imp_xy_expr: ['pow', 'gpow', 'prod'], imp_xy_slope: ['pow', 'gpow', 'prod'], imp_written: ['pow', 'gpow', 'prod'],
    id_crit_quad: ['pow'], id_crit_cubic: ['pow'], id_interval_quad: ['pow'], id_cubic: ['pow'], id_written: ['pow'],
    ex_cubic_where: ['pow'], ex_cubic_value: ['pow'], ex_quartic: ['pow'], ex_written: ['pow'],
    ab_vertex: ['pow'], ab_closed_where: ['pow'], ab_closed_quad: ['pow'], ab_written: ['pow'],
    cc_f2_cubic: ['pow'], cc_f2_quartic: ['pow'], cc_inflect_cubic: ['pow'], cc_power: ['pow'], cc_quartic: ['pow'], cc_written_cubic: ['pow'], cc_written_quartic: ['pow'],
    lim_factor: ['pow'], lim_exp: ['eg'], lim_sin: ['sin', 'chain'], lim_cos: ['cos', 'sin', 'chain'], lim_exp_sin: ['eg', 'sin', 'chain'], lim_ln: ['lng'], lim_written: ['eg', 'sin', 'chain'], lim_xsinx: ['sin', 'cos', 'chain'],
    op_area_x: ['pow'], op_wall: ['pow'], op_wall_written: ['pow'], op_rect: ['pow'], op_rect_written: ['pow']
  };
  // What the exam formula sheet does NOT give you, by topic.
  const NOT_ON_SHEET = {
    tangent: L`The tangent line at \(x = a\): \(y - f(a) = f'(a)(x - a)\).`,
    implicit: L`Treat \(y\) as \(g(x)\): the \((g(x))^{n}\) line gives \(\dfrac{d}{dx}[y^{2}] = 2y\,\dfrac{dy}{dx}\), and \(xy\) needs the product line.`,
    incdec: L`Critical numbers are where \(f'(x) = 0\) or \(f'\) is undefined. \(f' > 0\) means increasing, \(f' < 0\) means decreasing.`,
    extrema: L`\(f'\) changing \(+\) to \(-\) is a local maximum, \(-\) to \(+\) is a local minimum. Second derivative test: \(f'(c) = 0\) with \(f''(c) < 0\) is a maximum, \(f''(c) > 0\) is a minimum.`,
    absolute: L`On \([a, b]\), compare \(f\) at every critical number inside the interval and at both endpoints.`,
    concavity: L`\(f'' > 0\) is concave up, \(f'' < 0\) is concave down. A point of inflection needs \(f''\) to change sign.`,
    limits: L`L’Hôpital’s Rule: for \(\tfrac{0}{0}\) or \(\tfrac{\infty}{\infty}\), \(\displaystyle\lim \dfrac{f(x)}{g(x)} = \lim \dfrac{f'(x)}{g'(x)}\). For \(x \to \infty\) with equal degrees, the limit is the ratio of leading coefficients.`,
    optim: L`Write the constraint, turn the quantity into a function of one variable, set its derivative to 0, and confirm with the second derivative.`
  };

  const SKILLS = [
    { id: 'rules', name: 'Derivative rules', blurb: 'Power rule, square roots, sine and cosine' },
    { id: 'explog', name: 'Exponential and log derivatives', blurb: 'e to a power, ln and log base a, with the chain rule' },
    { id: 'prodquot', name: 'Product and quotient rules', blurb: 'Products with e to the x, and fractions' },
    { id: 'tangent', name: 'Tangent lines', blurb: 'Slope at a point and the equation of the tangent' },
    { id: 'implicit', name: 'Implicit differentiation', blurb: 'dy/dx for curves like x² + xy + y² = 7' },
    { id: 'incdec', name: 'Critical numbers, increasing and decreasing', blurb: 'Where f′ is zero and the sign of f′' },
    { id: 'extrema', name: 'Local maxima and minima', blurb: 'First and second derivative tests' },
    { id: 'absolute', name: 'Absolute extrema on a closed interval', blurb: 'Compare critical numbers and endpoints' },
    { id: 'concavity', name: 'Concavity and inflection points', blurb: 'The sign of f″ and where it changes' },
    { id: 'limits', name: 'Limits and L’Hôpital’s Rule', blurb: '0/0 and ∞/∞ forms' },
    { id: 'optim', name: 'Optimization', blurb: 'Fencing and rectangle problems' }
  ];

  const T = [];
  const G = {};
  function add(id, skill, level, src, gen) { T.push({ id, skill, level, src, gen, fs: FSMAP[id] || [] }); G[id] = gen; }

  /* ================= 1. Derivative rules ================= */

  add('rules_poly', 'rules', 1, 'MCQ 31', () => {
    const a = R.int(2, 6), n = R.int(3, 6), b = R.int(2, 6), c = R.int(1, 9), s = R.pick([1, -1]);
    const f = sp([[a, n], [s * b, 2], [c, 0]]), ans = sp([[a * n, n - 1], [s * 2 * b, 1]]);
    return {
      stem: L`Differentiate \(f(x) = ${f}\).`,
      options: mc(m(ans), [m(sp([[a, n - 1], [s * 2 * b, 1]])), m(sp([[a * n, n], [s * 2 * b, 1]])), m(sp([[a * n, n - 1], [s * b, 1]])), m(sp([[a * n, n - 1], [s * 2 * b, 1], [c, 0]]))]),
      hint: L`Power rule on each term: \(\dfrac{d}{dx}[x^n] = nx^{n-1}\). A constant differentiates to 0.`,
      sol: [L`\(\dfrac{d}{dx}\left[${a}x^{${n}}\right] = ${a}\cdot ${n}\,x^{${n - 1}} = ${a * n}x^{${n - 1}}\)`,
        L`\(\dfrac{d}{dx}\left[${sp([[s * b, 2]])}\right] = ${sp([[s * 2 * b, 1]])}\), and the constant \(${c}\) goes to 0.`,
        L`\(f'(x) = ${ans}\)`],
      chk: [dOK(x => a * x ** n + s * b * x * x + c, x => a * n * x ** (n - 1) + s * 2 * b * x)]
    };
  });

  add('rules_eval', 'rules', 1, 'MCQ 21', () => {
    const k = R.int(2, 9), c = R.pick([1, 2, 3, -1, -2]);
    const v = qv(3 * c * c - k);
    return {
      stem: L`If \(f(x) = x^{3} - ${k}x\), then \(f'(${c})\) equals:`,
      options: mcNum(v, [qv(c ** 3 - k * c), qv(3 * c * c), qv(3 * c - k), qv(6 * c), qv(3 * c * c + k)]),
      numeric: v.v, numTex: v.tex,
      hint: L`Differentiate first, then substitute \(x = ${c}\). Do not substitute into \(f\) itself.`,
      sol: [L`\(f'(x) = 3x^{2} - ${k}\)`, L`\(f'(${c}) = 3${c < 0 ? `(${c})` : `(${c})`}^{2} - ${k} = ${3 * c * c} - ${k} = ${v.tex}\)`],
      chk: [near(3 * c * c - k, v.v), dOK(x => x ** 3 - k * x, x => 3 * x * x - k)]
    };
  });

  add('rules_sqrt', 'rules', 2, 'MCQ 32', () => {
    const a = R.pick([1, 2, 3, 4, 5, 6, 8]);
    const f = (a === 1 ? '' : a) + L`\sqrt{x}`;
    const ans = a % 2 === 0 ? L`\dfrac{${a / 2}}{\sqrt{x}}` : L`\dfrac{${a}}{2\sqrt{x}}`;
    return {
      stem: L`If \(f(x) = ${f}\), then \(f'(x)\) is:`,
      options: mc(m(ans), [m(L`${2 * a}\sqrt{x}`), m(L`\dfrac{${a}}{\sqrt{x}}`), m(L`\dfrac{${a === 1 ? '' : a}\sqrt{x}}{2}`), m(L`\dfrac{${2 * a}}{\sqrt{x}}`)]),
      hint: L`Write \(\sqrt{x}\) as \(x^{1/2}\) and use the power rule.`,
      sol: [L`\(f(x) = ${a === 1 ? '' : a}x^{1/2}\)`,
        L`\(f'(x) = ${a === 1 ? '' : a + L`\cdot`}\tfrac{1}{2}x^{-1/2} = ${ans}\)`],
      chk: [dOK(x => a * Math.sqrt(x), x => a / (2 * Math.sqrt(x)), [0.5, 1.3, 2.2])]
    };
  });

  add('rules_trig', 'rules', 1, 'MCQ 33', () => {
    const k = R.int(2, 7), isSin = Math.random() < 0.6;
    const S = L`\sin(${k}x)`, C = L`\cos(${k}x)`;
    const ans = isSin ? `${k}${C}` : `-${k}${S}`;
    const ds = isSin ? [C, `-${k}${C}`, `${k}${S}`, `-${k}${S}`] : [`${k}${S}`, `-${S}`, `-${k}${C}`, `${k}${C}`];
    return {
      stem: L`The derivative of \(${isSin ? S : C}\) is:`,
      options: mc(m(ans), ds.map(m)),
      hint: isSin ? L`\(\dfrac{d}{dx}[\sin u] = \cos u \cdot u'\)` : L`\(\dfrac{d}{dx}[\cos u] = -\sin u \cdot u'\)`,
      sol: [L`Chain rule with inside function \(u = ${k}x\), so \(u' = ${k}\).`,
        isSin ? L`\(\dfrac{d}{dx}[\sin(${k}x)] = \cos(${k}x)\cdot ${k} = ${ans}\)` : L`\(\dfrac{d}{dx}[\cos(${k}x)] = -\sin(${k}x)\cdot ${k} = ${ans}\)`],
      chk: [isSin ? dOK(x => Math.sin(k * x), x => k * Math.cos(k * x)) : dOK(x => Math.cos(k * x), x => -k * Math.sin(k * x))]
    };
  });

  add('rules_split', 'rules', 2, 'MCQ 34', () => {
    const a = R.int(1, 9), s = R.pick([1, 1, -1]);
    const sg = s > 0 ? '+' : '-', op = s > 0 ? '-' : '+';
    const ans = L`1 ${op} \dfrac{${a}}{x^{2}}`;
    return {
      stem: L`If \(f(x) = \dfrac{x^{2} ${sg} ${a}}{x}\), then \(f'(x)\) is:`,
      options: mc(m(ans), [m(L`1 ${sg} \dfrac{${a}}{x^{2}}`), m(L`2x - ${a}`), m(L`2x`), m('2')]),
      hint: L`Split the fraction first: \(\dfrac{x^{2} ${sg} ${a}}{x} = x ${sg} \dfrac{${a}}{x}\).`,
      sol: [L`\(f(x) = x ${sg} ${a === 1 ? '' : a}x^{-1}\)`, L`\(f'(x) = 1 ${op} ${a === 1 ? '' : a}x^{-2} = ${ans}\)`],
      chk: [dOK(x => (x * x + s * a) / x, x => 1 - s * a / (x * x))]
    };
  });

  add('rules_sheet', 'rules', 1, 'Formula sheet', () => {
    const k = R.int(2, 7), a = R.int(2, 6);
    const V = R.pick([
      { lead: L`The formula sheet only lists \(\dfrac{d}{dx}[\sin x] = \cos x\). Which other line do you need for \(y = \sin(${k}x)\)?`, key: 'chain', ds: ['prod', 'gpow', 'sum'], why: L`\(\sin(${k}x)\) is one function inside another, so the chain rule line applies: \(\cos(${k}x)\cdot ${k}\).` },
      { lead: L`The formula sheet only lists \(\dfrac{d}{dx}[\cos x] = -\sin x\). Which other line do you need for \(y = \cos(${k}x)\)?`, key: 'chain', ds: ['prod', 'gpow', 'sum'], why: L`\(\cos(${k}x)\) is one function inside another, so the chain rule line applies: \(-\sin(${k}x)\cdot ${k}\).` },
      { lead: L`The formula sheet has no line for \(\sqrt{x}\). Which line do you use for \(y = ${a}\sqrt{x}\) after rewriting it as \(${a}x^{1/2}\)?`, key: 'pow', ds: ['prod', 'ex', 'bx'], why: L`With \(n = \tfrac{1}{2}\) the power line gives \(${a}\cdot\tfrac{1}{2}x^{-1/2}\).` },
      { lead: L`Which line of the formula sheet tells you that the \(+\,${a}\) in \(f(x) = x^{3} + ${a}\) disappears when you differentiate?`, key: 'c', ds: ['pow', 'km', 'ex'], why: 'The derivative of a constant is 0.' }
    ]);
    return {
      stem: V.lead,
      options: mc(m(FS[V.key].tex), V.ds.map(x => m(FS[x].tex))),
      hint: 'Open the formula sheet and match the shape of the function to the bracket on the left of each line.',
      sol: [V.why], fs: [V.key]
    };
  });

  /* ================= 2. Exponential and log derivatives ================= */

  add('explog_which', 'explog', 1, 'Formula sheet', () => {
    const a = R.int(2, 9), b = R.int(1, 9), base = R.pick([2, 3, 5, 7, 10]);
    const V = R.pick([
      { y: L`\ln(${poly([a, -b])})`, key: 'lng', ds: ['ln', 'logb', 'eg'], why: L`The inside is \(g(x) = ${poly([a, -b])}\), not plain \(x\), so use the \(\ln(g(x))\) line.` },
      { y: L`\ln(${sp([[a, 2], [b, 0]])})`, key: 'lng', ds: ['ln', 'logbg', 'gpow'], why: L`The inside is \(g(x) = ${sp([[a, 2], [b, 0]])}\), not plain \(x\), so use the \(\ln(g(x))\) line.` },
      { y: L`e^{${sp([[a, 2], [-b, 0]])}}`, key: 'eg', ds: ['ex', 'pow', 'bx'], why: L`The exponent is \(g(x) = ${sp([[a, 2], [-b, 0]])}\), not plain \(x\), so use the \(e^{g(x)}\) line. The power line does not apply because the variable is in the exponent.` },
      { y: L`\log_{${base}} x`, key: 'logb', ds: ['ln', 'lng', 'bx'], why: L`This is a logarithm with base \(b = ${base}\), so use the \(\log_b x\) line.` }
    ]);
    return {
      stem: L`Which line of the formula sheet gives the derivative of \(y = ${V.y}\) directly?`,
      options: mc(m(FS[V.key].tex), V.ds.map(x => m(FS[x].tex))),
      hint: L`Check whether the inside is plain \(x\) or a function \(g(x)\).`,
      sol: [V.why], fs: [V.key]
    };
  });


  add('explog_exp_eval', 'explog', 2, 'MCQ 5', () => {
    const a = R.int(3, 5), b = R.int(1, 2);
    const u = sp([[a, 2], [-b, 0]]);
    return {
      stem: L`If \(f(x) = e^{${u}}\), then \(f'(1)\) is:`,
      options: mc(m(ek(2 * a, a - b)), [m(ek(a, a - b)), m(ek(2 * a, a)), m(ek(a, a)), m(ek(2 * a, a - b + 1))]),
      hint: L`\(\dfrac{d}{dx}[e^{u}] = e^{u}\cdot u'\). Find \(u'\) before you substitute.`,
      sol: [L`\(u = ${u}\), so \(u' = ${2 * a}x\).`, L`\(f'(x) = ${2 * a}x\,e^{${u}}\)`,
        L`\(f'(1) = ${2 * a}\,e^{${a}-${b}} = ${ek(2 * a, a - b)}\)`],
      chk: [dOK(x => Math.exp(a * x * x - b), x => 2 * a * x * Math.exp(a * x * x - b), [1, 0.3])]
    };
  });

  add('explog_ln_eval', 'explog', 2, 'MCQ 6', () => {
    const a = R.int(1, 4), b = R.int(1, 5), c = R.int(1, 3);
    const u = sp([[a, 2], [b, 0]]), den = a * c * c + b;
    const v = qv(2 * a * c, den);
    return {
      stem: L`If \(f(x) = \ln(${u})\), then \(f'(${c})\) is:`,
      options: mcNum(v, [qv(a * c, den), qv(1, den), qv(2 * a * c, 2 * a * c + b), qv(2 * a, den), qv(2 * a * c)]),
      numeric: v.v, numTex: v.tex,
      hint: L`\(\dfrac{d}{dx}[\ln u] = \dfrac{u'}{u}\)`,
      sol: [L`\(u = ${u}\), so \(u' = ${2 * a}x\).`, L`\(f'(x) = \dfrac{${2 * a}x}{${u}}\)`,
        L`\(f'(${c}) = \dfrac{${2 * a * c}}{${den}}${v.tex !== L`\dfrac{${2 * a * c}}{${den}}` ? ' = ' + v.tex : ''}\)`],
      chk: [dOK(x => Math.log(a * x * x + b), x => 2 * a * x / (a * x * x + b), [c])]
    };
  });

  add('explog_ln_lin', 'explog', 1, 'MCQ 22', () => {
    const a = R.int(2, 9), b = R.int(1, 9), s = R.pick([1, -1]);
    const u = poly([a, s * b]);
    return {
      stem: L`The derivative of \(\ln(${u})\) is:`,
      options: mc(m(L`\dfrac{${a}}{${u}}`), [m(L`\dfrac{1}{${u}}`), m(L`\dfrac{1}{${a}}`), m(L`${a}\ln(${u})`), m(L`\dfrac{${a}}{x}`)]),
      hint: L`\(\dfrac{d}{dx}[\ln u] = \dfrac{u'}{u}\)`,
      sol: [L`\(u = ${u}\), so \(u' = ${a}\).`, L`\(\dfrac{d}{dx}[\ln(${u})] = \dfrac{${a}}{${u}}\)`],
      chk: [dOK(x => Math.log(a * x + s * b), x => a / (a * x + s * b), [5, 6, 7.5])]
    };
  });

  G.lnQuad = () => {
    if (Math.random() < 0.6) {
      const a = R.int(2, 6), b = R.int(1, 9);
      const u = sp([[a, 2], [b, 0]]);
      return {
        stem: L`Differentiate \(y = \ln(${u})\).`,
        options: mc(m(L`\dfrac{${2 * a}x}{${u}}`), [m(L`\dfrac{${a}x}{${u}}`), m(L`${2 * a}x\ln(${u})`), m(L`\dfrac{1}{${u}}`), m(L`\dfrac{${2 * a}}{${u}}`)]),
        hint: L`\(\dfrac{d}{dx}[\ln u] = \dfrac{u'}{u}\)`,
        sol: [L`\(u = ${u}\), so \(u' = ${2 * a}x\).`, L`\(y' = \dfrac{u'}{u} = \dfrac{${2 * a}x}{${u}}\)`],
        chk: [dOK(x => Math.log(a * x * x + b), x => 2 * a * x / (a * x * x + b))]
      };
    }
    const b = R.int(2, 6), c = Math.floor(b * b / 4) + R.int(1, 3);
    const u = poly([1, b, c]);
    return {
      stem: L`Differentiate \(y = \ln(${u})\).`,
      options: mc(m(L`\dfrac{2x + ${b}}{${u}}`), [m(L`\dfrac{1}{${u}}`), m(L`\dfrac{2x}{${u}}`), m(L`(2x + ${b})\ln(${u})`), m(L`\dfrac{x + ${b}}{${u}}`)]),
      hint: L`\(\dfrac{d}{dx}[\ln u] = \dfrac{u'}{u}\)`,
      sol: [L`\(u = ${u}\), so \(u' = 2x + ${b}\).`, L`\(y' = \dfrac{u'}{u} = \dfrac{2x + ${b}}{${u}}\)`],
      chk: [dOK(x => Math.log(x * x + b * x + c), x => (2 * x + b) / (x * x + b * x + c))]
    };
  };
  add('explog_ln_quad', 'explog', 1, 'MCQ 48, Written 1(b), 6(b), 9(c)', G.lnQuad);

  G.expChain = () => {
    const a = R.int(1, 4), b = R.int(1, 7), s = R.pick([-1, -1, 1]);
    const u = sp([[a, 2], [s * b, 1]]), du = poly([2 * a, s * b]);
    return {
      stem: L`Differentiate \(y = e^{${u}}\).`,
      options: mc(m(L`(${du})\,e^{${u}}`), [m(L`e^{${u}}`), m(L`(${u})\,e^{${du}}`), m(L`e^{${du}}`), m(L`(${poly([a, s * b])})\,e^{${u}}`)]),
      hint: L`\(\dfrac{d}{dx}[e^{u}] = e^{u}\cdot u'\)`,
      sol: [L`\(u = ${u}\), so \(u' = ${du}\).`, L`\(y' = e^{u}\cdot u' = (${du})\,e^{${u}}\)`],
      chk: [dOK(x => Math.exp(a * x * x + s * b * x), x => (2 * a * x + s * b) * Math.exp(a * x * x + s * b * x), [0.2, 0.5, -0.3])]
    };
  };
  add('explog_exp_chain', 'explog', 2, 'Written 1(a)', G.expChain);

  add('explog_logbase', 'explog', 1, 'Challenge 2', () => {
    const a = R.pick([2, 3, 4, 5, 6, 7, 10]);
    return {
      stem: L`Differentiate \(y = \log_{${a}} x\).`,
      options: mc(m(L`\dfrac{1}{x\ln ${a}}`), [m(L`\dfrac{1}{x}`), m(L`\dfrac{\ln ${a}}{x}`), m(L`\dfrac{1}{${a}x}`), m(L`\dfrac{${a}}{x}`)]),
      hint: L`\(\dfrac{d}{dx}[\log_a x] = \dfrac{1}{x\ln a}\)`,
      sol: [L`Use \(\dfrac{d}{dx}[\log_a x] = \dfrac{1}{x\ln a}\) with \(a = ${a}\).`, L`\(y' = \dfrac{1}{x\ln ${a}}\)`],
      chk: [dOK(x => Math.log(x) / Math.log(a), x => 1 / (x * Math.log(a)), [0.5, 1.5, 3])]
    };
  });

  add('explog_written', 'explog', 3, 'Written 1 and 6', () => ({
    stem: 'Work each part out on paper first, then answer.',
    parts: [G.expChain(), G.lnQuad(), G.explog_ln_eval()],
    hint: L`\(\dfrac{d}{dx}[e^{u}] = e^{u}u'\) and \(\dfrac{d}{dx}[\ln u] = \dfrac{u'}{u}\)`
  }));

  /* ================= 3. Product and quotient rules ================= */

  add('pq_which', 'prodquot', 1, 'Formula sheet', () => {
    const a = R.int(2, 5), b = R.int(1, 6), c = R.int(1, 4), k = R.int(2, 4), n = R.int(2, 3);
    const V = R.pick([
      { y: L`(${sp([[a, 2], [b, 0]])})\,e^{x}`, key: 'prod', why: 'Two functions are multiplied, so start with the product rule line.' },
      { y: L`${sp([[a, n]])}\,e^{${k}x}`, key: 'prod', why: L`Two functions are multiplied, so start with the product rule line. The \(e^{${k}x}\) factor then needs the \(e^{g(x)}\) line.` },
      { y: L`\dfrac{${poly([a, -b])}}{${sp([[1, 2], [c, 0]])}}`, key: 'quot', why: 'One function is divided by another, so start with the quotient rule line.' },
      { y: L`\dfrac{e^{${k}x}}{${sp([[1, 2], [c, 0]])}}`, key: 'quot', why: L`One function is divided by another, so start with the quotient rule line. The top then needs the \(e^{g(x)}\) line.` }
    ]);
    const others = ['prod', 'quot', 'chain', 'gpow'].filter(x => x !== V.key);
    return {
      stem: L`Which line of the formula sheet do you start with to differentiate \(y = ${V.y}\)?`,
      options: mc(m(FS[V.key].tex), others.map(x => m(FS[x].tex))),
      hint: 'Look at the outermost structure: is it a product, a quotient, or one function inside another?',
      sol: [V.why], fs: [V.key]
    };
  });

  add('pq_basic', 'prodquot', 1, 'Written 6(a)', () => {
    const a = R.int(2, 5), n = R.int(1, 3);
    const u = sp([[a, n]]), du = sp([[a * n, n - 1]]);
    const ans = L`e^{x}(${sp([[a, n], [a * n, n - 1]])})`;
    return {
      stem: L`Differentiate \(y = ${u}\,e^{x}\).`,
      options: mc(m(ans), [m(L`${du}\,e^{x}`), m(L`${u}\,e^{x}`), m(L`e^{x}(${sp([[a, n], [-a * n, n - 1]])})`), m(L`${sp([[a * n, n]])}\,e^{x-1}`)]),
      hint: L`Product rule: \((uv)' = u'v + uv'\) with \(u = ${u}\) and \(v = e^{x}\).`,
      sol: [L`\(u = ${u},\ u' = ${du}\) and \(v = e^{x},\ v' = e^{x}\).`,
        L`\(y' = ${du}\,e^{x} + ${u}\,e^{x} = ${ans}\)`],
      chk: [dOK(x => a * x ** n * Math.exp(x), x => Math.exp(x) * (a * x ** n + a * n * x ** (n - 1)))]
    };
  });

  add('pq_prod1', 'prodquot', 2, 'Written 6(a)', () => {
    const a = R.int(2, 5), b = R.int(1, 6);
    const u = sp([[a, 2], [b, 0]]);
    const ans = L`e^{x}(${poly([a, 2 * a, b])})`;
    return {
      stem: L`Differentiate \(y = (${u})\,e^{x}\).`,
      options: mc(m(ans), [m(L`${2 * a}x\,e^{x}`), m(L`e^{x}(${u})`), m(L`e^{x}(${poly([a, -2 * a, b])})`), m(L`e^{x}(${poly([2 * a, b])})`)]),
      hint: L`Product rule: \((uv)' = u'v + uv'\).`,
      sol: [L`\(u = ${u},\ u' = ${2 * a}x\) and \(v = e^{x},\ v' = e^{x}\).`,
        L`\(y' = ${2 * a}x\,e^{x} + (${u})\,e^{x}\)`, L`\(y' = ${ans}\)`],
      chk: [dOK(x => (a * x * x + b) * Math.exp(x), x => Math.exp(x) * (a * x * x + 2 * a * x + b))]
    };
  });

  G.prod2 = () => {
    const k = R.int(2, 4);
    let a = 0, c = 0;
    if (Math.random() < 0.5) a = R.int(1, 5); else c = R.int(1, 5);
    const u = poly([1, a, c]), du = poly([2, a]), E = L`e^{${k}x}`;
    const ans = L`${E}(${poly([k, a * k + 2, a + k * c])})`;
    return {
      stem: L`Differentiate \(y = (${u})\,${E}\).`,
      options: mc(m(ans), [m(L`${E}(${poly([1, a + 2, a + c])})`), m(L`${k}(${du})\,${E}`), m(L`${k}(${u})\,${E}`), m(L`${E}(${poly([k, a * k - 2, k * c - a])})`)]),
      hint: L`Product rule, and remember \(\dfrac{d}{dx}[${E}] = ${k}${E}\).`,
      sol: [L`\(u = ${u},\ u' = ${du}\) and \(v = ${E},\ v' = ${k}${E}\).`,
        L`\(y' = (${du})\,${E} + ${k}(${u})\,${E}\)`, L`\(y' = ${ans}\)`],
      chk: [dOK(x => (x * x + a * x + c) * Math.exp(k * x), x => Math.exp(k * x) * (k * x * x + (a * k + 2) * x + a + k * c), [0.2, 0.5, -0.4])]
    };
  };
  add('pq_prod2', 'prodquot', 2, 'Written 9(a), Challenge 1', G.prod2);

  G.quot = () => {
    const a = R.int(2, 5), b = R.int(1, 5), c = R.int(1, 4);
    const top = poly([a, -b]), bot = sp([[1, 2], [c, 0]]);
    const num = poly([-a, 2 * b, a * c]);
    return {
      stem: L`Differentiate \(y = \dfrac{${top}}{${bot}}\).`,
      options: mc(m(L`\dfrac{${num}}{(${bot})^{2}}`), [m(L`\dfrac{${poly([a, -2 * b, -a * c])}}{(${bot})^{2}}`), m(L`\dfrac{${num}}{${bot}}`), m(L`\dfrac{${poly([3 * a, -2 * b, a * c])}}{(${bot})^{2}}`), m(L`\dfrac{${a}}{2x}`)]),
      hint: L`Quotient rule: \(\left(\dfrac{u}{v}\right)' = \dfrac{u'v - uv'}{v^{2}}\).`,
      sol: [L`\(u = ${top},\ u' = ${a}\) and \(v = ${bot},\ v' = 2x\).`,
        L`\(y' = \dfrac{${a}(${bot}) - 2x(${top})}{(${bot})^{2}}\)`,
        L`\(y' = \dfrac{${num}}{(${bot})^{2}}\)`],
      chk: [dOK(x => (a * x - b) / (x * x + c), x => (-a * x * x + 2 * b * x + a * c) / (x * x + c) ** 2)]
    };
  };
  add('pq_quot', 'prodquot', 2, 'Written 9(b)', G.quot);

  add('pq_quot_exp', 'prodquot', 3, 'Challenge 16', () => {
    const k = R.int(2, 4), c = R.int(1, 4);
    const E = L`e^{${k}x}`, bot = sp([[1, 2], [c, 0]]);
    const ans = L`\dfrac{${E}(${poly([k, -2, k * c])})}{(${bot})^{2}}`;
    return {
      stem: L`Differentiate \(y = \dfrac{${E}}{${bot}}\).`,
      options: mc(m(ans), [m(L`\dfrac{${E}(${poly([1, -2, c])})}{(${bot})^{2}}`), m(L`\dfrac{${E}(${poly([k, 2, k * c])})}{(${bot})^{2}}`), m(L`\dfrac{${k}${E}}{2x}`), m(L`\dfrac{${E}(${poly([k, -2, k * c])})}{${bot}}`)]),
      hint: L`Quotient rule with \(u = ${E}\), so \(u' = ${k}${E}\).`,
      sol: [L`\(u = ${E},\ u' = ${k}${E}\) and \(v = ${bot},\ v' = 2x\).`,
        L`\(y' = \dfrac{${k}${E}(${bot}) - 2x\,${E}}{(${bot})^{2}}\)`,
        L`Factor out \(${E}\): \(y' = ${ans}\)`],
      chk: [dOK(x => Math.exp(k * x) / (x * x + c), x => Math.exp(k * x) * (k * x * x - 2 * x + k * c) / (x * x + c) ** 2, [0.2, 0.5, -0.4])]
    };
  });

  add('pq_written', 'prodquot', 3, 'Written 9', () => ({
    stem: 'Work each part out on paper first, then answer.',
    parts: [G.prod2(), G.quot(), G.lnQuad()],
    hint: L`\((uv)' = u'v + uv'\) and \(\left(\dfrac{u}{v}\right)' = \dfrac{u'v - uv'}{v^{2}}\)`
  }));

  /* ================= 4. Tangent lines ================= */

  add('tan_slope', 'tangent', 1, 'MCQ 35', () => {
    const a = R.nz(-5, 6), c = R.pick([1, 2, 3, -1, -2]);
    const v = qv(2 * c + a);
    return {
      stem: L`The slope of the tangent to \(y = ${poly([1, a, 0])}\) at \(x = ${c}\) is:`,
      options: mcNum(v, [qv(c * c + a * c), qv(2 * c), qv(a), qv(c + a)]),
      numeric: v.v, numTex: v.tex,
      hint: L`The slope of the tangent at \(x = a\) is \(f'(a)\).`,
      sol: [L`\(y' = ${poly([2, a])}\)`, L`At \(x = ${c}\): \(y' = 2(${c}) ${a < 0 ? '-' : '+'} ${Math.abs(a)} = ${v.tex}\)`],
      chk: [dOK(x => x * x + a * x, x => 2 * x + a, [c])]
    };
  });

  function tanData() {
    for (;;) {
      let f, df, tex, dtex, c, src;
      if (Math.random() < 0.5) {
        const a = R.int(1, 6); c = R.pick([1, 2, -1, -2, 3]);
        f = x => x ** 3 - a * x; df = x => 3 * x * x - a; tex = sp([[1, 3], [-a, 1]]); dtex = sp([[3, 2], [-a, 0]]);
      } else {
        const a = R.int(1, 6), b = R.int(-3, 5); c = R.int(1, 4);
        f = x => x * x - a * x + b; df = x => 2 * x - a; tex = poly([1, -a, b]); dtex = poly([2, -a]);
      }
      const mm = df(c), y0 = f(c);
      if (mm === 0) continue;
      return { f, df, tex, dtex, c, mm, y0, b: y0 - mm * c };
    }
  }
  function tanSol(d) {
    return [L`\(y' = ${d.dtex}\)`,
      L`Point: \(y(${d.c}) = ${d.y0}\), so the point is \((${d.c},\ ${d.y0})\).`,
      L`Slope: \(y'(${d.c}) = ${d.mm}\).`,
      L`\(y - ${par(d.y0)} = ${d.mm}(x - ${par(d.c)})\), so \(${lt(d.mm, d.b)}\).`];
  }
  function tanOptions(d) {
    return mc(m(lt(d.mm, d.b)), [m(lt(d.mm, d.y0)), m(lt(d.mm, d.y0 + d.mm * d.c)), m(lt(d.mm, -d.b)), m(lt(d.y0, d.mm)), m(lt(d.mm, d.b + 1)), m(lt(d.mm + 1, d.b))]);
  }

  add('tan_line_poly', 'tangent', 2, 'Written 1(c), 10(a)', () => {
    const d = tanData();
    return {
      stem: L`Find the equation of the tangent line to \(y = ${d.tex}\) at \(x = ${d.c}\).`,
      options: tanOptions(d),
      hint: L`Find the point \((a, f(a))\) and the slope \(f'(a)\), then use \(y - f(a) = f'(a)(x - a)\).`,
      sol: tanSol(d),
      chk: [dOK(d.f, d.df), near(d.mm * d.c + d.b, d.y0)]
    };
  });

  add('tan_line_ln', 'tangent', 2, 'Written 6(c)', () => {
    const a = R.int(1, 5), b = R.pick([0, 0, 1, 2, 3, 4]);
    const tex = (a === 1 ? '' : a) + L`\ln x` + (b ? ` + ${b}` : '');
    return {
      stem: L`Find the equation of the tangent line to \(y = ${tex}\) at \(x = 1\).`,
      options: mc(m(lt(a, b - a)), [m(lt(a, b)), m(lt(a, a + b)), m(lt(1, b - 1)), m(lt(a, -a - b)), m(lt(a, b - a + 1)), m(lt(a + 1, b - a - 1))]),
      hint: L`\(\ln 1 = 0\) and \(\dfrac{d}{dx}[\ln x] = \dfrac{1}{x}\).`,
      sol: [L`\(y' = \dfrac{${a}}{x}\)`, L`Point: \(y(1) = ${a === 1 ? '' : a + L`\cdot`}\ln 1${b ? ` + ${b}` : ''} = ${b}\), so the point is \((1,\ ${b})\).`,
        L`Slope: \(y'(1) = ${a}\).`, L`\(y - ${b} = ${a}(x - 1)\), so \(${lt(a, b - a)}\).`],
      chk: [dOK(x => a * Math.log(x) + b, x => a / x, [1, 2]), near(a * 1 + (b - a), b)]
    };
  });

  add('tan_written', 'tangent', 3, 'Written 1(c), 10(a)', () => {
    const d = tanData();
    return {
      stem: L`Let \(y = ${d.tex}\). You are finding the tangent line at \(x = ${d.c}\).`,
      parts: [
        { stem: L`What is the \(y\)-coordinate of the point of tangency?`, numeric: d.y0, numTex: String(d.y0) },
        { stem: L`What is the slope of the tangent there?`, numeric: d.mm, numTex: String(d.mm) },
        { stem: 'Which is the equation of the tangent line?', options: tanOptions(d) }
      ],
      hint: L`Point \((a, f(a))\), slope \(f'(a)\), then \(y - f(a) = f'(a)(x - a)\).`,
      sol: tanSol(d),
      chk: [dOK(d.f, d.df), near(d.mm * d.c + d.b, d.y0)]
    };
  });

  /* ================= 5. Implicit differentiation ================= */

  add('imp_ellipse_expr', 'implicit', 1, 'MCQ 36', () => {
    const b = R.int(1, 5), c = R.pick([9, 16, 20, 25, 36, 40]);
    const B = b === 1 ? '' : b;
    return {
      stem: L`For \(x^{2} + ${B}y^{2} = ${c}\), \(\dfrac{dy}{dx}\) equals:`,
      options: mc(m(L`-\dfrac{x}{${B}y}`), [m(L`\dfrac{x}{${B}y}`), m(L`-\dfrac{${B}y}{x}`), m(L`2x + ${2 * b}y`), m(L`-\dfrac{x}{${2 * b}y}`)]),
      hint: L`Differentiate both sides with respect to \(x\). The derivative of \(y^{2}\) is \(2y\,\dfrac{dy}{dx}\).`,
      sol: [L`\(2x + ${2 * b}y\,\dfrac{dy}{dx} = 0\)`, L`\(\dfrac{dy}{dx} = -\dfrac{2x}{${2 * b}y} = -\dfrac{x}{${B}y}\)`]
    };
  });

  add('imp_ellipse_slope', 'implicit', 2, 'MCQ 7, Written 2(b)', () => {
    const b = R.int(2, 5), p = R.int(1, 4) * R.pick([1, 1, -1]), q = R.int(1, 3) * R.pick([1, 1, -1]);
    const c = p * p + b * q * q, v = qv(-p, b * q);
    return {
      stem: L`For \(x^{2} + ${b}y^{2} = ${c}\), find the slope of the tangent at \((${p},\ ${q})\).`,
      options: mcNum(v, [qv(p, b * q), qv(-b * q, p), qv(-p, q), qv(-p, 2 * b * q), qv(-2 * p, b * q)]),
      numeric: v.v, numTex: v.tex,
      hint: L`Differentiate implicitly, solve for \(\dfrac{dy}{dx}\), then substitute the point.`,
      sol: [L`\(2x + ${2 * b}y\,\dfrac{dy}{dx} = 0\)`, L`\(\dfrac{dy}{dx} = -\dfrac{x}{${b}y}\)`,
        L`At \((${p},\ ${q})\): \(\dfrac{dy}{dx} = -\dfrac{${par(p)}}{${b}${`(${q})`}} = ${v.tex}\)`],
      chk: [near(2 * p + 2 * b * q * v.v, 0)]
    };
  });

  const FORMS = [[1, 1, 1], [1, 1, 1], [2, 1, 1], [1, 1, 2], [1, 3, 1], [1, 1, 3], [3, 1, 1]];
  const xyTex = (A, B, C) => `${cf(A)}x^{2} + ${cf(B)}xy + ${cf(C)}y^{2}`;
  const lin2 = (a, b) => `${cf(a)}x + ${cf(b)}y`;
  function impData() {
    for (;;) {
      const [A, B, C] = R.pick(FORMS);
      const p = R.pick([1, 2, 3, -1, -2]), q = R.pick([1, 2, 3, -1, -2]);
      const num = 2 * A * p + B * q, den = B * p + 2 * C * q, k = A * p * p + B * p * q + C * q * q;
      if (den === 0 || num === 0 || k === 0) continue;
      return { A, B, C, p, q, num, den, k, lhs: xyTex(A, B, C), nt: lin2(2 * A, B), dt: lin2(B, 2 * C) };
    }
  }
  function impExprOptions(d) {
    return mc(m(L`-\dfrac{${d.nt}}{${d.dt}}`), [m(L`\dfrac{${d.nt}}{${d.dt}}`), m(L`-\dfrac{${d.dt}}{${d.nt}}`), m(d.nt), m(L`\dfrac{${d.dt}}{${d.nt}}`)]);
  }
  function impLine(d) { return L`${cf(2 * d.A)}x + ${cf(d.B)}y + ${cf(d.B)}x\,y' + ${cf(2 * d.C)}y\,y' = 0`; }
  function impSol(d, withPoint) {
    const s = [L`Differentiate each term. The middle term needs the product rule: \(\dfrac{d}{dx}[${cf(d.B)}xy] = ${cf(d.B)}y + ${cf(d.B)}x\,y'\).`,
      L`\(${impLine(d)}\)`, L`\((${d.dt})\,y' = -(${d.nt})\)`, L`\(\dfrac{dy}{dx} = -\dfrac{${d.nt}}{${d.dt}}\)`];
    if (withPoint) s.push(L`At \((${d.p},\ ${d.q})\): \(\dfrac{dy}{dx} = -\dfrac{${d.num}}{${d.den}}${frac(-d.num, d.den) !== L`-\dfrac{${d.num}}{${d.den}}` ? ' = ' + frac(-d.num, d.den) : ''}\)`);
    return s;
  }
  const impChk = d => [near(d.A * d.p * d.p + d.B * d.p * d.q + d.C * d.q * d.q, d.k), near(2 * d.A * d.p + d.B * d.q + (d.B * d.p + 2 * d.C * d.q) * (-d.num / d.den), 0)];

  add('imp_xy_expr', 'implicit', 2, 'MCQ 8, Written 2(a)', () => {
    const d = impData();
    return {
      stem: L`For the curve \(${d.lhs} = ${d.k}\), \(\dfrac{dy}{dx}\) equals:`,
      options: impExprOptions(d),
      hint: L`The \(xy\) term needs the product rule, and \(\dfrac{d}{dx}[y^{2}] = 2y\,y'\).`,
      sol: impSol(d, false), chk: impChk(d)
    };
  });

  add('imp_xy_slope', 'implicit', 2, 'Written 10(b), Challenge 3', () => {
    const d = impData(), v = qv(-d.num, d.den);
    return {
      stem: L`For \(${d.lhs} = ${d.k}\), find the slope of the tangent at \((${d.p},\ ${d.q})\).`,
      options: mcNum(v, [qv(d.num, d.den), qv(-d.den, d.num), qv(-d.A * d.p, d.C * d.q), qv(-d.p, d.q), qv(d.den, d.num)]),
      numeric: v.v, numTex: v.tex,
      hint: L`Find \(\dfrac{dy}{dx}\) in terms of \(x\) and \(y\) first, then substitute the point.`,
      sol: impSol(d, true), chk: impChk(d)
    };
  });

  add('imp_written', 'implicit', 3, 'Written 2, Challenge 3', () => {
    const d = impData(), v = qv(-d.num, d.den);
    const line = impLine(d);
    return {
      stem: L`Consider the curve \(${d.lhs} = ${d.k}\).`,
      parts: [
        {
          stem: L`Which line do you get after differentiating both sides with respect to \(x\)?`,
          options: mc(m(line), [m(L`${cf(2 * d.A)}x + ${cf(d.B)}x\,y' + ${cf(2 * d.C)}y\,y' = 0`), m(L`${cf(2 * d.A)}x + ${cf(d.B)}y + ${cf(2 * d.C)}y = 0`), m(L`${cf(2 * d.A)}x + ${cf(d.B)}y' + ${cf(2 * d.C)}y\,y' = 0`), m(L`${cf(2 * d.A)}x + ${cf(d.B)}y + ${cf(d.B)}x\,y' + ${cf(2 * d.C)}y\,y' = ${d.k}`)])
        },
        { stem: L`Solve for \(\dfrac{dy}{dx}\).`, options: impExprOptions(d) },
        { stem: L`Find the slope at \((${d.p},\ ${d.q})\).`, numeric: v.v, numTex: v.tex }
      ],
      hint: L`Product rule on the \(xy\) term, chain rule on \(y^{2}\).`,
      sol: impSol(d, true), chk: impChk(d)
    };
  });

  /* ================= 6. Critical numbers, increasing and decreasing ================= */

  add('id_concept', 'incdec', 1, 'MCQ 9, Key concepts 3 and 4', () => {
    const r = R.int(0, 2);
    if (r === 0 || r === 1) {
      const neg = r === 0;
      return {
        stem: L`If \(f'(x) ${neg ? '<' : '>'} 0\) on an interval, then on that interval \(f\) is:`,
        options: mc(neg ? 'Decreasing' : 'Increasing', [neg ? 'Increasing' : 'Decreasing', 'Concave up', 'Concave down']),
        hint: L`\(f'\) is the slope of the graph.`,
        sol: [neg ? 'A negative slope means the graph is going down, so the function is decreasing.' : 'A positive slope means the graph is going up, so the function is increasing.']
      };
    }
    return {
      stem: L`A number \(c\) in the domain of \(f\) is a critical number when:`,
      options: mc(L`\(f'(c) = 0\) or \(f'(c)\) does not exist`, [L`\(f(c) = 0\)`, L`\(f''(c) = 0\) only`, L`\(f'(c) > 0\)`]),
      hint: 'Critical numbers come from the first derivative.',
      sol: [L`A critical number is where \(f'(c) = 0\) or \(f'(c)\) is undefined, with \(c\) in the domain of \(f\).`]
    };
  });

  add('id_crit_quad', 'incdec', 1, 'MCQ 28', () => {
    const h = R.int(2, 7) * R.pick([1, 1, -1]), c = R.int(1, 9);
    const v = qv(h);
    return {
      stem: L`Which value is a critical number of \(f(x) = ${poly([1, -2 * h, c])}\)?`,
      options: mcNum(v, [qv(-h), qv(0), qv(2 * h), qv(c)]),
      numeric: v.v, numTex: v.tex,
      hint: L`Solve \(f'(x) = 0\).`,
      sol: [L`\(f'(x) = ${poly([2, -2 * h])}\)`, L`\(${poly([2, -2 * h])} = 0\) gives \(x = ${h}\).`],
      chk: [near(2 * h - 2 * h, 0)]
    };
  });

  add('id_crit_cubic', 'incdec', 1, 'MCQ 3', () => {
    const mm = R.int(1, 4), s = R.pick([1, 1, -1]);
    const r = 2 * s * mm;
    return {
      stem: L`For \(f(x) = ${sp([[1, 3], [-3 * s * mm, 2]])}\), the critical numbers are:`,
      options: mc(pair(0, r), [pair(0, 3 * s * mm), pair(0, -r), pair(s * mm, r), pair(0, 6 * s * mm)]),
      hint: L`Solve \(f'(x) = 0\) by factoring.`,
      sol: [L`\(f'(x) = ${sp([[3, 2], [-6 * s * mm, 1]])} = 3x${fac(r)}\)`, L`\(f'(x) = 0\) when \(x = 0\) or \(x = ${r}\).`],
      chk: [near(3 * r * r - 6 * s * mm * r, 0)]
    };
  });

  add('id_crit_fprime', 'incdec', 1, 'MCQ 37', () => {
    const a = R.int(2, 5), k = R.pick([2, 3, 3, 4]);
    return {
      stem: L`If \(f'(x) = ${sp([[k, 2], [-k * a * a, 0]])}\), the critical numbers are:`,
      options: mc(m(L`-${a},\ ${a}`), [m(L`0,\ ${a * a}`), m(L`-${a * a},\ ${a * a}`), m(L`-${a},\ 0,\ ${a}`)]),
      hint: L`Set \(f'(x) = 0\) and solve for \(x\).`,
      sol: [L`\(${k}x^{2} - ${k * a * a} = 0\)`, L`\(x^{2} = ${a * a}\), so \(x = \pm ${a}\).`],
      chk: [near(k * a * a - k * a * a, 0)]
    };
  });

  add('id_interval_fprime', 'incdec', 2, 'MCQ 23', () => {
    let r1 = R.int(-4, 4), r2 = R.int(-4, 6);
    while (r2 === r1) r2 = R.int(-4, 6);
    if (r1 > r2) [r1, r2] = [r2, r1];
    const dec = Math.random() < 0.6;
    const A = iv(-Infinity, r1), B = iv(r1, r2), C = iv(r2, Infinity), D = iv(-Infinity, r1) + ' and ' + iv(r2, Infinity);
    return {
      stem: L`If \(f'(x) = ${r2 === 0 ? fac(r2) + fac(r1) : fac(r1) + fac(r2)}\), the function \(f\) is ${dec ? 'decreasing' : 'increasing'} on:`,
      options: dec ? mc(B, [A, C, D]) : mc(D, [A, B, C]),
      hint: L`Find where \(f'\) is ${dec ? 'negative' : 'positive'}. Test a value in each interval.`,
      sol: [L`\(f'(x) = 0\) at \(x = ${r1}\) and \(x = ${r2}\).`,
        L`\(f'\) is a parabola opening upward, so it is negative between the roots and positive outside them.`,
        dec ? `Decreasing on ${B}.` : `Increasing on ${D}.`],
      chk: [((r1 + r2) / 2 - r1) * ((r1 + r2) / 2 - r2) < 0]
    };
  });

  add('id_interval_quad', 'incdec', 2, 'MCQ 1', () => {
    const a = R.int(1, 5), b = R.int(1, 5), v = (a - b) / 2, dec = Math.random() < 0.6;
    const A = iv(-Infinity, v), B = iv(-b, a), C = iv(v, Infinity), D = iv(-Infinity, v) + ' and ' + iv(a, Infinity);
    return {
      stem: L`For \(f(x) = (x - ${a})(x + ${b})\), on which interval is \(f\) ${dec ? 'decreasing' : 'increasing'}?`,
      options: dec ? mc(A, [B, C, D]) : mc(C, [A, B, D]),
      hint: L`Expand first, then find where \(f'(x)\) is ${dec ? 'negative' : 'positive'}.`,
      sol: [L`\(f(x) = ${poly([1, b - a, -a * b])}\)`, L`\(f'(x) = ${poly([2, b - a])}\), which is zero at \(x = ${half(v)}\).`,
        L`\(f'(x) < 0\) for \(x < ${half(v)}\) and \(f'(x) > 0\) for \(x > ${half(v)}\).`,
        dec ? `Decreasing on ${A}.` : `Increasing on ${C}.`],
      chk: [near(2 * v + b - a, 0)]
    };
  });

  add('id_cubic', 'incdec', 2, 'Challenge 11', () => {
    const a = R.int(1, 4), dec = Math.random() < 0.5;
    const In = iv(-a, a), Out = iv(-Infinity, -a) + ' and ' + iv(a, Infinity);
    return {
      stem: L`For \(f(x) = ${sp([[1, 3], [-3 * a * a, 1]])}\), the function is ${dec ? 'decreasing' : 'increasing'} on:`,
      options: dec ? mc(In, [Out, iv(-Infinity, 0), iv(0, Infinity)]) : mc(Out, [In, iv(-Infinity, 0), iv(0, Infinity)]),
      hint: L`Factor \(f'(x)\) and test the sign in each interval.`,
      sol: [L`\(f'(x) = 3x^{2} - ${3 * a * a} = 3${fac(a)}${fac(-a)}\)`,
        L`Critical numbers: \(x = -${a}\) and \(x = ${a}\).`,
        L`\(f' > 0\) on ${Out} and \(f' < 0\) on ${In}.`,
        dec ? `Decreasing on ${In}.` : `Increasing on ${Out}.`],
      chk: [dOK(x => x ** 3 - 3 * a * a * x, x => 3 * x * x - 3 * a * a)]
    };
  });

  function critOptions(c) {
    const cands = [[-c.q, -c.p], [c.p + 1, c.q + 1], [c.p - 1, c.q], [0, c.p + c.q], [c.p, c.q + 2], [c.p - 2, c.q]].filter(z => z[0] !== z[1]);
    return mc(pair(c.p, c.q), cands.map(z => pair(z[0], z[1])));
  }
  function decOptions(c) {
    return mc(iv(c.p, c.q), [iv(-Infinity, c.p), iv(c.q, Infinity), iv(-Infinity, c.p) + ' and ' + iv(c.q, Infinity)]);
  }

  add('id_written', 'incdec', 3, 'Written 3(a), 3(b)', () => {
    const c = randCubic();
    return {
      stem: L`Let \(f(x) = ${c.tex}\).`,
      parts: [
        {
          stem: L`Find \(f'(x)\).`,
          options: mc(m(c.d1), [m(poly([3, c.c2, c.c1])), m(poly([3, 2 * c.c2, c.c1, c.d])), m(poly([1, 2 * c.c2, c.c1])), m(poly([3, 2 * c.c2, -c.c1])), m(poly([3, 2 * c.c2, c.c1 + 1])), m(poly([3, 2 * c.c2 + 1, c.c1]))])
        },
        { stem: 'Find all critical numbers.', options: critOptions(c) },
        { stem: L`On which interval is \(f\) decreasing?`, options: decOptions(c) }
      ],
      hint: L`Factor \(f'(x)\), then test the sign of \(f'\) on each side of the critical numbers.`,
      sol: [L`\(f'(x) = ${c.d1} = ${c.d1fac}\)`, L`Critical numbers: \(x = ${c.p}\) and \(x = ${c.q}\).`,
        L`\(f' > 0\) on ${iv(-Infinity, c.p)} and ${iv(c.q, Infinity)}, so \(f\) is increasing there.`,
        L`\(f' < 0\) on ${iv(c.p, c.q)}, so \(f\) is decreasing there.`],
      chk: [dOK(c.f, c.df), near(c.df(c.p), 0), near(c.df(c.q), 0), c.df((c.p + c.q) / 2) < 0]
    };
  });

  /* ================= 7. Local maxima and minima ================= */

  add('ex_concept_two', 'extrema', 1, 'MCQ 2', () => {
    let p = R.int(-5, 2), q = p + R.int(2, 6);
    const maxFirst = Math.random() < 0.5;
    const A = L`Local minimum at \(${p}\); local maximum at \(${q}\)`, B = L`Local maximum at \(${p}\); local minimum at \(${q}\)`;
    return {
      stem: L`A function has critical numbers \(x = ${p}\) and \(x = ${q}\). Its derivative changes from ${maxFirst ? 'positive to negative' : 'negative to positive'} at \(${p}\) and from ${maxFirst ? 'negative to positive' : 'positive to negative'} at \(${q}\). Which is correct?`,
      options: mc(maxFirst ? B : A, [maxFirst ? A : B, 'Local maxima at both', 'Neither is an extremum']),
      hint: 'Going up then down makes a peak. Going down then up makes a valley.',
      sol: [L`\(f'\) changing from positive to negative means \(f\) rises then falls: a local maximum.`,
        L`\(f'\) changing from negative to positive means \(f\) falls then rises: a local minimum.`,
        maxFirst ? L`So there is a local maximum at \(${p}\) and a local minimum at \(${q}\).` : L`So there is a local minimum at \(${p}\) and a local maximum at \(${q}\).`]
    };
  });

  add('ex_concept_one', 'extrema', 1, 'MCQ 19, 38', () => {
    const r = R.int(0, 2);
    const MAX = L`A local maximum at \(c\)`, MIN = L`A local minimum at \(c\)`, INF = L`An inflection point at \(c\)`, NONE = L`No local extremum at \(c\)`;
    if (r === 0) return {
      stem: L`If \(f'\) is negative to the left of a critical number \(c\) and positive to the right of \(c\), then \(f\) has:`,
      options: mc(MIN, [MAX, INF, NONE]), hint: 'Falling then rising.',
      sol: [L`\(f\) decreases before \(c\) and increases after it, so \(f\) has a local minimum at \(c\).`]
    };
    if (r === 1) return {
      stem: L`If \(f'\) changes from positive to negative at a critical number \(x = c\), then \(f\) has:`,
      options: mc(MAX, [MIN, INF, NONE]), hint: 'Rising then falling.',
      sol: [L`\(f\) increases before \(c\) and decreases after it, so \(f\) has a local maximum at \(c\).`]
    };
    return {
      stem: L`If \(f'\) does not change sign at a critical number \(x = c\), then \(f\) has:`,
      options: mc(NONE, [MAX, MIN, L`Both a local maximum and a local minimum at \(c\)`]), hint: L`An extremum needs \(f'\) to change sign.`,
      sol: [L`With no sign change in \(f'\), the function keeps rising (or keeps falling) through \(c\), so there is no local extremum.`]
    };
  });

  add('ex_second_test', 'extrema', 1, 'MCQ 30', () => {
    const c = R.int(-4, 6), r = R.int(0, 2), val = R.int(2, 9);
    const MAX = 'Local maximum', MIN = 'Local minimum', INF = 'Point of inflection', NO = 'No conclusion';
    const second = r === 0 ? `-${val}` : r === 1 ? `${val}` : '0';
    return {
      stem: L`A function has \(f'(${c}) = 0\) and \(f''(${c}) = ${second}\). The second derivative test indicates:`,
      options: r === 0 ? mc(MAX, [MIN, INF, NO]) : r === 1 ? mc(MIN, [MAX, INF, NO]) : mc(NO, [MAX, MIN, INF]),
      hint: L`Concave down at a flat point is a peak. Concave up at a flat point is a valley.`,
      sol: [r === 0 ? L`\(f'' < 0\) means concave down, so the flat point is a local maximum.` :
        r === 1 ? L`\(f'' > 0\) means concave up, so the flat point is a local minimum.` :
          L`When \(f''(c) = 0\) the second derivative test fails. Use the first derivative test instead.`]
    };
  });

  add('ex_cubic_where', 'extrema', 2, 'Challenge 4', () => {
    const c = randCubic(), isMax = Math.random() < 0.5;
    const v = qv(isMax ? c.p : c.q), other = isMax ? c.q : c.p;
    return {
      stem: L`For \(f(x) = ${c.tex}\), at what value of \(x\) does \(f\) have a local ${isMax ? 'maximum' : 'minimum'}?`,
      options: mcNum(v, [qv(other), qv(c.infl), qv(-v.v), qv(0)]),
      numeric: v.v, numTex: v.tex,
      hint: L`Find the critical numbers, then check how the sign of \(f'\) changes at each.`,
      sol: [L`\(f'(x) = ${c.d1} = ${c.d1fac}\), so the critical numbers are \(${c.p}\) and \(${c.q}\).`,
        L`\(f'\) changes from \(+\) to \(-\) at \(x = ${c.p}\): local maximum.`,
        L`\(f'\) changes from \(-\) to \(+\) at \(x = ${c.q}\): local minimum.`],
      chk: [dOK(c.f, c.df), near(c.df(c.p), 0), near(c.df(c.q), 0), c.f(c.p) > c.f(c.q)]
    };
  });

  add('ex_cubic_value', 'extrema', 2, 'Written 3(c), 11(a)', () => {
    const c = randCubic(), isMax = Math.random() < 0.5;
    const at = isMax ? c.p : c.q, other = isMax ? c.q : c.p, v = qv(c.f(at));
    return {
      stem: L`For \(f(x) = ${c.tex}\), find the local ${isMax ? 'maximum' : 'minimum'} value of \(f\).`,
      options: mcNum(v, [qv(c.f(other)), qv(at), qv(c.f(c.infl)), qv(c.d)]),
      numeric: v.v, numTex: v.tex,
      hint: L`Find where the local ${isMax ? 'maximum' : 'minimum'} is, then substitute that \(x\) into \(f\), not \(f'\).`,
      sol: [L`\(f'(x) = ${c.d1} = ${c.d1fac}\), so the critical numbers are \(${c.p}\) and \(${c.q}\).`,
        L`\(f'\) goes \(+\) to \(-\) at \(${c.p}\) (local maximum) and \(-\) to \(+\) at \(${c.q}\) (local minimum).`,
        L`\(f(${at}) = ${v.tex}\)`],
      chk: [near(c.df(at), 0), isMax ? c.f(at) > c.f(other) : c.f(at) < c.f(other)]
    };
  });

  add('ex_quartic', 'extrema', 2, 'Challenge 12', () => {
    const a = R.int(1, 3), f = x => x ** 4 - 2 * a * a * x * x;
    const tex = sp([[1, 4], [-2 * a * a, 2]]);
    const sol = [L`\(f'(x) = 4x^{3} - ${4 * a * a}x = 4x${fac(a)}${fac(-a)}\)`,
    L`Critical numbers: \(x = -${a},\ 0,\ ${a}\).`,
    L`Sign of \(f'\): \(-\) before \(-${a}\), \(+\) between \(-${a}\) and \(0\), \(-\) between \(0\) and \(${a}\), \(+\) after \(${a}\).`,
    L`Local minima at \(x = \pm ${a}\) with \(f(\pm ${a}) = ${f(a)}\), and a local maximum at \(x = 0\) with \(f(0) = 0\).`];
    const chk = [dOK(f, x => 4 * x ** 3 - 4 * a * a * x), f(a) < f(0)];
    if (Math.random() < 0.5) {
      return {
        stem: L`Classify the critical numbers of \(f(x) = ${tex}\).`,
        options: mc(L`Local maximum at \(x = 0\); local minima at \(x = \pm ${a}\)`, [L`Local minimum at \(x = 0\); local maxima at \(x = \pm ${a}\)`, L`Local minima at \(x = 0\) and \(x = \pm ${a}\)`, L`Local maximum at \(x = 0\) only; \(x = \pm ${a}\) are not extrema`]),
        hint: L`Factor \(f'(x) = 4x^{3} - ${4 * a * a}x\) completely. There are three critical numbers.`,
        sol, chk
      };
    }
    const v = qv(f(a));
    return {
      stem: L`Find the local minimum value of \(f(x) = ${tex}\).`,
      options: mcNum(v, [qv(0), qv(-f(a)), qv(a), qv(-2 * a * a)]),
      numeric: v.v, numTex: v.tex,
      hint: L`Factor \(f'(x) = 4x^{3} - ${4 * a * a}x\) completely, classify, then substitute into \(f\).`,
      sol, chk
    };
  });

  add('ex_written', 'extrema', 3, 'Written 3 and 11', () => {
    const c = randCubic();
    return {
      stem: L`Let \(f(x) = ${c.tex}\). This is the full curve analysis question.`,
      parts: [
        { stem: 'Find all critical numbers.', options: critOptions(c) },
        { stem: L`On which interval is \(f\) decreasing?`, options: decOptions(c) },
        { stem: 'What is the local maximum value?', numeric: c.f(c.p), numTex: String(c.f(c.p)) },
        { stem: 'What is the local minimum value?', numeric: c.f(c.q), numTex: String(c.f(c.q)) },
        { stem: L`What is the \(x\)-coordinate of the point of inflection?`, numeric: c.infl, numTex: String(c.infl) },
        { stem: 'On which interval is the graph concave down?', options: mc(iv(-Infinity, c.infl), [iv(c.infl, Infinity), iv(c.p, c.q), iv(-Infinity, c.p)]) }
      ],
      hint: L`Use \(f'\) for critical numbers and increasing/decreasing. Use \(f''\) for concavity and inflection.`,
      sol: [L`\(f'(x) = ${c.d1} = ${c.d1fac}\). Critical numbers: \(x = ${c.p}\) and \(x = ${c.q}\).`,
        L`Increasing on ${iv(-Infinity, c.p)} and ${iv(c.q, Infinity)}; decreasing on ${iv(c.p, c.q)}.`,
        L`\(f'\) goes \(+\) to \(-\) at \(${c.p}\): local maximum \(f(${c.p}) = ${c.f(c.p)}\).`,
        L`\(f'\) goes \(-\) to \(+\) at \(${c.q}\): local minimum \(f(${c.q}) = ${c.f(c.q)}\).`,
        L`\(f''(x) = ${c.d2}\), which is zero at \(x = ${c.infl}\). Concave down for \(x < ${c.infl}\), concave up for \(x > ${c.infl}\).`,
        L`Point of inflection: \((${c.infl},\ ${c.f(c.infl)})\).`],
      chk: [dOK(c.f, c.df), dOK(c.df, x => 6 * x + 2 * c.c2), near(6 * c.infl + 2 * c.c2, 0), c.f(c.p) > c.f(c.q)]
    };
  });

  /* ================= 8. Absolute extrema ================= */

  add('ab_concept', 'absolute', 1, 'MCQ 4, 47', () => ({
    stem: R.pick([L`To find the absolute extrema of a continuous function on \([a, b]\), compare the function values at:`,
      'A closed interval absolute-extrema test requires checking:']),
    options: mc(L`The endpoints and every critical number in \((a, b)\)`, ['The endpoints only', 'The critical numbers only', L`Points where \(f''(x) = 0\) only`]),
    hint: 'The biggest or smallest value can sit at an edge of the interval or at a turning point inside it.',
    sol: [L`Evaluate \(f\) at every critical number inside \((a, b)\) and at both endpoints, then compare all the values.`]
  }));

  add('ab_vertex', 'absolute', 1, 'MCQ 46', () => {
    const a = R.int(1, 3), h = R.int(1, 5) * R.pick([1, 1, -1]), c = R.int(1, 9), v = qv(h);
    return {
      stem: L`For \(f(x) = ${poly([-a, 2 * a * h, c])}\), the maximum occurs at:`,
      options: mc({ h: m(`x = ${h}`), k: v.k, v: h }, [-h, 0, 2 * h, 2 * a * h, h + 1, h - 1].map(z => ({ h: m(`x = ${z}`), k: '#' + z.toFixed(6), v: z }))),
      numeric: h, numTex: String(h),
      hint: L`Solve \(f'(x) = 0\). The parabola opens downward, so that point is the maximum.`,
      sol: [L`\(f'(x) = ${poly([-2 * a, 2 * a * h])}\)`, L`\(f'(x) = 0\) gives \(x = ${h}\).`, L`\(f''(x) = ${-2 * a} < 0\), so this is a maximum.`],
      chk: [near(-2 * a * h + 2 * a * h, 0)]
    };
  });

  add('ab_closed_where', 'absolute', 2, 'MCQ 18', () => {
    const inside = Math.random() < 0.75;
    const h = inside ? R.int(1, 4) : R.int(3, 6);
    const e = inside ? h + R.int(1, 3) : h - R.int(1, 2);
    const f = x => -x * x + 2 * h * x;
    const O = z => m(`x = ${z}`), both = L`Both \(x = 0\) and \(x = ${e}\)`;
    const sol = [L`\(f'(x) = ${poly([-2, 2 * h])}\), so the only critical number is \(x = ${h}\).`];
    if (inside) sol.push(L`\(x = ${h}\) is inside \([0, ${e}]\). Compare: \(f(0) = 0\), \(f(${h}) = ${f(h)}\), \(f(${e}) = ${f(e)}\).`, L`The largest value is at \(x = ${h}\).`);
    else sol.push(L`\(x = ${h}\) is outside \([0, ${e}]\), so only the endpoints matter: \(f(0) = 0\) and \(f(${e}) = ${f(e)}\).`, L`The largest value is at \(x = ${e}\).`);
    return {
      stem: L`For \(f(x) = ${poly([-1, 2 * h, 0])}\) on \([0, ${e}]\), the absolute maximum occurs at:`,
      options: mc(O(inside ? h : e), [O(0), O(inside ? e : h), both]),
      hint: 'Check that the critical number is inside the interval, then compare it with both endpoints.',
      sol, chk: [inside ? (f(h) > f(0) && f(h) > f(e)) : (f(e) > f(0))]
    };
  });

  add('ab_closed_quad', 'absolute', 2, 'Challenge 5', () => {
    const h = R.int(1, 4), e = h + R.int(1, 4), c = R.int(-3, 6), isMin = Math.random() < 0.5;
    const f = x => x * x - 2 * h * x + c;
    const mx = Math.max(f(0), f(e)), v = qv(isMin ? f(h) : mx);
    return {
      stem: L`Find the absolute ${isMin ? 'minimum' : 'maximum'} value of \(f(x) = ${poly([1, -2 * h, c])}\) on \([0, ${e}]\).`,
      options: mcNum(v, [qv(isMin ? mx : f(h)), qv(Math.min(f(0), f(e))), qv(h), qv(e)]),
      numeric: v.v, numTex: v.tex,
      hint: 'Evaluate the function at the critical number and at both endpoints.',
      sol: [L`\(f'(x) = ${poly([2, -2 * h])} = 0\) gives \(x = ${h}\), which is inside the interval.`,
        L`\(f(0) = ${f(0)}\), \(f(${h}) = ${f(h)}\), \(f(${e}) = ${f(e)}\).`,
        L`Absolute minimum: \(${f(h)}\) at \(x = ${h}\). Absolute maximum: \(${mx}\) at \(x = ${f(0) === f(e) ? `0 \\text{ and } ${e}` : (f(0) > f(e) ? 0 : e)}\).`],
      chk: [f(h) <= f(0) && f(h) <= f(e), near(2 * h - 2 * h, 0)]
    };
  });

  add('ab_written', 'absolute', 3, 'Written 7', () => {
    const c = randCubic();
    const lo = c.p - R.int(1, 3), hi = c.q + R.int(1, 3);
    const vals = [lo, c.p, c.q, hi].map(x => c.f(x));
    const mx = Math.max(...vals), mn = Math.min(...vals);
    const at = (target) => [lo, c.p, c.q, hi].filter(x => c.f(x) === target).map(x => `x = ${x}`).join(L`\text{ and }`);
    return {
      stem: L`Let \(g(x) = ${c.tex}\) on the closed interval \([${lo},\ ${hi}]\).`,
      parts: [
        { stem: 'Find the critical numbers in the interval.', options: critOptions(c) },
        { stem: 'What is the absolute maximum value on the interval?', numeric: mx, numTex: String(mx) },
        { stem: 'What is the absolute minimum value on the interval?', numeric: mn, numTex: String(mn) }
      ],
      hint: 'Evaluate g at both critical numbers and at both endpoints. Four values to compare.',
      sol: [L`\(g'(x) = ${c.d1} = ${c.d1fac}\), so the critical numbers are \(x = ${c.p}\) and \(x = ${c.q}\). Both are in the interval.`,
        L`\(g(${lo}) = ${c.f(lo)}\), \(g(${c.p}) = ${c.f(c.p)}\), \(g(${c.q}) = ${c.f(c.q)}\), \(g(${hi}) = ${c.f(hi)}\).`,
        L`Absolute maximum: \(${mx}\) at \(${at(mx)}\).`, L`Absolute minimum: \(${mn}\) at \(${at(mn)}\).`],
      chk: [dOK(c.f, c.df), [0, 0.25, 0.5, 0.75, 1].every(t => { const y = c.f(lo + t * (hi - lo)); return y <= mx + 1e-9 && y >= mn - 1e-9; })]
    };
  });

  /* ================= 9. Concavity and inflection ================= */

  add('cc_concept', 'concavity', 1, 'MCQ 10, 12, 25', () => {
    const r = R.int(0, 3);
    if (r === 0) {
      const up = Math.random() < 0.5;
      return {
        stem: L`If \(f''(x) ${up ? '>' : '<'} 0\) on an interval, the graph is:`,
        options: mc(up ? 'Concave up' : 'Concave down', [up ? 'Concave down' : 'Concave up', 'Increasing', 'Decreasing']),
        hint: L`\(f''\) controls the bend of the graph, not whether it rises or falls.`,
        sol: [up ? L`\(f'' > 0\) means the slope is increasing, so the graph bends upward: concave up.` : L`\(f'' < 0\) means the slope is decreasing, so the graph bends downward: concave down.`]
      };
    }
    if (r === 1) return {
      stem: 'A point of inflection occurs when:',
      options: mc('Concavity changes', [L`\(f'(x) = 0\) only`, L`\(f''(x) = 0\) only`, L`\(f\) changes from increasing to decreasing`]),
      hint: L`\(f''(x) = 0\) only gives candidates.`,
      sol: [L`A point of inflection is where concavity changes. Solving \(f''(x) = 0\) gives candidates, and you still have to check that \(f''\) changes sign.`]
    };
    if (r === 2) {
      const inc = Math.random() < 0.5, up = Math.random() < 0.5;
      const name = (i, u) => `${i ? 'Increasing' : 'Decreasing'} and concave ${u ? 'up' : 'down'}`;
      return {
        stem: L`If \(f'(x) ${inc ? '>' : '<'} 0\) and \(f''(x) ${up ? '>' : '<'} 0\) on an interval, \(f\) is:`,
        options: mc(name(inc, up), [name(!inc, up), name(inc, !up), name(!inc, !up)]),
        hint: L`\(f'\) tells you increasing or decreasing. \(f''\) tells you concave up or down.`,
        sol: [L`\(f' ${inc ? '>' : '<'} 0\): ${inc ? 'increasing' : 'decreasing'}. \(f'' ${up ? '>' : '<'} 0\): concave ${up ? 'up' : 'down'}.`]
      };
    }
    return {
      stem: L`Suppose \(f''(c) = 0\). Is \(x = c\) always a point of inflection?`,
      options: mc(L`No, only if \(f''\) changes sign at \(c\)`, ['Yes, always', L`Yes, as long as \(f'(c) = 0\) too`, L`No, only if \(f'\) changes sign at \(c\)`]),
      hint: L`Think about \(f(x) = x^{4}\) at \(x = 0\).`,
      sol: [L`\(f''(c) = 0\) only makes \(c\) a candidate. It is a point of inflection only when the sign of \(f''\) changes there.`]
    };
  });

  add('cc_f2_cubic', 'concavity', 1, 'MCQ 24, 39', () => {
    const a = R.pick([0, 0, R.nz(-4, 4)]), b = R.nz(-9, 9);
    return {
      stem: L`For \(f(x) = ${poly([1, a, b, 0])}\), the second derivative \(f''(x)\) is:`,
      options: mc(m(poly([6, 2 * a])), [m(poly([3, 2 * a, b])), m(poly([6, 2 * a + b])), m(sp([[3, 2]])), m(poly([6, a])), m(poly([6, b])), m(poly([3, 2 * a]))]),
      hint: 'Differentiate twice.',
      sol: [L`\(f'(x) = ${poly([3, 2 * a, b])}\)`, L`\(f''(x) = ${poly([6, 2 * a])}\)`],
      chk: [dOK(x => 3 * x * x + 2 * a * x + b, x => 6 * x + 2 * a)]
    };
  });

  add('cc_f2_quartic', 'concavity', 1, 'MCQ 11', () => {
    const a = R.int(2, 9);
    return {
      stem: L`For \(f(x) = ${sp([[1, 4], [-a, 2]])}\), \(f''(x)\) is:`,
      options: mc(m(sp([[12, 2], [-2 * a, 0]])), [m(sp([[4, 3], [-2 * a, 1]])), m(sp([[12, 2], [-a, 0]])), m(sp([[4, 2], [-2 * a, 0]]))]),
      hint: 'Differentiate twice.',
      sol: [L`\(f'(x) = ${sp([[4, 3], [-2 * a, 1]])}\)`, L`\(f''(x) = ${sp([[12, 2], [-2 * a, 0]])}\)`],
      chk: [dOK(x => 4 * x ** 3 - 2 * a * x, x => 12 * x * x - 2 * a)]
    };
  });

  add('cc_from_f2', 'concavity', 1, 'MCQ 45', () => {
    const a = R.pick([2, 3, 4, 6]), k = R.nz(-4, 5), v = qv(k);
    const O = z => ({ h: m(`x = ${z}`), k: '#' + z.toFixed(6), v: z });
    return {
      stem: L`If \(f''(x) = ${poly([a, -a * k])}\), the graph changes concavity at:`,
      options: mc(O(k), [O(0), O(a), O(a * k), O(-k), O(k + 1), O(k - 1)]),
      numeric: k, numTex: String(k),
      hint: L`Solve \(f''(x) = 0\) and check that the sign changes there.`,
      sol: [L`\(${poly([a, -a * k])} = 0\) gives \(x = ${k}\).`, L`\(f''\) is negative for \(x < ${k}\) and positive for \(x > ${k}\), so concavity changes at \(x = ${k}\).`],
      chk: [near(a * k - a * k, 0)]
    };
  });

  add('cc_inflect_cubic', 'concavity', 2, 'MCQ 29', () => {
    const mm = R.nz(-4, 5), c = R.int(0, 9), v = qv(mm);
    const O = z => ({ h: m(`x = ${z}`), k: '#' + z.toFixed(6), v: z });
    return {
      stem: L`The point of inflection of \(f(x) = ${poly([1, -3 * mm, 0, c])}\) occurs at:`,
      options: mc(O(mm), [O(0), O(2 * mm), O(3 * mm), O(-mm), O(6 * mm)]),
      numeric: mm, numTex: String(mm),
      hint: L`Solve \(f''(x) = 0\).`,
      sol: [L`\(f'(x) = ${poly([3, -6 * mm, 0])}\)`, L`\(f''(x) = ${poly([6, -6 * mm])}\), which is zero at \(x = ${mm}\).`,
        L`\(f''\) changes sign there, so the point of inflection is at \(x = ${mm}\).`],
      chk: [dOK(x => 3 * x * x - 6 * mm * x, x => 6 * x - 6 * mm), near(6 * mm - 6 * mm, 0)]
    };
  });

  add('cc_power', 'concavity', 2, 'MCQ 40', () => {
    const c = R.int(1, 9), a = R.int(2, 5);
    const V = R.pick([
      { t: 'x^{4}', a: 0, why: L`\(f''(x) = 12x^{2}\), which is never negative.` },
      { t: `x^{4} + ${c}`, a: 0, why: L`\(f''(x) = 12x^{2}\), which is never negative.` },
      { t: `${a}x^{2}`, a: 0, why: L`\(f''(x) = ${2 * a} > 0\) for every \(x\).` },
      { t: '-x^{4}', a: 3, why: L`\(f''(x) = -12x^{2}\), which is never positive.` },
      { t: `-${a}x^{2}`, a: 3, why: L`\(f''(x) = -${2 * a} < 0\) for every \(x\).` },
      { t: 'x^{3}', a: 2, why: L`\(f''(x) = 6x\), which is positive only when \(x > 0\).` },
      { t: `x^{3} + ${c}`, a: 2, why: L`\(f''(x) = 6x\), which is positive only when \(x > 0\).` },
      { t: '-x^{3}', a: 1, why: L`\(f''(x) = -6x\), which is positive only when \(x < 0\).` }
    ]);
    const opts = [L`All real \(x\)`, L`\(x < 0\) only`, L`\(x > 0\) only`, L`No real \(x\)`];
    return {
      stem: L`The graph of \(f(x) = ${V.t}\) is concave up for:`,
      options: mc(opts[V.a], opts.filter((o, i) => i !== V.a)),
      hint: L`Find \(f''(x)\) and decide where it is positive.`,
      sol: [V.why, 'The graph is concave up exactly where ' + m("f''(x) > 0") + '.']
    };
  });

  add('cc_quartic', 'concavity', 2, 'MCQ 20', () => {
    const a = R.pick([2, 3, 4, 6, 8, 10, 12, 24]), r = sqrtFrac(a, 6);
    const f2 = x => 12 * x * x - 2 * a;
    return {
      stem: L`For \(f(x) = ${sp([[1, 4], [-a, 2]])}\), the graph is:`,
      options: mc(L`Concave down for \(|x| < ${r}\), concave up for \(|x| > ${r}\)`, [L`Concave up for \(|x| < ${r}\), concave down for \(|x| > ${r}\)`, 'Concave up everywhere', 'Concave down everywhere']),
      hint: L`Solve \(f''(x) = 0\), then test the sign of \(f''\) at \(x = 0\).`,
      sol: [L`\(f''(x) = ${sp([[12, 2], [-2 * a, 0]])}\)`, L`\(f''(x) = 0\) when \(x^{2} = ${frac(a, 6)}\), so \(x = \pm ${r}\).`,
        L`\(f''(0) = -${2 * a} < 0\), so the graph is concave down between \(\pm ${r}\) and concave up outside.`],
      chk: [near(f2(Math.sqrt(a / 6)), 0), f2(0) < 0, dOK(x => 4 * x ** 3 - 2 * a * x, f2)]
    };
  });

  add('cc_written_cubic', 'concavity', 3, 'Written 3(d), Challenge 13', () => {
    const mm = R.nz(-3, 3), b = R.nz(-9, 6);
    const f = x => x ** 3 + 3 * mm * x * x + b * x, xi = -mm, yi = f(xi);
    return {
      stem: L`Let \(f(x) = ${poly([1, 3 * mm, b, 0])}\).`,
      parts: [
        { stem: L`Find \(f''(x)\).`, options: mc(m(poly([6, 6 * mm])), [m(poly([3, 6 * mm, b])), m(poly([6, 3 * mm])), m(poly([6, 6 * mm + b])), m(poly([3, 6 * mm])), m(poly([6, 6 * mm + 1]))]) },
        { stem: L`What is the \(x\)-coordinate of the point of inflection?`, numeric: xi, numTex: String(xi) },
        { stem: L`What is the \(y\)-coordinate of the point of inflection?`, numeric: yi, numTex: String(yi) },
        { stem: 'On which interval is the graph concave down?', options: mc(iv(-Infinity, xi), [iv(xi, Infinity), iv(-Infinity, 0), iv(0, Infinity), iv(-Infinity, -xi), iv(xi - 1, xi + 1)]) }
      ],
      hint: L`Concavity comes from the sign of \(f''\). Substitute the \(x\)-value into \(f\) for the \(y\)-coordinate.`,
      sol: [L`\(f'(x) = ${poly([3, 6 * mm, b])}\) and \(f''(x) = ${poly([6, 6 * mm])}\).`, L`\(f''(x) = 0\) gives \(x = ${xi}\).`,
        L`\(f'' < 0\) for \(x < ${xi}\) (concave down) and \(f'' > 0\) for \(x > ${xi}\) (concave up).`,
        L`\(f(${xi}) = ${yi}\), so the point of inflection is \((${xi},\ ${yi})\).`],
      chk: [dOK(f, x => 3 * x * x + 6 * mm * x + b), dOK(x => 3 * x * x + 6 * mm * x + b, x => 6 * x + 6 * mm), near(6 * xi + 6 * mm, 0)]
    };
  });

  add('cc_written_quartic', 'concavity', 3, 'Challenge 6', () => {
    const k = R.int(1, 3), c = R.pick([0, 0, R.int(1, 9)]);
    const f = x => x ** 4 - 6 * k * k * x * x + c, yi = f(k);
    const f2t = sp([[12, 2], [-12 * k * k, 0]]);
    return {
      stem: L`Let \(f(x) = ${sp([[1, 4], [-6 * k * k, 2], [c, 0]])}\).`,
      parts: [
        { stem: L`Find \(f''(x)\).`, options: mc(m(f2t), [m(sp([[4, 3], [-12 * k * k, 1]])), m(sp([[12, 2], [-6 * k * k, 0]])), m(sp([[4, 2], [-12 * k * k, 0]])), m(sp([[12, 2], [-12 * k * k, 1]]))]) },
        { stem: L`\(f''(x) = 0\) at \(x = \pm a\). What is \(a\)?`, numeric: k, numTex: String(k) },
        { stem: 'On which interval is the graph concave down?', options: mc(iv(-k, k), [iv(-Infinity, -k) + ' and ' + iv(k, Infinity), iv(0, Infinity), iv(-Infinity, 0)]) },
        { stem: L`Both points of inflection have the same \(y\)-coordinate. What is it?`, numeric: yi, numTex: String(yi) }
      ],
      hint: L`Solve \(f''(x) = 0\), test the sign of \(f''\) at \(x = 0\), then substitute into \(f\).`,
      sol: [L`\(f'(x) = ${sp([[4, 3], [-12 * k * k, 1]])}\) and \(f''(x) = ${f2t} = 12${fac(k)}${fac(-k)}\).`,
        L`\(f''(x) = 0\) at \(x = \pm ${k}\).`,
        L`Concave up on ${iv(-Infinity, -k)} and ${iv(k, Infinity)}; concave down on ${iv(-k, k)}.`,
        L`\(f(\pm ${k}) = ${yi}\), so the points of inflection are \((-${k},\ ${yi})\) and \((${k},\ ${yi})\).`],
      chk: [dOK(f, x => 4 * x ** 3 - 12 * k * k * x), dOK(x => 4 * x ** 3 - 12 * k * k * x, x => 12 * x * x - 12 * k * k), near(12 * k * k - 12 * k * k, 0)]
    };
  });

  /* ================= 10. Limits and L'Hopital ================= */
  const LH = L`\overset{\text{L'H}}{=}`;

  add('lim_factor', 'limits', 1, 'MCQ 13, 42', () => {
    const a = R.int(2, 9) * R.pick([1, 1, 1, -1]), v = qv(2 * a);
    return {
      stem: L`Evaluate \(\displaystyle\lim_{x\to ${a}} \dfrac{x^{2} - ${a * a}}{${poly([1, -a])}}\).`,
      options: mcNum(v, [qv(0), qv(a), qv(a * a), TXT.dne]),
      numeric: v.v, numTex: v.tex,
      hint: L`Substituting gives \(\tfrac{0}{0}\). Factor the top, or use L’Hôpital’s Rule.`,
      sol: [L`Substituting \(x = ${a}\) gives \(\tfrac{0}{0}\).`,
        L`\(\dfrac{x^{2} - ${a * a}}{${poly([1, -a])}} = \dfrac{${fac(a)}${fac(-a)}}{${poly([1, -a])}} = ${poly([1, a])}\)`,
        L`The limit is \(${a} ${a < 0 ? '-' : '+'} ${Math.abs(a)} = ${v.tex}\). (L’Hôpital gives the same: \(\tfrac{2x}{1} \to ${v.tex}\).)`],
      chk: [lOK(x => (x * x - a * a) / (x - a), a, 2 * a)]
    };
  });

  function ratioQ(topTex, botTex, at, n, d, f, src, hint, sol) {
    const v = qv(n, d);
    return {
      stem: L`Evaluate \(\displaystyle\lim_{x\to ${at === Infinity ? L`\infty` : at}} \dfrac{${topTex}}{${botTex}}\).`,
      options: mcNum(v, [qv(d, n), qv(0), TXT.inf, qv(1), qv(n), TXT.dne]),
      numeric: v.v, numTex: v.tex, hint, sol,
      chk: [lOK(f, at, n / d)]
    };
  }

  add('lim_exp', 'limits', 1, 'MCQ 14, 41, Written 8(a), Challenge 7', () => {
    const k = R.int(2, 9), d = R.pick([1, 1, 1, 2, 3]), bot = d === 1 ? 'x' : `${d}x`;
    return ratioQ(L`e^{${k}x} - 1`, bot, 0, k, d, x => (Math.exp(k * x) - 1) / (d * x), '',
      L`Check the form first. For \(\tfrac{0}{0}\), differentiate top and bottom separately.`,
      [L`Substituting \(x = 0\) gives \(\dfrac{e^{0} - 1}{0} = \tfrac{0}{0}\).`,
      L`\(\displaystyle\lim_{x\to 0} \dfrac{e^{${k}x} - 1}{${bot}} ${LH} \lim_{x\to 0} ${d === 1 ? `${k}e^{${k}x}` : L`\dfrac{${k}e^{${k}x}}{${d}}`} = ${frac(k, d)}\)`]);
  });

  add('lim_sin', 'limits', 1, 'MCQ 26', () => {
    const k = R.int(2, 9), d = R.pick([1, 1, 1, 2, 3]), bot = d === 1 ? 'x' : `${d}x`;
    return ratioQ(L`\sin(${k}x)`, bot, 0, k, d, x => Math.sin(k * x) / (d * x), '',
      L`Check the form first. For \(\tfrac{0}{0}\), differentiate top and bottom separately.`,
      [L`Substituting \(x = 0\) gives \(\tfrac{0}{0}\).`,
      L`\(\displaystyle\lim_{x\to 0} \dfrac{\sin(${k}x)}{${bot}} ${LH} \lim_{x\to 0} ${d === 1 ? L`${k}\cos(${k}x)` : L`\dfrac{${k}\cos(${k}x)}{${d}}`} = ${frac(k, d)}\)`]);
  });

  add('lim_cos', 'limits', 2, 'MCQ 15, Challenge 9', () => {
    const k = R.int(1, 4), K = k === 1 ? 'x' : `${k}x`, v = qv(k * k, 2);
    return {
      stem: L`Evaluate \(\displaystyle\lim_{x\to 0} \dfrac{1 - \cos ${k === 1 ? 'x' : `(${K})`}}{x^{2}}\).`,
      options: mcNum(v, [qv(0), qv(k, 2), qv(k * k), TXT.inf, qv(1), qv(1, 2)]),
      numeric: v.v, numTex: v.tex,
      hint: L`It is \(\tfrac{0}{0}\), and it is still \(\tfrac{0}{0}\) after one use of L’Hôpital. Apply it again.`,
      sol: [L`Substituting \(x = 0\) gives \(\tfrac{0}{0}\).`,
        L`First application: \(\displaystyle\lim_{x\to 0} \dfrac{${k === 1 ? L`\sin x` : L`${k}\sin(${K})`}}{2x}\), still \(\tfrac{0}{0}\).`,
        L`Second application: \(\displaystyle\lim_{x\to 0} \dfrac{${k === 1 ? L`\cos x` : L`${k * k}\cos(${K})`}}{2} = ${v.tex}\)`],
      chk: [lOK(x => (1 - Math.cos(k * x)) / (x * x), 0, k * k / 2)]
    };
  });

  add('lim_inf', 'limits', 1, 'MCQ 17, 27, 43, Written 4(b), 8(b), 12(b), Challenge 8', () => {
    const n = R.pick([2, 2, 3]);
    let a = R.int(1, 9), b = R.int(1, 9);
    while (b === a) b = R.int(1, 9);
    const t1 = R.int(-5, 5), t0 = R.int(0, 7), b1 = R.nz(-5, 5), b0 = R.int(-5, 5);
    const bp = n === 3 ? R.pick([1, 2]) : 1;
    const top = sp([[a, n], [t1, n - 1], [t0, 0]]), bot = sp([[b, n], [b1, bp], [b0, 0]]);
    const f = x => (a * x ** n + t1 * x ** (n - 1) + t0) / (b * x ** n + b1 * x ** bp + b0);
    return ratioQ(top, bot, Infinity, a, b, f, '',
      L`Divide every term by the highest power of \(x\), which is \(x^{${n}}\).`,
      [L`Divide the top and bottom by \(x^{${n}}\). Every term with \(x\) left in its denominator goes to 0.`,
      L`The limit is the ratio of the leading coefficients: \(\dfrac{${a}}{${b}}${frac(a, b) !== L`\dfrac{${a}}{${b}}` ? ' = ' + frac(a, b) : ''}\).`]);
  });

  add('lim_form', 'limits', 1, 'MCQ 16, 44', () => {
    const a = R.int(2, 9), b = R.int(2, 9), c = R.int(2, 9), isZero = Math.random() < 0.65;
    const F = (x, y) => m(L`\dfrac{${x}}{${y}}`);
    return {
      stem: R.pick(['Which expression is an indeterminate form?', 'Which form allows direct use of L’Hôpital’s Rule?']),
      options: isZero ? mc(F(0, 0), [F(a, 0), F(0, b), F(2 * c, 2)]) : mc(F(L`\infty`, L`\infty`), [F(1, L`\infty`), F(a, 0), F(0, b)]),
      hint: L`L’Hôpital’s Rule works directly on \(\tfrac{0}{0}\) and \(\tfrac{\infty}{\infty}\) only.`,
      sol: [L`\(\tfrac{0}{0}\) and \(\tfrac{\infty}{\infty}\) are indeterminate. A nonzero number over 0 is undefined (not indeterminate), 0 over a nonzero number is 0, and a number over \(\infty\) is 0.`]
    };
  });

  add('lim_rule', 'limits', 1, 'Key concepts 6', () => {
    if (Math.random() < 0.6) return {
      stem: L`When you apply L’Hôpital’s Rule to \(\displaystyle\lim \dfrac{f(x)}{g(x)}\) of the form \(\tfrac{0}{0}\), you:`,
      options: mc('Differentiate the numerator and the denominator separately', ['Differentiate the whole quotient with the quotient rule', 'Differentiate the numerator only', 'Differentiate the denominator only']),
      hint: 'It is not the quotient rule.',
      sol: [L`\(\displaystyle\lim \dfrac{f(x)}{g(x)} = \lim \dfrac{f'(x)}{g'(x)}\). Top and bottom are differentiated separately.`]
    };
    return {
      stem: L`You apply L’Hôpital’s Rule once and the new limit is still \(\tfrac{0}{0}\). What should you do?`,
      options: mc('Apply the rule again', ['Conclude the limit does not exist', 'Conclude the limit is 0', 'Use the quotient rule on the original function']),
      hint: 'The rule can be repeated as long as the form stays indeterminate.',
      sol: [L`If the new limit is still \(\tfrac{0}{0}\) or \(\tfrac{\infty}{\infty}\), apply L’Hôpital’s Rule again.`]
    };
  });

  function expSinData() {
    let a = R.int(2, 7), b = R.int(2, 7);
    while (b === a) b = R.int(2, 7);
    return {
      a, b, top: L`e^{${a}x} - 1`, bot: L`\sin(${b}x)`, f: x => (Math.exp(a * x) - 1) / Math.sin(b * x),
      after: L`\dfrac{${a}e^{${a}x}}{${b}\cos(${b}x)}`,
      sol: [L`Substituting \(x = 0\) gives \(\dfrac{e^{0} - 1}{\sin 0} = \tfrac{0}{0}\).`,
      L`\(\displaystyle\lim_{x\to 0} \dfrac{e^{${a}x} - 1}{\sin(${b}x)} ${LH} \lim_{x\to 0} \dfrac{${a}e^{${a}x}}{${b}\cos(${b}x)}\)`,
      L`Substitute \(x = 0\): \(\dfrac{${a}\cdot 1}{${b}\cdot 1} = ${frac(a, b)}\)`]
    };
  }

  add('lim_exp_sin', 'limits', 2, 'Written 4(a), 12(a)', () => {
    const d = expSinData();
    return ratioQ(d.top, d.bot, 0, d.a, d.b, d.f, '', L`\(\dfrac{d}{dx}[e^{${d.a}x} - 1] = ${d.a}e^{${d.a}x}\) and \(\dfrac{d}{dx}[\sin(${d.b}x)] = ${d.b}\cos(${d.b}x)\).`, d.sol);
  });

  add('lim_ln', 'limits', 2, 'Challenge 14', () => {
    const k = R.int(2, 9), d = R.pick([1, 1, 2, 3]), bot = d === 1 ? 'x' : `${d}x`;
    return ratioQ(L`\ln(1 + ${k}x)`, bot, 0, k, d, x => Math.log(1 + k * x) / (d * x), '',
      L`\(\dfrac{d}{dx}[\ln(1 + ${k}x)] = \dfrac{${k}}{1 + ${k}x}\)`,
      [L`Substituting \(x = 0\) gives \(\dfrac{\ln 1}{0} = \tfrac{0}{0}\).`,
      L`\(\displaystyle\lim_{x\to 0} \dfrac{\ln(1 + ${k}x)}{${bot}} ${LH} \lim_{x\to 0} \dfrac{${k}}{${d === 1 ? '' : d}(1 + ${k}x)} = ${frac(k, d)}\)`]);
  });

  const formPart = () => ({
    stem: L`What form do you get when you substitute directly?`,
    options: mc(m(L`\dfrac{0}{0}`), [m(L`\dfrac{\infty}{\infty}`), m(L`\dfrac{1}{0}`), m(L`\dfrac{0}{1}`)])
  });

  add('lim_written', 'limits', 3, 'Written 4(a), 12(a)', () => {
    const d = expSinData(), v = qv(d.a, d.b);
    return {
      stem: L`Evaluate \(\displaystyle\lim_{x\to 0} \dfrac{${d.top}}{${d.bot}}\), showing each step.`,
      parts: [formPart(),
      {
        stem: L`What is the quotient after one application of L’Hôpital’s Rule?`,
        options: mc(m(d.after), [m(L`\dfrac{e^{${d.a}x}}{\cos(${d.b}x)}`), m(L`\dfrac{${d.a}e^{${d.a}x}}{-${d.b}\cos(${d.b}x)}`), m(L`\dfrac{${d.a}e^{${d.a}x}}{${d.b}\sin(${d.b}x)}`), m(L`\dfrac{${d.a}e^{${d.a}x} - 1}{${d.b}\cos(${d.b}x)}`)])
      },
      { stem: 'What is the value of the limit?', numeric: v.v, numTex: v.tex }],
      hint: L`State the form, differentiate top and bottom separately, then substitute \(x = 0\).`,
      sol: d.sol, chk: [lOK(d.f, 0, d.a / d.b)]
    };
  });

  add('lim_xsinx', 'limits', 3, 'Written 4(c)', () => {
    const a = R.int(1, 3), A = a === 1 ? '' : a, ax = a === 1 ? 'x' : `${a}x`, v = qv(a ** 3, 6);
    const after = L`\dfrac{${a} - ${A}\cos ${a === 1 ? 'x' : `(${ax})`}}{3x^{2}}`;
    const C = a === 1 ? L`\cos x` : L`\cos(${ax})`, S = a === 1 ? L`\sin x` : L`\sin(${ax})`;
    return {
      stem: L`Evaluate \(\displaystyle\lim_{x\to 0} \dfrac{${ax} - ${S}}{x^{3}}\), showing each step.`,
      parts: [formPart(),
      {
        stem: L`What is the quotient after one application of L’Hôpital’s Rule?`,
        options: mc(m(after), [m(L`\dfrac{${a} + ${A}${C}}{3x^{2}}`), m(L`\dfrac{${a} - ${A}${C}}{x^{3}}`), m(L`\dfrac{${A}${C}}{3x^{2}}`), m(L`\dfrac{${a} - ${A}${S}}{3x^{2}}`)])
      },
      { stem: 'What is the value of the limit?', numeric: v.v, numTex: v.tex }],
      hint: L`One application is not enough here. Keep going while the form is still \(\tfrac{0}{0}\).`,
      sol: [L`Substituting \(x = 0\) gives \(\tfrac{0}{0}\).`,
        L`First application: \(\displaystyle\lim_{x\to 0} ${after}\), still \(\tfrac{0}{0}\).`,
        L`Second application: \(\displaystyle\lim_{x\to 0} \dfrac{${a * a === 1 ? '' : a * a}${S}}{6x}\), still \(\tfrac{0}{0}\).`,
        L`Third application: \(\displaystyle\lim_{x\to 0} \dfrac{${a ** 3 === 1 ? '' : a ** 3}${C}}{6} = ${v.tex}\)`],
      chk: [lOK(x => (a * x - Math.sin(a * x)) / x ** 3, 0, a ** 3 / 6)]
    };
  });

  /* ================= 11. Optimization ================= */
  const FENCE = [20, 24, 28, 30, 32, 36, 44, 48, 50, 60, 80, 100];
  const WALL = [
    F => `A school is planning a rectangular garden beside a straight wall. The wall forms one side, so fencing is needed for only the other three sides. The school has ${F} metres of fencing.`,
    F => `A farmer has ${F} metres of fencing to enclose a rectangular field beside a straight wall. The wall forms one side, so fencing is needed for only three sides.`,
    F => `A rectangular pen is built against the side of a barn, so only three sides need fencing. There are ${F} metres of fencing available.`
  ];
  const XY = L` Let \(x\) be the width perpendicular to the wall and \(y\) the length parallel to the wall.`;

  add('op_constraint', 'optim', 1, 'MCQ 49, Written 5(a)', () => {
    if (Math.random() < 0.5) {
      const P = R.int(4, 20) * 2;
      return {
        stem: L`A rectangle has perimeter ${P} units. If its sides are \(x\) and \(y\), then:`,
        options: mc(m(`2x + 2y = ${P}`), [m(`x + y = ${P}`), m(`2x + y = ${P}`), m(`xy = ${P}`)]),
        hint: 'Perimeter is the total length around all four sides.',
        sol: [L`A rectangle has two sides of length \(x\) and two of length \(y\), so \(2x + 2y = ${P}\).`]
      };
    }
    const F = R.pick(FENCE);
    return {
      stem: R.pick(WALL)(F) + XY + ' Which equation is the constraint?',
      options: mc(m(`2x + y = ${F}`), [m(`2x + 2y = ${F}`), m(`x + y = ${F}`), m(`x + 2y = ${F}`), m(`xy = ${F}`)]),
      hint: 'Count the fenced sides: two widths and one length.',
      sol: [L`The wall replaces one of the long sides, so the fence covers two widths and one length: \(2x + y = ${F}\).`]
    };
  });

  add('op_area_x', 'optim', 1, 'MCQ 50', () => {
    const a = R.int(1, 3), h = R.int(3, 12), b = 2 * a * h, v = qv(h);
    return {
      stem: L`If \(A(x) = ${sp([[b, 1], [-a, 2]])}\), the value of \(x\) that maximizes the area is:`,
      options: mcNum(v, [qv(b), qv(2 * h), qv(b, 2), qv(h, 2), qv(b, a)]),
      numeric: v.v, numTex: v.tex,
      hint: L`Solve \(A'(x) = 0\).`,
      sol: [L`\(A'(x) = ${poly([-2 * a, b])}\)`, L`\(A'(x) = 0\) gives \(x = ${h}\).`, L`\(A''(x) = ${-2 * a} < 0\), so this is a maximum.`],
      chk: [near(b - 2 * a * h, 0)]
    };
  });

  function wallSol(F) {
    const x = F / 4, y = F / 2;
    return [L`Constraint: \(2x + y = ${F}\), so \(y = ${F} - 2x\).`,
    L`\(A(x) = xy = x(${F} - 2x) = ${F}x - 2x^{2}\)`,
    L`\(A'(x) = ${F} - 4x = 0\) gives \(x = ${fmt(x)}\) m, and then \(y = ${F} - 2(${fmt(x)}) = ${fmt(y)}\) m.`,
    L`\(A''(x) = -4 < 0\), so the area is a maximum.`,
    L`Maximum area: \(${fmt(x)} \times ${fmt(y)} = ${fmt(x * y)}\ \text{m}^{2}\).`];
  }

  add('op_wall', 'optim', 2, 'Written 5, 13, Challenge 10', () => {
    const F = R.pick(FENCE), x = F / 4, y = F / 2;
    const story = R.pick(WALL)(F);
    if (Math.random() < 0.5) {
      const O = (a, b) => L`\(x = ${fmt(a)}\) m, \(y = ${fmt(b)}\) m`;
      return {
        stem: story + XY + ' Which dimensions give the maximum area?',
        options: mc(O(x, y), [O(y, x), O(x, x), O(F / 8, 3 * F / 4), O(F / 5, 3 * F / 5)]),
        hint: L`Write \(y\) in terms of \(x\) from the fencing, build \(A(x) = xy\), and solve \(A'(x) = 0\).`,
        sol: wallSol(F), chk: [near(2 * x + y, F), near(F - 4 * x, 0)]
      };
    }
    const v = qd(x * y);
    return {
      stem: story + L` What is the maximum possible area, in \(\text{m}^{2}\)?`,
      options: mc(v, [qd(F * F / 16), qd(F * F / 4), qd(F * F / 2), qd(x * y + 10)]),
      numeric: v.v, numTex: v.tex,
      hint: L`Let \(x\) be the width and \(y\) the length. Then \(2x + y = ${F}\) and \(A = xy\).`,
      sol: wallSol(F), chk: [near(2 * x + y, F), near(x * y, F * F / 8)]
    };
  });

  add('op_wall_written', 'optim', 3, 'Written 5 and 13', () => {
    const F = R.pick(FENCE), x = F / 4, y = F / 2;
    return {
      stem: R.pick(WALL)(F) + XY,
      parts: [
        { stem: L`Write \(y\) in terms of \(x\).`, options: mc(m(`y = ${F} - 2x`), [m(`y = ${F} - x`), m(L`y = \dfrac{${F} - x}{2}`), m(`y = ${F / 2} - x`), m(`y = 2x - ${F}`)]) },
        { stem: L`Write the area \(A\) as a function of \(x\).`, options: mc(m(`A(x) = ${F}x - 2x^{2}`), [m(`A(x) = ${F}x - x^{2}`), m(`A(x) = ${F}x^{2} - 2x`), m(`A(x) = ${F / 2}x - x^{2}`), m(`A(x) = ${F} - 2x^{2}`)]) },
        { stem: L`What value of \(x\) (in metres) gives the maximum area?`, numeric: x, numTex: fmt(x) },
        { stem: L`What is the matching value of \(y\) (in metres)?`, numeric: y, numTex: fmt(y) },
        { stem: 'Which statement shows that this is a maximum?', options: mc(m(L`A''(x) = -4 < 0`), [m(L`A''(x) = 4 > 0`), m(L`A'(x) = 0`) + ' is enough on its own', m(L`A(0) = 0`)]) },
        { stem: L`What is the maximum area, in \(\text{m}^{2}\)?`, numeric: x * y, numTex: fmt(x * y) }
      ],
      hint: 'Constraint, then area in one variable, then differentiate and set equal to zero.',
      sol: wallSol(F), chk: [near(2 * x + y, F), near(F - 4 * x, 0), near(x * y, F * F / 8)]
    };
  });

  function rectSol(P) {
    const s = P / 4;
    return [L`\(2x + 2y = ${P}\), so \(y = ${P / 2} - x\).`, L`\(A(x) = x(${P / 2} - x) = ${P / 2}x - x^{2}\)`,
    L`\(A'(x) = ${P / 2} - 2x = 0\) gives \(x = ${s}\), so \(y = ${s}\) too.`,
    L`\(A''(x) = -2 < 0\), so it is a maximum. The rectangle is a square, ${s} cm by ${s} cm, with area \(${s * s}\ \text{cm}^{2}\).`];
  }

  add('op_rect', 'optim', 2, 'Challenge 15', () => {
    const P = R.int(4, 20) * 4, s = P / 4, askArea = Math.random() < 0.5;
    const v = qv(askArea ? s * s : s);
    return {
      stem: askArea ? L`A rectangle has perimeter ${P} cm. What is the largest possible area, in \(\text{cm}^{2}\)?`
        : L`A rectangle has perimeter ${P} cm. Its area is as large as possible. What is the length of each side, in cm?`,
      options: askArea ? mcNum(v, [qv(P * P / 4), qv(P * P / 8), qv(P), qv(s * (s + 2)), qv(s * s, 2)]) : mcNum(v, [qv(P / 2), qv(P / 8 | 0), qv(P), qv(s + 2)]),
      numeric: v.v, numTex: v.tex,
      hint: L`Sides \(x\) and \(y\) with \(2x + 2y = ${P}\). Write the area in terms of \(x\) only.`,
      sol: rectSol(P), chk: [near(P / 2 - 2 * s, 0)]
    };
  });

  add('op_rect_written', 'optim', 3, 'Challenge 15', () => {
    const P = R.int(4, 20) * 4, s = P / 4;
    return {
      stem: L`A rectangle has perimeter ${P} cm. Let its sides be \(x\) and \(y\).`,
      parts: [
        { stem: L`Write \(y\) in terms of \(x\).`, options: mc(m(`y = ${P / 2} - x`), [m(`y = ${P} - x`), m(`y = ${P} - 2x`), m(L`y = \dfrac{${P}}{x}`)]) },
        { stem: L`Write the area \(A\) as a function of \(x\).`, options: mc(m(`A(x) = ${P / 2}x - x^{2}`), [m(`A(x) = ${P}x - x^{2}`), m(`A(x) = ${P}x - 2x^{2}`), m(`A(x) = ${P / 2}x^{2} - x`)]) },
        { stem: L`What value of \(x\) (in cm) gives the maximum area?`, numeric: s, numTex: String(s) },
        { stem: L`What is the maximum area, in \(\text{cm}^{2}\)?`, numeric: s * s, numTex: String(s * s) }
      ],
      hint: 'Constraint, then area in one variable, then differentiate and set equal to zero.',
      sol: rectSol(P), chk: [near(P / 2 - 2 * s, 0)]
    };
  });

  const api = { SKILLS, TEMPLATES: T, gen: G, FS, FS_LEFT, FS_RIGHT, NOT_ON_SHEET };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CALC = api;
})(typeof window !== 'undefined' ? window : globalThis);
