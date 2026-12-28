# Keyi Studio · 可易

[中文](README.md) · **English** · [AI and classical-text retrieval design](docs/design.en.md) · [Acknowledgments and sources](ACKNOWLEDGMENTS.md) · [Contribute](CONTRIBUTING.md#english) · [MIT](LICENSE)

Keyi Studio is a local journal for exploring traditional Chinese practices and Tarot. Ask a question, choose a method, inspect how the result was produced, and keep observations alongside it. Several readings can belong to the same question.

**Version 0.1 is a working local prototype with a Chinese interface.** Four methods and the journal work today. Explanations come from programmed rules and card keywords. The application does not yet call a language model or search a collection of classical texts.

![The Chinese home screen with a question box, a topic selector and four illustrated methods](docs/images/home.png)

## Your first contribution

Pick one small task someone else can verify.

- **Text readers:** Check lines 1 and 4 in the [Jiji example](docs/design.en.md#example). Share the edition, locator and a source. Variants and overly confident interpretations are worth flagging.
- **Developers:** Run `node examples/liuyao.mjs` or contribute a boundary test for day transitions, leap months or invalid times.
- **Testers:** Try two methods on one fictional question. Tell us exactly where the workflow became confusing.

[Contribution guide](CONTRIBUTING.md#english) · [Open an issue](https://github.com/centurynewusainc-stack/KeyiStudio/issues/new) · [Browse feedback](https://github.com/centurynewusainc-stack/KeyiStudio/issues)

## Why build it?

Returning to a question weeks later is hard if the original inputs, rules and result have been lost. Keyi stores the question, each reading and subsequent notes separately. Reopening a saved reading preserves the original coin tosses, card orientations and calculation time.

The goal is to use AI at two stages. An intake assistant would clarify the question, ask for missing information, propose a method and invoke a versioned calculator after confirmation. A second assistant would use the computed facts to find relevant passages, identify disagreements among commentators and explain what the evidence supports. Readers should be able to distinguish their own inputs, computed facts, historical sources and modern interpretation.

The aim is to reduce input errors, calendar mistakes, inaccurate citations and unsupported inferences. The tests check specific calculations and application behavior. They do not establish predictive accuracy.

## What works today

| Method | What you can do | Boundaries |
| --- | --- | --- |
| Liuyao · 六爻 | Simulate six rounds of three coins, one round at a time or all at once. Inspect the original values, primary and changed hexagrams, moving lines, host and response positions, and six relationships. | One versioned ruleset, fixed UTC+8, a 23:00 day boundary and approximate solar-term boundaries. |
| BaZi · 八字 | Enter a Gregorian birth date and Beijing civil time. Inspect the Four Pillars, day master, stem relationships and visible Five Element counts. | An unknown birth time is never filled in silently. No true solar time adjustment, strength judgment, favorable element or long-term luck cycles. |
| Xiao Liuren · 小六壬 | Use the current Beijing time to trace the lunar month, day and double-hour through three successive palaces. | One counting convention. The same double-hour can yield the same result. |
| Tarot · 塔罗 | Draw one or three of 78 cards without replacement. Inspect the original images, orientations and keywords. | Keywords are provisional. A future position is an invitation to consider possibilities. |
| Journal · 回望 | Save several readings under one question, search by text, topic or method, add notes and delete a case. | Local, single-user storage. No automatic import or cross-device sync. |

The current topic suggestion uses keyword rules. Users can change it and choose their own method. Topic selection can affect which Liuyao evidence is highlighted. It cannot retroactively change a saved cast.

## First run

The simplest setup is an Apple Silicon Mac with Node.js 22.13 or a compatible newer version. A macOS arm64 Liuyao executable is included. No npm packages, API keys or running model server are required.

```sh
git clone https://github.com/centurynewusainc-stack/KeyiStudio.git
cd KeyiStudio
node server.mjs
```

Open [http://127.0.0.1:8796/](http://127.0.0.1:8796/). Press Control-C in the terminal to stop the foreground server. For another platform or a source build, see [building Liuyao](docs/design.en.md#build). Node 22 may print an experimental SQLite warning.

On macOS, you can also double-click **打开可易.command** to start and open the app, and **停止可易.command** to stop it. The shortcuts require Python 3 and manage a service in the current login session. Use one launch method at a time. Closing the tab leaves the service running.

### A walkthrough

1. Enter “我和一位老朋友刚恢复联系，该怎么继续沟通？” (“An old friend and I have just reconnected. How should I continue the conversation?”). Confirm **关系感情** for relationships.
2. Choose **六爻**, complete the six tosses and inspect each line. Choose **保存到回望** to save.
3. Choose **同一问题，换种方法** to try another method, draw three Tarot cards and choose **加入原记录** to attach them to the same question.
4. In **回望**, switch between the readings. Later, add an observation such as “I sent a short message. My friend said they had time this weekend.”

Interactive tosses and draws use randomness. Run `node examples/liuyao.mjs` for a fixed, reproducible example. The totals 9, 8, 7, 6, 7, 8, ordered from bottom to top, give **Jiji** (既济), with lines 1 and 4 moving, changing to **Xian** (咸). The [worked example](docs/design.en.md#example) shows how these facts could identify passages in the *Zhouyi*.

## How three projects became one

| Source | What was retained | Implementation |
| --- | --- | --- |
| AIxuanxue | The 78 Tarot images, card order, orientation keywords and drawing conventions | [Tarot](engines/tarot/index.mjs) |
| Keyi App, Liuyao candidate | Calculation rules, evidence, the question-to-journal workflow and visual assets | [Liuyao](engines/liuyao/index.mjs) |
| Yiming Web | Topic priority, BaZi and Xiao Liuren calendar conventions | [Calendar](engines/calendar/index.mjs) |

All three contribute to one browser interface, one calculation entry point and one local SQLite database. No old repository is needed at runtime. Legacy features and personal records have not been merged wholesale.

## Priorities

1. **Make calculations auditable.** Expand boundary cases for solar terms, historical time changes and day transitions. Preserve confirmed inputs and ruleset versions.
2. **Start retrieval with one text.** Index a documented edition of the *Zhouyi* by hexagram and line before expanding into commentary. Report gaps explicitly.
3. **Introduce two AI roles.** Let the intake model prepare a request for confirmation. Constrain the interpreter to the returned facts and retrieved passages. Separate quotations, paraphrases, disagreements and practical questions.
4. **Evaluate each stage.** Measure calculation agreement, citation validity, support for each claim and reader comprehension. Compare against a no-retrieval baseline on the same anonymized examples.

Generated follow-ups, additional traditions, cloud accounts, billing, community features, native applications and production deployment are outside the current build. See the [design and evaluation plan](docs/design.en.md).

## Data and testing

- The server binds to loopback. A reading enters the journal only when explicitly saved. Up to 64 drafts are kept in memory for at most one hour and disappear on restart.
- The default file is `~/Library/Application Support/KeyiStudio/journal.sqlite`. Questions, birth details and notes may be sensitive. There is no application-level encryption. Other authorized local programs may be able to read the file. Stop the service before backing up the entire data directory. Keep it out of Git.
- Run `npm test` for engine and integration tests. These use in-memory or isolated temporary databases, never your journal.

## Acknowledgments

Thanks to the maintainers of 6tail, Mingyu and Taibu, to Pamela Colman Smith, Arthur Edward Waite, Geldard and the contributors to Wikimedia Commons, and to the Node.js, Dart, SQLite and earlier prototype communities. The [bilingual credits and source inventory](ACKNOWLEDGMENTS.md) distinguish shipped components, adapted rules, visual assets and historical research, and link to the included notices.

Keyi is intended for cultural study and personal reflection. Decisions about real events require real-world evidence and, where appropriate, professional advice.

## License

Original code and documentation are available under the [MIT License](LICENSE). Third-party components, datasets and card artwork retain their respective terms or status. Keep the [source notices](ACKNOWLEDGMENTS.md). Do not assume that referenced books, corpora or standalone artwork can be redistributed separately.
[Chinese–English glossary](docs/glossary.md)
