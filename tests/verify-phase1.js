// Automated Phase 1 verification checks: catalog integrity, navigation/routes,
// localStorage structure sanitization, Russian declensions, i18n, sources, and asset versions.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const songsCode = fs.readFileSync(path.join(root, 'songs.js'), 'utf8');
const catalogJson = JSON.parse(fs.readFileSync(path.join(root, 'catalog.json'), 'utf8'));
const i18nCode = fs.readFileSync(path.join(root, 'i18n.js'), 'utf8');
const appCode = fs.readFileSync(path.join(root, 'app.js'), 'utf8');

function makeElement(tag = 'div') {
  return {
    tagName: tag.toUpperCase(),
    children: [],
    classList: { add() {}, remove() {}, toggle() {} },
    dataset: {},
    attributes: {},
    style: {},
    value: '',
    textContent: '',
    hidden: false,
    disabled: false,
    append(...nodes) { this.children.push(...nodes); },
    before() {},
    replaceChildren(...nodes) { this.children = [...nodes]; },
    setAttribute(k, v) { this.attributes[k] = String(v); },
    getAttribute(k) { return this.attributes[k] ?? null; },
    hasAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attributes, k); },
    closest() { return null; },
    scrollIntoView() {},
    focus() {}
  };
}

function createAppSandbox(initialHash = '', storageObj = {}) {
  const elements = new Map();
  const getEl = sel => {
    if (!elements.has(sel)) elements.set(sel, makeElement());
    return elements.get(sel);
  };
  const historyStack = [initialHash];
  let historyIndex = 0;

  const sandbox = {
    localStorage: {
      getItem: k => (Object.prototype.hasOwnProperty.call(storageObj, k) ? storageObj[k] : null),
      setItem: (k, v) => { storageObj[k] = String(v); }
    },
    location: { hash: initialHash },
    history: {
      pushState(_s, _t, url) {
        historyStack.splice(historyIndex + 1);
        historyStack.push(url);
        historyIndex = historyStack.length - 1;
        sandbox.location.hash = url;
      },
      replaceState(_s, _t, url) {
        historyStack[historyIndex] = url;
        sandbox.location.hash = url;
      }
    },
    document: {
      title: 'Поём вместе · Новогоднее караоке',
      documentElement: { lang: 'ru', dir: 'ltr' },
      body: makeElement('body'),
      querySelector: sel => getEl(sel),
      querySelectorAll: () => [],
      createElement: tag => makeElement(tag),
      createTreeWalker: () => ({ nextNode: () => null })
    },
    window: {
      listeners: {},
      addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); },
      open() {}
    },
    NodeFilter: { SHOW_TEXT: 4 },
    setTimeout: () => 1,
    clearTimeout: () => {}
  };

  sandbox.back = () => {
    if (historyIndex > 0) {
      historyIndex--;
      sandbox.location.hash = historyStack[historyIndex];
      for (const fn of sandbox.window.listeners.popstate || []) fn();
    }
  };
  sandbox.forward = () => {
    if (historyIndex < historyStack.length - 1) {
      historyIndex++;
      sandbox.location.hash = historyStack[historyIndex];
      for (const fn of sandbox.window.listeners.popstate || []) fn();
    }
  };

  const exportTail = `
    ;globalThis.__TEST = {
      SONGS, ROCK_GROUPS, BARD_GROUPS, EN_ROCK_GROUPS, POP_GROUPS, JAZZ_GROUPS, EN_POP_GROUPS, COLLECTION_IDS,
      ruPlural, uiText, sanitizeFavorites, sanitizeQueue, readList, parseRoute,
      chooseRock, changeCategory, isYoutubeSong, isTranslatedGroup, performerGroups,
      getState: () => ({ category, rockGroup, collectionOnly, kind, visibleCount: visible.length, randomCount: randomPool.length, favorites: [...favorites], queue: [...queue], title: document.title })
    };
  `;
  vm.runInNewContext(songsCode + '\n' + i18nCode + '\n' + appCode + exportTail, sandbox);
  return { sandbox, api: sandbox.__TEST, getEl };
}

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log('PASS:', name);
}

const { sandbox, api, getEl } = createAppSandbox();

// 1. Catalog preservation & reachability
test('Catalog preserves all 1,758 songs, IDs, categories, and reachability', () => {
  assert.strictEqual(api.SONGS.length, 1758);
  assert.strictEqual(JSON.stringify(api.SONGS), JSON.stringify(catalogJson));
  const ids = new Set(api.SONGS.map(s => s.id));
  assert.strictEqual(ids.size, 1758);

  const expectedCounts = { newyear: 154, bards: 174, cartoons: 66, films: 79, rurock: 412, enrock: 329, rupop: 234, enpop: 132, jazz: 28, hebrew: 186 };
  for (const [cat, count] of Object.entries(expectedCounts)) {
    assert.strictEqual(api.SONGS.filter(s => s.categories.includes(cat)).length, count, `Mismatch in ${cat}`);
  }
});

