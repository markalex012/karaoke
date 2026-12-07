# TEST REPORT — Phase 1: Bug Fixes

- **Project:** Karaoke (`Поём вместе / שרים ביחד`, Project 014)
- **Branch:** `phase-1-bug-fixes` (based on `main` @ `a6de119bcdbbed24b0e825ebc01d529b122f5d77`)
- **Date:** 2026-12-07
- **Scope:** Phase 1 Bug Fixes (`BUG-02`..`BUG-12`, `localStorage` sanitization, and `BUG-01` external link diagnostics + YouTube fallback access)

---

## 1. Automated Verification Suite (`node tests/verify-phase1.js`)

Executed `node tests/verify-phase1.js` — **7 / 7 checks PASSED**:

| Check | Coverage | Result |
|---|---|---|
| **Catalog Integrity** | Confirms all `1,758` songs, unique IDs, byte-for-byte parity with `catalog.json`, and all 10 category totals (`154, 174, 66, 79, 412, 329, 234, 132, 28, 186`) remain intact. | **PASS** |
| **Russian Declensions (`BUG-07`)** | Verifies `ruPlural` and `uiText` across `0, 1, 2, 3, 4, 5, 11, 14, 20, 21, 22, 24, 25, 154` for lowercase (`подраздел / подраздела / подразделов`), uppercase (`ПОДРАЗДЕЛ / ПОДРАЗДЕЛА / ПОДРАЗДЕЛОВ`), and category counters (`караоке-запись / караоке-записи / караоке-записей`), plus `ru ↔ he` round-trips. | **PASS** |
| **Route Parsing (`BUG-03`, `BUG-08`)** | Verifies `""`, `#rurock/kino`, `#newyear/collection`, `#unknown/foo`, and `#favorites/collection` (normalized to `#favorites` with `collectionOnly: false`). | **PASS** |
| **History & Search Preservation (`BUG-02`, `BUG-03`, `BUG-11`)** | Verifies `randomPool = 412` on `#rurock` overview, search query `"Группа крови"` preserved when drilling into `#rurock/kino` (`49 → 2` songs), and multi-step `history.back()` / `history.forward()` state restoration. | **PASS** |
| **`localStorage` Sanitization (Item 10)** | Survives malformed JSON (`"{broken"`) and wrong types (`123`, `{}`, `"str"`, `null`, `true`) without throwing (previously threw `TypeError`), while preserving valid favorite IDs and valid `{ id, singer }` queue objects from partially corrupted arrays. | **PASS** |
| **Hebrew Translations (`BUG-04`, `BUG-05`)** | Confirms full Hebrew translation of compound titles (`אוסף להיטים · שירי השנה החדשה`, `שירי השנה החדשה · שרים ביחד`), thematic subgroups (`שירים סביב המדורה · 25`, `Александр Зацепин — שירים מסרטים`), and 100% preservation of non-thematic performer names across all 6 grouped categories. | **PASS** |
| **Sources & Asset Versioning (`BUG-09`, `BUG-12`)** | Verifies `isYoutubeSong` (`457` YouTube vs `1,301` Karaopa2 songs) and confirms all 4 local assets in `index.html` (`style.css`, `songs.js`, `i18n.js`, `app.js`) share `?v=phase1-1`. | **PASS** |

---

## 2. Before vs. After Browser Verification (`http://127.0.0.1:8765/`)

All scenarios below were reproduced prior to editing and verified in the live Chromium webview browser after applying Phase 1 fixes:

