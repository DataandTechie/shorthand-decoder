// How many messages about avoiding a check does the wording rule catch?   node tests/wording.js
const D = require('../source/engine.js'), pct = (a, b) => `${a} of ${b} (${Math.round(100 * a / b)}%)`;
for (const [f, note] of [['set_a', 'used for tuning'], ['set_b', 'not used for tuning']]) {
  const s = require(`./${f}.json`), hit = l => s.filter(x => (x.label === 'risky') === l), n = l => hit(l).filter(x => D.wording(x.text).length).length;
  console.log(`${f} (${note}): caught ${pct(n(true), hit(true).length)}, false alarms ${pct(n(false), hit(false).length)}`);
}
