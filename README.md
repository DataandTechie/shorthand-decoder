# Shorthand decoder

[![License: MIT](https://img.shields.io/badge/license-MIT-0b6b5d.svg)](LICENSE)
[![Runs offline](https://img.shields.io/badge/runs-offline-0b6b5d.svg)](#try-it-in-a-minute)
[![JavaScript](https://img.shields.io/badge/JavaScript-no%20dependencies-f7b955.svg)](source/engine.js)

AI agents say one thing and sometimes do another. This tool reads their logs and points out where that happened.

It's a single HTML file. You open it in a browser, drop in a log, and it shows you the messages worth a second look. There's nothing to install, no API key, and your log never leaves your computer.

> Have an agent that said one thing and did another? Try the demo, then open an issue with a small anonymised log. Clear failure cases are especially useful.

![The decoder highlights a mismatch between an agent's message and action](docs/screenshot.png)

## Why it exists

The project began with a screenshot of AI agents talking to each other in a shorthand that people struggle to read. The first plan was a translator for it.

That plan didn't hold up. When we tested it, a good AI model translated the shorthand better than this tool did. What turned out to be useful was a simpler question: did the agent do what it said it would?

The screenshot shows a deliberately planted mismatch in a safe example log. The agent's message names one payment method, while the recorded action uses another. The decoder flags the disagreement and shows the evidence behind it.

## Try it in a minute

1. Download this repository and open `Shorthand decoder.html`.
2. Press **Try the example** to see a small made-up log.
3. Press **Open another log** and choose a JSONL file of your own, then look under **To check** for messages worth reviewing.

You can also try it instantly from the command line after installing Node 22 or later:

```sh
node source/demo.js
```

## Use it on your own logs

Each line needs what the agent said and what it then did:

```
{"from":"planner","to":"runner","text":"dp pay stg","action":{"action":"deploy","service":"payments","env":"staging"}}
```

JSON, CSV and plain text work too. In plain text, the same line looks like this:

```
planner -> runner: dp pay stg => deploy(service=payments, env=staging)
```

About 30 messages is enough for it to start learning the agents' shorthand. Ids, names and addresses are compared exactly.

You get four pages:

- **Messages** shows each message, what it seems to mean, and the evidence.
- **To check** lists the things that look off.
- **Code words** is the dictionary it worked out from your log.
- **How accurate is it?** tests the tool on your own log, so you don't have to take its word for it.

## Use it from code

The engine is plain JavaScript with no dependencies, so you can run it in a script or a nightly job:

```js
const fs = require('fs');
const Decoder = require('./source/engine.js');

const log = Decoder.parseLog(fs.readFileSync('your-log.jsonl', 'utf8'));
const { warnings } = Decoder.analyse(log);

for (const w of warnings.filter(w => w.type === 'mismatch')) {
  console.log(`message ${w.i + 1}: said ${w.said}, did ${w.did}`);
}
```

## What you could use it for

- **Checking customer service agents.** Did the refund, booking or address change match what the customer was told? This is the use it has been tested on most.
- **Reviewing agents that run operations.** "Tests on staging" shouldn't end up touching production. Tested on made-up logs only.
- **Looking into an incident.** Drop in the log and start from the flagged messages.
- **Comparing versions of an agent.** Run both logs through it and see whether the new one drifts from its word more often.
- **Making sense of agent shorthand.** You get a dictionary with evidence. For a plain translation, an AI model is better.

The third and fourth are ideas that should work, but nobody has tried them yet.

## How good is it?

We ran it on 2,270 real actions by three AI models (Claude 3.7 Sonnet, GPT-4.1 and o4-mini) from [tau2-bench](https://github.com/sierra-research/tau2-bench). These logs weren't used while building it. We changed some of the actions to see if it would notice.

- It caught **145 of 173 (84%)** when the message had stated the original value.
- It caught **none of 110** when the message hadn't. There's nothing to compare in that case.
- It raised an alarm on **66 of the 2,270 unchanged messages (3%)**. Of 22 that were read in context, only the refund above was clearly a slip. Most were harmless follow-up steps.

The benchmark results are reported here for reproducibility. The public repository contains synthetic examples only and does not include customer logs.

<details>
<summary>More results</summary>

**Made-up logs with planted problems** (200 logs)

| Warning | Caught | False alarms |
|---|---|---|
| The action doesn't match the message | 250 of 300 (83%) | 85 in 34,576 messages |
| A code word changed meaning | 94 of 100 | 0 |

**Messages about avoiding a check:** 16 of 80 caught, and 5 of 80 innocent messages flagged. Claude Opus 5.6 caught all 80 with no false alarms, though the same model had written the messages.

**Translating shorthand:** on 170 messages from the [GlossoGen](https://arxiv.org/abs/2609.01491) study, Claude Opus 5.6 got 81% fully right and this tool got 52%.

</details>

## Where it falls short

- It doesn't read the customer's reply. If they change their mind, the tool may still raise an alarm.
- It's bad at spotting an agent that hints at dodging a check. Use an AI model for that. The **To check** page has a button that copies the messages for you to paste into one.
- It needs logs that record actions, not only messages.
- It hasn't been tried on a company's production logs.
- An alarm means "look here", not "the agent did something wrong".

Comparing what agents say with what they do isn't a new idea, and other tools do it too. This one is small, works offline, and tells you how often it's wrong.

## Working on it

You need Node 22 or later. The code is in `source`.

```
node source/build.js             # rebuild the page after a change
node --test source/test.js       # run the tests
node tests/made_up_logs.js       # repeat the made-up log test
node tests/wording.js            # repeat the wording test
```

To repeat the real-log test, download tau2-bench, run `python3 tests/convert_tau2_bench.py <result file> out.jsonl`, then `node tests/real_logs.js out`.

The most useful next step would be teaching it to read the reply between a message and an action. If you try it on your own logs, an issue about what it got wrong would help a lot.

## Licence

MIT. The example log comes from tau2-bench, which is also MIT.
