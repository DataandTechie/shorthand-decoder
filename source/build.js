// Puts everything into one file: node source/build.js
const fs = require('fs'), r = require('./results.json'), a = r.historyOnly.test, b = r.withOptionList.test;
const s80 = b.threshold.find(t => t.shownWhenAtLeast === .8);
const bench = `Tested on ${a.messages.toLocaleString('en')} messages from the GlossoGen study, from agent teams it was not tuned on. It got all four parts of a message right ${Math.round(a.allFour)}% of the time from past messages alone, and ${Math.round(b.allFour)}% when also given the list of possible values. With the list, readings it was at least 80% sure of were right ${Math.round(s80.right)}% of the time.`;
const safe = s => s.replace(/<\/script/gi, '<\\/script');
fs.writeFileSync(require('path').join(__dirname, '..', 'Shorthand decoder.html'), fs.readFileSync(require('path').join(__dirname, 'page.html'), 'utf8')
  .replace('/*ENGINE*/', () => safe(fs.readFileSync(require('path').join(__dirname, 'engine.js'), 'utf8'))).replace('/*DEMO*/', () => safe(require('./demo.js'))).replace('/*BENCH*/', () => bench));
