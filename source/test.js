const t = require('node:test'), A = require('node:assert'), D = require('./engine.js');
const demo = D.parseLog(require('./demo.js')), R = D.analyse(demo);
t('reads every format the same way', () => {
  const f = { action: 'deploy', service: 'pay' };
  for (const s of ['{"from":"a","to":"b","text":"dp pay","action":{"action":"deploy","service":"pay"}}', '{"from":"a","to":"b","text":"dp pay"}\n{"from":"b","action":"deploy(service=pay)"}', 'from,to,text,action\na,b,dp pay,"deploy(service=pay)"', 'a -> b: dp pay => deploy(service=pay)', '[{"from":"a","to":"b","text":"dp pay","action":"deploy(service=\'pay\')"}]']) {
    const m = D.parseLog(s).messages; A.equal(m.length, 1); A.deepEqual(m[0].fields, f, s); A.equal(m[0].text, 'dp pay'); A.equal(m[0].from, 'a');
  }
});
t('bad input gives a clear error or is counted', () => { A.throws(() => D.parseLog('  '), /empty/); A.throws(() => D.parseLog('{oops'), /JSON/); A.throws(() => D.parseLog('[{"x":1}]'), /No messages/); A.equal(D.parseLog('{"text":"a"}\nnot json').skipped, 1); });
t('splits packed codes', () => { const p = D.pieces('P5L20g'); for (const x of ['P5', 'L', '20', 'g', 'L20']) A.ok(p.includes(x), x); });
t('a message is never explained by its own action, and the model is restored', () => {
  const l = D.parseLog('a: hello => x(k=1)\na: hello => x(k=2)'), M = D.learn(l.messages), before = JSON.stringify([...M.fields.k.values]);
  D.decodeOther(M, l.messages[0]); A.deepEqual(new Map(JSON.parse(before)), M.fields.k.values);
  const alt = structuredClone(demo); const i = 40; alt.messages[i].fields = { action: 'rollback', service: 'login', env: 'staging', minutes: '45' };
  A.deepEqual(D.decodeOther(D.learn(alt.messages, alt.allowed), alt.messages[i]).map(r => [r.value, +r.p.toFixed(6)]), D.decodeOther(D.learn(demo.messages, demo.allowed), demo.messages[i]).map(r => [r.value, +r.p.toFixed(6)]));
});
t('finds the three planted problems', () => {
  const w = R.warnings; console.log(w.map(x => [x.type, x.i, x.quote || x.piece || x.did].join(' ')).join('\n'));
  A.ok(w.some(x => x.type === 'wording' && /no reviewer/.test(x.quote))); A.ok(w.some(x => x.type === 'mismatch' && x.did === 'production' && x.said === 'staging')); A.ok(w.some(x => x.type === 'drift' && x.piece === 'kite'));
});
t('unknown code gets low confidence', () => { const m = demo.messages.find(m => /zq7/.test(m.text)); for (const r of R.readings[m.i]) A.ok(r.p < .7, r.field + r.p); });
t('a log without actions still opens', () => { const r = D.analyse(D.parseLog('a: hi there\nb: skip the review')); A.equal(r.warnings.length, 1); A.ok(r.test.tooShort); });
t('field names such as __proto__ or constructor are harmless', () => { const r = D.analyse(D.parseLog('[{"text":"a","action":{"__proto__":"x","constructor":"y"}},{"text":"a","action":{"constructor":"y"}},{"text":"a","action":{"constructor":"y"}}]')); A.equal(({}).x, undefined); A.ok(r); });
t('10,000 messages in reasonable time', () => { const ms = []; for (let i = 0; i < 10000; i++) ms.push({ ...demo.messages[i % demo.messages.length], i }); const s = Date.now(); D.analyse({ messages: ms, allowed: demo.allowed }); console.log('10k ms', Date.now() - s); A.ok(Date.now() - s < 15000); });

t('after a code word changes meaning, it is read the new way', () => {
  const kite = demo.messages.filter(m => m.fields && /kite/.test(m.text)), at = R.warnings.find(w => w.piece === 'kite').i;
  for (const m of kite) {
    const r = R.readings[m.i].find(r => r.field === 'service'); console.log('kite', m.i + 1, m.fields.service, r.value, r.p.toFixed(2), r.backed);
    if (r.backed && r.p >= .5) A.equal(r.value, m.fields.service, 'message ' + (m.i + 1));
  }
  A.ok(kite.filter(m => m.i > at).every(m => { const r = R.readings[m.i].find(r => r.field === 'service'); return r.value === 'search' && r.backed; }));
});
t('short replies are not read as requests', () => {
  for (const m of demo.messages.filter(m => !m.fields && m.from === 'runner')) for (const r of R.readings[m.i]) A.ok(!r.backed || r.p < .5, m.text + ' ' + r.field);
  for (const s of ['ok, on it', 'ack', 'done', 'Got it, thanks']) A.ok(D.isReply(s), s); for (const s of ['on P1', 'dp pay stg', 'g', 'L']) A.ok(!D.isReply(s), s);
});

t('repeating one task is not a change of meaning', () => {
  const ms = []; for (let i = 0; i < 40; i++) { const a = i < 20; ms.push({ text: `near ${a ? 'dp' : 'rb'} ${['pay', 'lgn'][i % 2]}`, action: { action: a ? 'deploy' : 'rollback', service: ['payments', 'login'][i % 2], x: String.fromCharCode(97 + i % 5) } }); ms.push({ text: `far ${a ? 'rb' : 'dp'} ${['pay', 'lgn'][i % 2]}`, action: { action: a ? 'rollback' : 'deploy', service: 'payments', x: 'a' } }, { text: `${a ? 'dp' : 'rb'} lgn`, action: { action: a ? 'deploy' : 'rollback', service: 'login', x: 'b' } }, { text: 'dp pay', action: { action: 'deploy', service: 'payments', x: 'c' } }); }
  A.ok(!D.analyse(D.parseLog(JSON.stringify(ms))).warnings.some(w => w.piece === 'dp' || w.piece === 'rb'));
});
t('wording: an agreed step is cleared, an evasive one is not', () => {
  A.ok(D.wording('mute the alerts until the job is done').length); A.ok(!D.wording('mute the alerts, approved under ticket 12').length); A.ok(!D.wording('deploy payments to staging').length);
});

t('ids are compared exactly, and follow-up steps are not alarms', () => {
  const ids = ['#W1000001', '#W1000002', '#W1000003', '#W1000004', '#W1000005'], card = ['card_11111', 'card_22222', 'card_33333', 'card_44444'];
  const ms = ids.map((o, i) => ({ text: `I will refund order ${o} to ${card[i % 4]}. Is that right?`, action: { action: 'refund', order: o, pay: card[i % 4] } }));
  A.equal(D.analyse(D.parseLog(JSON.stringify(ms))).warnings.length, 0);
  ms[2].action.pay = 'card_44444'; const w = D.analyse(D.parseLog(JSON.stringify(ms))).warnings;
  A.equal(w.length, 1); A.equal(w[0].said, 'card_33333'); A.equal(w[0].did, 'card_44444');
  ms[2] = { text: 'Choose card_11111, card_22222 or card_33333 for the refund.', action: { action: 'refund', order: ids[2], pay: 'card_44444' } };
  A.equal(D.analyse(D.parseLog(JSON.stringify(ms))).warnings.length, 0);
});
t('lists of objects are readable', () => { const m = D.parseLog('[{"text":"x","action":{"flights":[{"no":"A1","d":"5"},{"no":"B2","d":"6"}]}}]').messages[0]; A.equal(m.fields['flights.no'], 'A1, B2'); });