// 2. Russian declensions (BUG-07)
test('Russian pluralization handles 1, 2-4, 5-20, 21, 22-24, 154 accurately', () => {
  const cases = [
    [0, 'подразделов', 'ПОДРАЗДЕЛОВ', 'караоке-записей'],
    [1, 'подраздел', 'ПОДРАЗДЕЛ', 'караоке-запись'],
    [2, 'подраздела', 'ПОДРАЗДЕЛА', 'караоке-записи'],
    [3, 'подраздела', 'ПОДРАЗДЕЛА', 'караоке-записи'],
    [4, 'подраздела', 'ПОДРАЗДЕЛА', 'караоке-записи'],
    [5, 'подразделов', 'ПОДРАЗДЕЛОВ', 'караоке-записей'],
    [11, 'подразделов', 'ПОДРАЗДЕЛОВ', 'караоке-записей'],
    [14, 'подразделов', 'ПОДРАЗДЕЛОВ', 'караоке-записей'],
    [20, 'подразделов', 'ПОДРАЗДЕЛОВ', 'караоке-записей'],
    [21, 'подраздел', 'ПОДРАЗДЕЛ', 'караоке-запись'],
    [22, 'подраздела', 'ПОДРАЗДЕЛА', 'караоке-записи'],
    [24, 'подраздела', 'ПОДРАЗДЕЛА', 'караоке-записи'],
    [25, 'подразделов', 'ПОДРАЗДЕЛОВ', 'караоке-записей'],
    [154, 'подраздела', 'ПОДРАЗДЕЛА', 'караоке-записи']
  ];
  for (const [n, low, up, rec] of cases) {
    assert.strictEqual(api.ruPlural(n, 'подраздел', 'подраздела', 'подразделов'), low, `low n=${n}`);
    assert.strictEqual(api.ruPlural(n, 'ПОДРАЗДЕЛ', 'ПОДРАЗДЕЛА', 'ПОДРАЗДЕЛОВ'), up, `up n=${n}`);
    assert.strictEqual(api.uiText(`${n} подразделов`, 'ru'), `${n} ${low}`);
    assert.strictEqual(api.uiText(`${n} ${low}`, 'he'), `${n} מדורים`);
    assert.strictEqual(api.uiText(`${n} караоке-записей в категории`, 'ru'), `${n} ${rec} в категории`);
    assert.strictEqual(api.uiText(`${n} ${rec} в категории`, 'he'), `${n} הקלטות קריוקי בקטגוריה`);
  }
});

// 3. Route parsing & #favorites/collection (BUG-03 & BUG-08)
test('Route parsing handles empty hash, subgroups, collections, and #favorites/collection', () => {
  assert.deepEqual(api.parseRoute(''), { category: 'newyear', rockGroup: '', collectionOnly: false, hash: '#newyear' });
  assert.deepEqual(api.parseRoute('#rurock/kino'), { category: 'rurock', rockGroup: 'kino', collectionOnly: false, hash: '#rurock/kino' });
  assert.deepEqual(api.parseRoute('#newyear/collection'), { category: 'newyear', rockGroup: '', collectionOnly: true, hash: '#newyear/collection' });
  assert.deepEqual(api.parseRoute('#favorites/collection'), { category: 'favorites', rockGroup: '', collectionOnly: false, hash: '#favorites' });
  assert.deepEqual(api.parseRoute('#unknown/foo'), { category: 'newyear', rockGroup: '', collectionOnly: false, hash: '#newyear' });
});

// 4. Browser history Back/Forward & search preservation (BUG-02 & BUG-03)
test('Navigation preserves search when drilling into artist and restores states via Back/Forward', () => {
  const navEnv = createAppSandbox('');
  assert.strictEqual(navEnv.api.getState().category, 'newyear');

  // Switch to rurock: randomPool should cover all 412 songs on category overview (BUG-11)
  navEnv.api.changeCategory('rurock');
  assert.strictEqual(navEnv.sandbox.location.hash, '#rurock');
  assert.strictEqual(navEnv.api.getState().randomCount, 412);

  // Enter search query on rurock overview, then open Kino (BUG-02)
  navEnv.getEl('#search').value = 'Группа крови';
  navEnv.api.chooseRock('kino');
  assert.strictEqual(navEnv.sandbox.location.hash, '#rurock/kino');
  assert.strictEqual(navEnv.getEl('#search').value, 'Группа крови');
  assert.strictEqual(navEnv.api.getState().visibleCount, 2);

  // Navigate to newyear collection
  navEnv.api.changeCategory('newyear', true);
  assert.strictEqual(navEnv.sandbox.location.hash, '#newyear/collection');
  assert.strictEqual(navEnv.getEl('#search').value, '');
  assert.strictEqual(navEnv.api.getState().collectionOnly, true);

  // Back -> #rurock/kino -> Back -> #rurock -> Back -> '' (newyear) -> Forward -> #rurock
  navEnv.sandbox.back();
  assert.strictEqual(navEnv.api.getState().category, 'rurock');
  assert.strictEqual(navEnv.api.getState().rockGroup, 'kino');
  navEnv.sandbox.back();
  assert.strictEqual(navEnv.api.getState().category, 'rurock');
  assert.strictEqual(navEnv.api.getState().rockGroup, '');
  navEnv.sandbox.back();
  assert.strictEqual(navEnv.api.getState().category, 'newyear');
  navEnv.sandbox.forward();
  assert.strictEqual(navEnv.api.getState().category, 'rurock');
});