| Item | Before (Reproduced) | After (Verified in Browser) | Status |
|---|---|---|---|
| **BUG-02 (Search)** | Typing `Группа крови` on `#rurock` and clicking `Кино` cleared `#search` (`""`) and displayed all 49 songs. | `#result-count` shows `1 подраздел`; clicking `Кино` opens `#rurock/kino` with `#search = "Группа крови"` and displays `Караоке-записей: 2`. | **PASS** |
| **BUG-03 (History & Direct Links)** | `history.replaceState` prevented Browser Back/Forward from navigating across categories/performers; returning to `""` failed. | Navigating `#bards → #bards/campfire → #favorites`, pressing Back ×2 restored `#bards/campfire` then `#bards`, Forward restored `#bards/campfire`; direct links `#newyear/collection`, `#bards/campfire`, `#favorites/collection` open expected screens. | **PASS** |
| **BUG-04 & BUG-05 (Hebrew i18n)** | `#newyear/collection` in Hebrew showed `"אוסף להיטים · Новогодние песни"` and `document.title` `"Новогодние песни · שרים ביחד"`; sidebar subnav kept `"Песни у костра · 11"` in Russian. | `<h2>` shows `"אוסף להיטים · שירי השנה החדשה"`, `document.title` shows `"אוסף להיטים · שירי השנה החדשה · שרים ביחד"`, subnav shows `"שירים סביב המדורה · 11"` and `"Александр Зацепин — שירים מסרטים · 9"`; original song/artist/film names preserved. | **PASS** |
| **BUG-06 (RTL Bidi & Quotes)** | Queue titles jumped to far-left away from `.1`/`.2`; film subtitle rendered mirrored quotes and swapped artist/film order (`סרט Жанна Агузарова · Карьера Димы Горина»`); `«YouTube»` in Hebrew hint mirrored guillemets. | Queue titles, singer/artist (`Alex · Кино`), and actions align cohesively on the right next to `.1`/`.2`; film subtitle renders `סרט «Карьера Димы Горина» · Жанна Агузарова`; `«YouTube»` renders clean inward guillemets. | **PASS** |
| **BUG-07 (Russian Declensions)** | `#jazz` hero showed `"3 ПОДРАЗДЕЛОВ"`; `#newyear` showed `"154 караоке-записей"`; `1` and `21` showed `"подразделов"`. | `#jazz` shows `"ДЖАЗ И СВИНГ · 3 ПОДРАЗДЕЛА"`, `#newyear` shows `"154 караоке-записи в категории"`, `#rurock` search shows `"1 подраздел"` / `"0 подразделов"`. | **PASS** |
| **BUG-08 (Favorites)** | `#favorites` showed New Year kind filter pills; `#favorites/collection` hid all favorites with no toggle to exit. | `#filters` is hidden on `#favorites`; opening `#favorites/collection` normalizes to `#favorites` and displays all favorited songs. | **PASS** |
| **BUG-09 (Actual Sources)** | Non-Hebrew YouTube songs (`#rurock/krematoriy`) displayed `"YouTube ↗"` instead of `"Поиск ↗"` and attributed footer/hint to `Караопа2`. | `#rurock/krematoriy` cards show `"Поиск ↗"`, YouTube hint, and `"Источник каталога: YouTube ↗"`; mixed `#rurock` shows `"Источники каталога: Караопа2 ↗ · YouTube ↗"`; queue items include fallback `YouTube ↗` / `Поиск ↗` link. | **PASS** |
| **BUG-10 (Mobile & Overflow)** | `.year` (`ПОЁМ ВМЕСТЕ`) clipped off right edge on `390×844` and `768×1024`; queue required scrolling ~19,700px on mobile. | `.year` sits completely inside `.hero` across `390×844`, `768×1024`, and `1440×900` in both `ru` and `he`; zero horizontal overflow; floating `#queue-jump` (`♫ Очередь вечера`) scrolls directly to `#queue-panel` and `↑ К каталогу` returns to catalog. | **PASS** |
| **BUG-11 (Random Button)** | `#random` was disabled on all 6 grouped category screens and lacked disabled CSS styling. | `#random` is active across all 412 songs on `#rurock` (respecting active search filter), and disables with muted styling (`opacity: 0.48`, `cursor: not-allowed`) when `0` songs match (`zzzzzzzz`). | **PASS** |
| **Item 10 (`localStorage`)** | Non-array JSON (`123`, `{}`) or `null` items in `localStorage` crashed startup (`TypeError`). | Verified via `tests/verify-phase1.js` (all corrupted inputs handled safely while preserving valid entries); live browser `location.reload()` confirmed persistence of favorites (`2`) and queue (`2`) with `0` console errors. | **PASS** |
| **BUG-12 (Asset Versions)** | `songs.js` lacked `?v=...` query string. | All 4 local assets (`style.css`, `songs.js`, `i18n.js`, `app.js`) load with `?v=phase1-1` (HTTP `200`). | **PASS** |

---

## 3. External `karaopa2.ru` Link Diagnostics (`BUG-01`)

Tested **14 sample `karaopa2.ru` song URLs** across all 9 categories containing Karaopa2 items (`newyear`, `bards`, `cartoons`, `films`, `rurock`, `enrock`, `rupop`, `enpop`, `jazz`) via direct HTTPS head/redirect inspection:

- **Confirmed external site errors (HTTP 4xx/5xx/DNS):** `0 / 14`
- **Network timeouts over direct HTTPS:** `0 / 14` (`472–670 ms` response time)
- **Observed HTTP behavior:** `14 / 14` URLs return **`HTTP 301 Moved Permanently`** from `https://karaopa2.ru/karaoke/...` to `https://karaopa2.com/karaoke/...`, where `karaopa2.com` returns **`HTTP 200 OK`** (`text/html; charset=UTF-8`) with the expected song karaoke `<title>`.
- **Verification browser restriction:** The Phase 0 browser block/timeout was caused by the automated verification browser's cross-origin redirect restriction (`karaopa2.ru` → `karaopa2.com`), not by dead target pages.
- **Fallback mitigation applied:** Every song row and every **Evening Queue** item now provides an explicit one-click YouTube karaoke fallback search link (`YouTube ↗` for Karaopa2 songs, `Поиск ↗` / `חיפוש ↗` for direct YouTube songs). Mass URL migration (`karaopa2.ru` → `karaopa2.com` or YouTube) is deferred pending separate owner approval.

---

## 4. Remaining Known Limitations (Deferred by Agreed Scope)

1. **Browser Sandbox Note during Testing:** Direct `page.evaluate` injection of corrupted `localStorage` strings is disallowed by the built-in `webview_browser` security sandbox; corrupted `localStorage` payloads were therefore verified deterministically in Node VM (`tests/verify-phase1.js`), while normal `localStorage` persistence across `location.reload()` was verified in the live browser.
2. **Deferred to Subsequent Phases (Out of Phase 1 Scope):**
   - English (`en`) UI localization (currently Russian `ru` and Hebrew `he` per Phase 1 scope).
   - Optional embedded YouTube IFrame Player modal, Dark Theme, and Smart TV / 10-foot fullscreen mode.
   - Deduplication of `catalog.json` vs. `songs.js` and modular refactoring.
   - Mass domain update or replacement of `karaopa2.ru` links (pending separate owner decision).
