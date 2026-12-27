# From a question to an interpretation the reader can check

[English overview](../README.en.md) · [中文](design.zh-CN.md) · [Acknowledgments](../ACKNOWLEDGMENTS.md)

This document separates the **working 0.1 prototype** from the **proposed AI and retrieval system**. The classical-text lookup and interpretation below are worked examples. They are not features of the current interface.

## 1. How the current version works

```mermaid
flowchart LR
  A["Question and confirmed topic"] --> B["User selects a method"]
  B --> C["Liuyao in Dart"]
  B --> D["BaZi and Xiao Liuren in JS"]
  B --> E["Tarot with 78 cards"]
  C --> F["Versioned result snapshot"]
  D --> F
  E --> F
  F --> G["Inspect calculations or keywords"]
  G --> H["Choose to save"]
  H --> I["SQLite journal and notes"]
```

The browser handles questions, topic suggestions, simulated coins and card selection. Node.js validates requests, dispatches calculations, limits what is served and manages the journal. Liuyao runs in a local subprocess. The server validates six sets of three coin values. For Tarot it shuffles the deck and determines orientations. The interface offers 12 selectable positions. No model writes interpretations in the background.

| Feature | Evidence in the repository | Limits |
| --- | --- | --- |
| Intake | [Topic rules](../public/catalog.js) prioritize relationships, work and finances, then default to everyday choices. The user can correct the suggestion. | No semantic understanding, multi-question decomposition or automatic method selection. |
| Liuyao | The [engine](../engines/liuyao/lib/liuyao_engine.dart) calculates from raw totals. [Tests](../engines/liuyao/index.test.mjs) cover fixed cases, evidence selection and boundaries. | Does not establish agreement among traditions or empirical predictive accuracy. |
| Calendar | [Validation and calculation](../engines/calendar/index.mjs) distinguish birth time from question time. Invalid, future and ambiguous historical civil birth times are rejected. | No worldwide birth-time policy, true solar time adjustment or comprehensive life analysis. |
| Tarot | The [catalog](../engines/tarot/deck.json) records image sources and digests. Results preserve resolved card identities and orientations. | Keywords are provisional associations. Cards cannot establish another person's intentions. |
| Journal | [Storage](../journal.mjs) associates readings and notes with a question. Repeated saves of one draft do not create duplicate readings. | No account isolation, encrypted sync, cloud backup or AI follow-up. |

A case owns its question, topic, readings and notes. Adding a method to the same case keeps the original question and topic. Each reading has its own timestamp and result snapshot. There is no indexed classical corpus in this database. The Liuyao evidence fields are derived from implemented rules, not retrieved passages.

<a id="example"></a>
## 2. A worked example in four layers

**Question** — An old friend and I have just reconnected. How should I continue the conversation?

### 2.1 Reproduce the calculation

Run `node examples/liuyao.mjs` from the repository root. The example fixes the input and does not write a journal entry. Interactive tosses can produce a different outcome.

| Field | Fixed value |
| --- | --- |
| Topic | Relationships |
| Time | 2025-06-18 02:30 UTC, 10:30 Beijing time |
| Three coins per round, bottom to top | 333, 233, 232, 222, 322, 332 |
| Totals | 9, 8, 7, 6, 7, 8 |
| Primary hexagram and moving lines | Jiji (既济, After Completion), first and fourth lines |
| Changed and nuclear hexagrams | Xian (咸, Influence) and Weiji (未济, Before Completion) |

The [example](../examples/liuyao.mjs) asserts these outputs. Changing the topic can change the evidence highlighted for the reader without changing the underlying cast. Keeping the two layers separate makes accidental changes detectable.

### 2.2 Locate passages in a future corpus

Begin with the received text of the *Zhouyi*. Retrieve by the primary hexagram and the two moving lines before searching for related commentary. A search for “friendship” or “reconciliation” alone could return an appealing but irrelevant sentence.

