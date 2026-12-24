// Fits the 12 weights on half of the teams, tests on the other half.
// usage: node train.js <folder of GlossoGen grounded json files>
const fs = require('fs'), path = require('path'), D = require('./engine.js');
const dir = process.argv[2], FIELDS = ['template', 'face', 'intensity', 'duration'];
const runs = [];
for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.json')).sort()) {
  const src = fs.readFileSync(path.join(dir, f), 'utf8'), g = JSON.parse(src).rounds;
  if (g.length < 20) continue;
  const ms = D.parseLog(src).messages.map(m => ({ ...m, r: +m.time.slice(6) }));
  runs.push({ f, key: JSON.stringify(ms.filter(m => m.r <= 5).map(m => m.text)), tr: ms.filter(m => m.r <= 14), te: ms.filter(m => m.r > 14) });
}
const keys = [...new Set(runs.map(r => r.key))]; // copies that share a history stay on the same side
const dev = runs.filter(r => keys.indexOf(r.key) % 2 === 0), test = runs.filter(r => keys.indexOf(r.key) % 2 === 1);
const ALL = {}; for (const r of runs) for (const m of [...r.tr, ...r.te]) for (const f of FIELDS) (ALL[f] ??= new Set()).add(m.fields[f]);
const allowedAll = Object.fromEntries(FIELDS.map(f => [f, [...ALL[f]]]));
function fit(mode) {
  const X = { text: [], number: [] }, perKey = {}; dev.forEach(r => perKey[r.key] = (perKey[r.key] || 0) + r.te.length);
  for (const r of dev) {
    const M = D.learn(r.tr, mode ? allowedAll : null);
    for (const m of r.te) { const ps = D.modelPieces(M, m, true); for (const f of FIELDS) { const F = M.fields[f], cs = D.candidates(F, ps), y = cs.indexOf(m.fields[f]); if (y >= 0) X[D.kind(F)].push([cs.map(v => D.features(F, ps, v)), y, 100 / perKey[r.key]]); } }
  }
  const W = {};
  for (const k of ['text', 'number']) {
    let w = Array(D.NF).fill(.5), G = Array(D.NF).fill(1e-6);
    for (let it = 0; it < 250; it++) {
      const g = w.map(x => x * .5); let tot = 0;
      for (const [C, y, wt] of X[k]) {
        const s = C.map(c => c.reduce((a, x, i) => a + x * w[i], 0)), mx = Math.max(...s), e = s.map(x => Math.exp(x - mx)), z = e.reduce((a, b) => a + b);
        tot += wt; C.forEach((c, j) => { const d = (e[j] / z - (j === y)) * wt; for (let i = 0; i < D.NF; i++) g[i] += d * c[i]; });
      }
      for (let i = 0; i < D.NF; i++) { g[i] /= tot; G[i] += g[i] ** 2; w[i] -= .3 * g[i] / Math.sqrt(G[i]); }
    }
    W[k] = w.map(x => +x.toFixed(3));
  }
  return W;
}
function evaluate(set, mode) {
  const hit = {}, bins = Array.from({ length: 10 }, () => [0, 0, 0]), S = [0, .5, .8, .9].map(t => ({ t, n: 0, ok: 0 })); let all = 0, n = 0, full = [0, 0]; const teams = {}, short = [0, 0];
  for (const r of set) {
    const M = D.learn(r.tr, mode ? allowedAll : null); teams[r.key] ??= [0, 0];
    for (const m of r.te) {
      const o = D.decode(M, m); let a = true, sure = true; n++;
      for (const x of o) { const ok = x.value === m.fields[x.field]; hit[x.field] = (hit[x.field] || 0) + ok; a &&= ok; sure &&= x.backed && x.p >= .8; const b = bins[Math.min(9, x.p * 10 | 0)]; b[0]++; b[1] += ok; b[2] += x.p; S.forEach(s => { if (x.p >= s.t && (!s.t || x.backed)) { s.n++; s.ok += ok; } }); }
      all += a; if (m.text.length <= 25) { short[0]++; short[1] += a; } teams[r.key][0] += a; teams[r.key][1]++; if (sure) { full[0]++; full[1] += a; }
    }
  }
  const pc = x => +(100 * x).toFixed(1), tv = Object.values(teams).map(t => t[0] / t[1]).sort((a, b) => a - b);
  return { messages: n, teams: tv.length, byField: Object.fromEntries(FIELDS.map(f => [f, pc(hit[f] / n)])), allFour: pc(all / n), allFourTeamMean: pc(tv.reduce((a, b) => a + b) / tv.length), shortMessages: { n: short[0], allFour: pc(short[1] / short[0]) }, teamMinMax: [pc(tv[0]), pc(tv.at(-1))],
    threshold: S.map(s => ({ shownWhenAtLeast: s.t, answered: pc(s.n / n / 4), right: pc(s.ok / s.n) })), wholeMessageSure: { share: pc(full[0] / n), right: pc(full[1] / full[0]) }, calibration: bins.map((b, i) => b[0] && { said: pc(b[2] / b[0]), right: pc(b[1] / b[0]), n: b[0] }).filter(Boolean) };
}
if (process.argv[3]) fs.writeFileSync(process.argv[3], JSON.stringify(test.map(r => r.f)));
const out = {};
for (const mode of [0, 1]) { const w = fit(mode), p = mode ? 'listed_' : 'seen_'; D.setWeights({ ...D.getWeights(), [p + 'text']: w.text, [p + 'number']: w.number }); out[mode ? 'withOptionList' : 'historyOnly'] = { weights: D.getWeights(), dev: evaluate(dev, mode).allFour, test: evaluate(test, mode) }; }
console.log(JSON.stringify(out, null, 1));