// 5. localStorage corruption resilience & valid entry preservation (Item 10)
test('localStorage sanitization survives corrupted JSON/types and preserves valid favorites & queue items', () => {
  for (const bad of ['{broken', '123', '{}', '"str"', 'null', 'true']) {
    const env = createAppSandbox('', { 'karaoke-favorites': bad, 'karaoke-queue': bad, 'karaoke-ui-language': bad });
    assert.deepEqual(env.api.getState().favorites, []);
    assert.deepEqual(env.api.getState().queue, []);
  }
  const mixedEnv = createAppSandbox('#favorites/collection', {
    'karaoke-favorites': JSON.stringify(['s0', null, 42, {}, 'nonexistent', 's2']),
    'karaoke-queue': JSON.stringify([null, 99, 's0', { bad: true }, { id: 's0', singer: '  Alex  ' }, { id: 's2', singer: 12345 }, { id: 'missing', singer: 'Bob' }])
  });
  const st = mixedEnv.api.getState();
  assert.deepEqual(st.favorites, ['s0', 's2']);
  assert.deepEqual(st.queue, [{ id: 's0', singer: 'Alex' }, { id: 's2', singer: '' }]);
  // Also confirms #favorites/collection opened as regular favorites showing all 2 favorited songs (BUG-08)
  assert.strictEqual(st.category, 'favorites');
  assert.strictEqual(st.collectionOnly, false);
  assert.strictEqual(st.visibleCount, 2);
  assert.strictEqual(mixedEnv.getEl('#filters').hidden, true);
});

// 6. Hebrew compound translations & original performer preservation (BUG-04 & BUG-05)
test('Hebrew UI translates compound titles/subgroups and preserves original performer names', () => {
  assert.strictEqual(api.uiText('Новогодние песни · Поём вместе', 'he'), 'שירי השנה החדשה · שרים ביחד');
  assert.strictEqual(api.uiText('Сборник хитов · Новогодние песни', 'he'), 'אוסף להיטים · שירי השנה החדשה');
  assert.strictEqual(api.uiText('Песни у костра · 25', 'he'), 'שירים סביב המדורה · 25');
  assert.strictEqual(api.uiText('ДЖАЗ И СВИНГ · 3 ПОДРАЗДЕЛА', 'he'), 'ג׳אז וסווינג · 3 מדורים');
  assert.ok(api.uiText('Александр Зацепин — песни из кино', 'he').includes('שירים מסרטים'));

  for (const cat of ['rurock', 'bards', 'enrock', 'rupop', 'jazz', 'enpop']) {
    for (const g of api.performerGroups(cat)) {
      if (!api.isTranslatedGroup(g.id)) {
        assert.strictEqual(api.uiText(g.title, 'he'), g.title, `Performer altered: ${g.title}`);
      }
    }
  }
});

// 7. Source classification (BUG-09) & asset versioning (BUG-12)
test('Source helper matches actual YouTube vs Karaopa2 songs and all local assets share consistent version', () => {
  const yt = api.SONGS.filter(api.isYoutubeSong);
  const k2 = api.SONGS.filter(s => !api.isYoutubeSong(s));
  assert.strictEqual(yt.length, 457);
  assert.strictEqual(k2.length, 1301);

  const localRefs = [...indexHtml.matchAll(/(?:href|src)="((?:style\.css|songs\.js|i18n\.js|app\.js)[^"]*)"/g)].map(m => m[1]);
  assert.strictEqual(localRefs.length, 4);
  const versions = new Set(localRefs.map(r => r.split('?v=')[1]));
  assert.strictEqual(versions.size, 1);
  assert.ok([...versions][0] && [...versions][0].length > 0);
});

console.log(`\nALL ${passed} AUTOMATED CHECKS PASSED.`);
