import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const appSource = readFileSync(join(root, 'public/app.js'), 'utf8');

function extractTarotRenderStep() {
  const start = appSource.indexOf("function renderStep()");
  const end = appSource.indexOf("function details(");
  assert.ok(start !== -1 && end !== -1, 'renderStep should exist in public/app.js');
  return appSource.slice(start, end);
}

function createFakeTarotForm() {
  let activeElement = null;
  let cardButtons = [];
  let sizeButtons = [];
  let hintNode = null;
  let revealButton = null;
  let mounted = false;

  const makeButton = (go, id) => {
    const attrs = new Map();
    const classes = new Set();
    const btn = {
      dataset: { go, id: String(id) },
      disabled: false,
      textContent: '',
      classList: {
        toggle(name, force) {
          if (force) classes.add(name);
          else classes.delete(name);
        },
        contains(name) {
          return classes.has(name);
        },
      },
      setAttribute(name, value) {
        attrs.set(name, String(value));
      },
      getAttribute(name) {
        return attrs.get(name) ?? null;
      },
      focus() {
        if (!btn.disabled) activeElement = btn;
      },
    };
    return btn;
  };

  const form = {
    get innerHTML() {
      return mounted ? '<div class="draw-grid"></div>' : '';
    },
    set innerHTML(_html) {
      mounted = true;
      activeElement = null;
      sizeButtons = [makeButton('size', 1), makeButton('size', 3)];
      cardButtons = Array.from({ length: 12 }, (_, i) => makeButton('card', i));
      hintNode = { textContent: '' };
      revealButton = makeButton('calc', '');
    },
    querySelector(selector) {
      if (!mounted) return null;
      if (selector === '.draw-grid') return {};
      if (selector === '[data-role="tarot-hint"]') return hintNode;
      if (selector === 'button[data-go="calc"]') return revealButton;
      return null;
    },
    querySelectorAll(selector) {
      if (!mounted) return [];
      if (selector === 'button[data-go="size"]') return sizeButtons;
      if (selector === 'button[data-go="card"]') return cardButtons;
      return [];
    },
    getCard(i) {
      return cardButtons[i];
    },
    getReveal() {
      return revealButton;
    },
    getSize(spread) {
      return sizeButtons.find((b) => +b.dataset.id === spread);
    },
    getActiveElement() {
      return activeElement;
    },
  };

  return form;
}

function makeHarness() {
  const form = createFakeTarotForm();
  const state = { method: 'tarot', coins: [], picked: [], spread: 3 };
  const body = extractTarotRenderStep();
  const fn = new Function(
    'form',
    'state',
    'button',
    'hex',
    'lineText',
    'sum',
    `
    const $ = (id) => (id === 'form' ? form : null);
    let method = state.method, coins = state.coins, picked = state.picked, spread = state.spread;
    ${body}
    return {
      render() {
        method = state.method; coins = state.coins; picked = state.picked; spread = state.spread;
        renderStep();
      },
    };
    `,
  );
  const harness = fn(
    form,
    state,
    (action, title, primary = false, attr = '') =>
      `<button data-go="${action}" class="${primary ? 'primary' : ''}" ${attr}>${title}</button>`,
    () => '',
    () => '',
    () => 0,
  );

  function toggleCard(i) {
    if (state.picked.includes(i)) {
      state.picked = state.picked.filter((x) => x !== i);
    } else if (state.picked.length < state.spread) {
      state.picked.push(i);
    }
    harness.render();
  }

  return { form, state, render: harness.render, toggleCard };
}

test('three-card tarot selection preserves focused button node and aria-pressed state', () => {
  const { form, state, render, toggleCard } = makeHarness();
  render();

  const slot0 = form.getCard(0);
  const slot1 = form.getCard(1);
  const slot2 = form.getCard(2);
  const slot3 = form.getCard(3);

  slot0.focus();
  toggleCard(0);
  assert.equal(form.getActiveElement(), slot0);
  assert.equal(form.getCard(0), slot0);
  assert.equal(slot0.getAttribute('aria-pressed'), 'true');
  assert.equal(slot0.textContent, '1');
  assert.equal(slot0.classList.contains('chosen'), true);
  assert.equal(form.getReveal().disabled, true);

  slot1.focus();
  toggleCard(1);
  slot2.focus();
  toggleCard(2);
  assert.equal(form.getActiveElement(), slot2);
  assert.equal(state.picked.length, 3);
  assert.equal(slot0.disabled, false);
  assert.equal(slot1.disabled, false);
  assert.equal(slot2.disabled, false);
  assert.equal(slot3.disabled, true);
  assert.equal(form.getReveal().disabled, false);
  assert.equal(form.getReveal().textContent, '翻牌\u30003 / 3');

  // Extra selection is blocked when at spread limit.
  toggleCard(3);
  assert.deepEqual(state.picked, [0, 1, 2]);

  // Deselecting a chosen card keeps focus on that same slot and re-enables others.
  slot2.focus();
  toggleCard(2);
  assert.equal(form.getActiveElement(), slot2);
  assert.equal(slot2.getAttribute('aria-pressed'), 'false');
  assert.equal(slot2.textContent, '✧');
  assert.equal(slot3.disabled, false);
  assert.equal(form.getReveal().disabled, true);
});

test('one-card tarot mode updates in place and enables reveal on first pick', () => {
  const { form, state, render, toggleCard } = makeHarness();
  state.spread = 1;
  render();

  const slot5 = form.getCard(5);
  const slot6 = form.getCard(6);
  slot5.focus();
  toggleCard(5);

  assert.equal(form.getSize(1).classList.contains('active'), true);
  assert.equal(form.getSize(3).classList.contains('active'), false);
  assert.equal(form.getActiveElement(), slot5);
  assert.equal(slot5.getAttribute('aria-pressed'), 'true');
  assert.equal(slot5.disabled, false);
  assert.equal(slot6.disabled, true);
  assert.equal(form.getReveal().disabled, false);
  assert.equal(form.getReveal().textContent, '翻牌\u30001 / 1');
});