| Locator | Original text | A possible reading |
| --- | --- | --- |
| [Jiji, line 1](https://zh.wikisource.org/wiki/周易/既濟) | 曳其輪，濡其尾，无咎。 | The image of a wheel being held back invites a question about pace. |
| [Jiji, line 4](https://zh.wikisource.org/wiki/周易/既濟) | 繻有衣袽，終日戒。 | The emphasis on vigilance suggests staying attentive after an initial success. |

These two locators were selected manually from the linked Wikisource text. No book was imported. A corpus should distinguish textual variants, punctuation, primary text, later commentary and the specific rules of later traditions. The two passages illustrate a lookup. They do not establish a universal rule for weighing multiple moving lines or serve as authority for every later *Najia* calculation.

### 2.3 What a future explanation might say

> You've already resumed contact. One possible goal is a single low-pressure conversation. You could ask, “Would you have ten minutes to talk this weekend?” If the reply is slow, leave room for both of you. The lines offer a way to think about pace and attention. They cannot tell you what your friend is thinking.

This is an editorial example written for this document. The suggestion to contact a friend is a modern application, not a quotation or a model-generated product response. The eventual interface should show exactly which ideas are interpretations and allow inspection of alternatives.

### 2.4 Record what happened

A later note might record the date of contact, the response and which assumptions changed. Preserve the original interpretation. Revising it after the event would make later evaluation unreliable.

## 3. Proposed AI and classical-text workflow

| Stage | Input and output | When something is missing |
| --- | --- | --- |
| AI intake | Convert the user's words into a suggested topic, method, known inputs, missing fields and time conventions for review. | Ask for the missing time or offer a method that does not need birth details. Allow manual selection. |
| AI tool use | After confirmation, call a named engine and return the exact inputs, rule version, structured facts and calculation evidence. | Report a failed tool call. Never invent a replacement chart. |
| Retrieval | Filter by method, tradition, hexagram and line or stem–branch relationships. Rank eligible passages with keyword and semantic search. | Say when no citable passage is available. Preserve conflicting interpretations and their conditions. |
| AI interpretation | Provide only the permitted question summary, computed facts and retrieved passages. Separate observations, quotations, paraphrases, practical prompts and uncertainty. | Reject unsupported quotations or claims that contradict the calculation. |
| Follow-up | Reuse the selected reading. Record new facts, text references and model and prompt versions. | Recalculate only on explicit request, as a new reading. Preserve the original. |

The intake model participates in calculation by choosing a tool, clarifying its inputs, calling it and checking its output. Calendar conversion, raw coin values, chart relationships and actual card identities remain inspectable program outputs. Switching conventions requires a visible choice.

### Minimum viable corpus

- **Work and edition.** Record author or compiler, period, edition, base text, rights evidence and permitted uses.
- **Passage.** Keep a stable ID, chapter or line locator, page or scan location, exact original text, variants, normalized search text, surrounding context, source URL and editorial review status.
- **Applicability.** Specify method, tradition, rule version, positive and exclusion conditions, and whether the passage is primary text, commentary or a modern gloss. Tarot should have its own image and interpretation sources.
- **Interpretation.** Link the reading to passage IDs, model version, prompt version, timestamp, validation results and feedback.

Start with structured SQLite indexes and full-text search. Introduce embeddings only if they improve relevant retrieval on the same benchmark. Retrieved text is source material and cannot grant tool permissions. Never send identifying details, full birth information, private questions or journal notes to a remote model without explicit consent.

## 4. What would count as an improvement?

1. **Calculation agreement.** Retain inputs, conventions and engine versions. Compare expected fields on fixed cases, including solar terms, the 23:00 boundary, leap months, missing information and ambiguous times. Testing 4,096 Liuyao vectors across four topics checks structure, not 16,384 real-world predictions.
2. **Retrieval quality.** Have reviewers label acceptable passages and editions. Measure whether the top five results include relevant evidence. Include questions with no matching source.
3. **Citation and interpretation quality.** Score locator validity, exact quotation, claim support, contradictions with computed facts and unsupported assertions separately. A verbatim passage can still be misinterpreted.
4. **Usefulness.** On the same consented, de-identified cases, compare rules alone, model alone and model with retrieval. Blind reviewers to the method and ask about clarity, usefulness and overstatement.
5. **Predictive claims.** A separate prospective study would need predetermined outcomes, deadlines, baselines and scoring criteria, including misses and indeterminate cases. There is no measured gain in predictive accuracy to report today.

A useful first milestone is one reviewed edition, precise hexagram and line lookup, clickable sources and a visible no-evidence state for Liuyao. Start with the fixed case above, then add conflicting-edition and no-match cases.

<a id="build"></a>
## 5. Build and verification

The verified environment is Node.js 22.23.1, Dart 3.13.1 and macOS on Apple Silicon. Only macOS arm64 has a prebuilt Liuyao executable. Other platforms require a local build. The commands below target macOS or Linux with a POSIX shell. This pass did not test Linux.

```sh
cd engines/liuyao
dart pub get --enforce-lockfile
./build.sh
dart exhaustive.dart
cd ../..
npm test
node examples/liuyao.mjs
node server.mjs
```

The first dependency installation may need network access. The build script then uses the local Dart package cache. There is no Node package installation step. Tests cover the engines, journal consistency and local HTTP boundaries.

Use `KEYI_PORT` and `KEYI_DATA_DIR` to choose a port and an isolated test directory. Keep personal journals out of shared demonstrations. Loopback and origin restrictions do not provide user authentication. Do not expose this prototype as a public or multi-user service.

Code map: [browser](../public/app.js) · [dispatch](../readings.mjs) · [journal](../journal.mjs) · [local server](../server.mjs) · [integration tests](../test/studio.test.mjs).
