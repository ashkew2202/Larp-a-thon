# LiveLarper Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A browser-playable Phaser game where you play the user's BITS Pilani week, keeping six life "plates" spinning, with Larp Juice multitasking and a real Gemini AI tutor.

**Architecture:** Static site (no build step) served by Vercel: `index.html` loads Phaser from a pinned CDN and ES-module game code from `src/`. All game rules live in pure, framework-free modules under `src/logic/` (unit-tested with `node --test`); Phaser scenes only draw and route input. Activities are DOM overlays (`src/activities/`) that resolve a Promise with a gain. One Vercel serverless function `api/tutor.js` calls Gemini; the browser falls back to bundled content when it fails.

**Tech Stack:** Phaser 3.80.1 (CDN), vanilla ES modules, Node 20+ `node:test`, Vercel serverless (Node), `@google/genai` (Interactions API), model `gemini-3.5-flash-lite`.

**Spec:** `docs/superpowers/specs/2026-12-22-juggling-life-design.md`

## Global Constraints

- Game name everywhere: **LiveLarper**.
- No official BITS crest, no HP logo, no real energy-drink brand; the can says "LARP JUICE".
- Gemini key only in env var `GEMINI_API_KEY` on the server; model from `GEMINI_MODEL`, default `gemini-3.5-flash-lite`. Never shipped to the browser.
- Prompt ≤ 300 chars; tutor client timeout 8 s; max 20 tutor calls per page session.
- One day = 8:00 AM → 2:00 AM (1080 game minutes) in 60 real seconds; week = Mon–Fri (5 days).
- Plates 0–100, start 70; warning < 25; crash at 0 → stress +25, plate reset to 30; stress 100 = burnout.
- Deadline met if plate ≥ 50 at deadline time.
- Larp Juice: max 3 linked plates; 10 real seconds; ×2 walk speed and gains; game clock ×0.5 while active.
- Player drawn taller than NPCs (NPC height ≈ 0.8 × player); glasses, headphones, zip jacket with "BITS" text, black laptop.
- Clock Tower is the largest building, centre of map, also on title screen.
- Junior's club chat lines are gender-neutral.
- Tests: `npm test` runs `node --test tests/`.

## Review Focus

1. Tutor returns malformed JSON / missing fields / non-200 → client must use fallback, never hang or throw into the game loop. (Task 7 tests `validateTutorResponse`.)
2. Opening an activity while one is already open (e.g. phone rings mid-quiz) → interruption is queued, not stacked. (Task 6 test `overlay rejects second open`.)
3. Plate values must clamp to [0,100] even with ×2 juice gains and linked-plate fills. (Task 1 test.)
4. Drinking juice when meter < 100, or a 4th link → ignored / "MAX 3", no state corruption. (Task 2 tests.)
5. Time keeps passing during activities, but a crash during an activity must still apply stress and end the run if stress hits 100 (activity closes). (Task 1 + Task 8 manual check.)

---

## File Structure

```
index.html              page shell, loads Phaser CDN + src/main.js, overlay root
styles.css              overlay/activity styling
package.json            type: module, test script, @google/genai dependency
vercel.json             (only if needed) function config
api/tutor.js            Vercel function: POST {topic, prompt} -> tutor JSON
api/tutorCore.js        pure: buildTutorRequest, validateTutorResponse (testable)
src/main.js             Phaser game config, scene list
src/config.js           all tuning constants (values from Global Constraints)
src/logic/clock.js      game time <-> day/hour, formatting
src/logic/plates.js     plate state, decay, gains, crashes, stress
src/logic/juice.js      Larp Juice meter, activation, links, crash
src/logic/deadlines.js  schedule + evaluation
src/logic/score.js      final score + week summary
src/logic/game.js       createGame(), tick(game, realDtSec) composing the above
src/logic/tutorFallback.js  scorePrompt heuristic + pick fallback content
src/content/topics.js   academics topics with fallback tiers + quizzes
src/content/dialogue.js relatives' questions/replies, interruption lines
src/content/club.js     mail templates/phrases, junior replies
src/content/anc.js      ANC menu items
src/art/textures.js     procedural textures: player, monster, NPC, laptop, can, buildings, Clock Tower
src/scenes/TitleScene.js
src/scenes/CampusScene.js   map, movement, interaction, juice visuals, interruptions
src/scenes/HudScene.js      plate bars, stress, clock, juice can
src/scenes/EndScene.js
src/activities/overlay.js   openActivity(name, ctx) -> Promise<{gain:number}>
src/activities/{academics,dev,club,family,fun,sleep}.js
tests/*.test.js
README.md
```

---

### Task 1: Project scaffold + clock + plates core

**Files:**
- Create: `package.json`, `src/config.js`, `src/logic/clock.js`, `src/logic/plates.js`
- Test: `tests/clock.test.js`, `tests/plates.test.js`

**Interfaces:**
- Produces:
  - `config.js` exports `PLATES = ['academics','dev','club','family','fun','sleep']`, `DECAY_PER_GAME_HOUR = {academics:6, dev:5, club:3, family:4, fun:5, sleep:7}`, `DAY_GAME_MINUTES = 1080`, `DAY_REAL_SECONDS = 60`, `DAYS = 5`, `START_LEVEL = 70`, `WARN = 25`, `CRASH_STRESS = 25`, `CRASH_RESET = 30`, `FUN_LOW_DECAY_MULT = 1.5`, `SLEEP_LOW_SPEED_MULT = 0.7`.
  - `clock.js`: `gameMinutesPerRealSecond(): number` (=18); `toDayTime(totalMin): {day:0..4, hour:number, minute:number, label:string}` where day 0 = Mon, minute 0 of a day = 8:00 AM, label like `"Mon 8:00 AM"`; `isWeekOver(totalMin): boolean` (≥ 5×1080).
  - `plates.js`: `createPlates(): Record<plate, number>`; `decayPlates(plates, gameMin, {funLow:boolean}) -> string[]` (mutates, returns names that crashed); `addGain(plates, name, amount)` clamps to [0,100]; `applyCrashes(state, crashed)` where `state = {plates, stress}` → stress += 25 per crash (cap 100), plate = 30; `isRed(v) = v < 25`; `redCount(plates)`.

- [ ] **Step 1:** `npm init -y`, set `"type":"module"`, `"scripts":{"test":"node --test tests/"}`; add `.gitignore` with `node_modules` and `.vercel`.
- [ ] **Step 2: Write failing tests**
  - `toDayTime(0).label === 'Mon 8:00 AM'`; `toDayTime(1079).day === 0`; `toDayTime(1080).label === 'Tue 8:00 AM'`; `toDayTime(16*60).label === 'Mon 12:00 AM'`; `isWeekOver(5400) === true`.
  - `createPlates()` all 70; `decayPlates` with 60 game min lowers sleep by 7; with `funLow:true` lowers academics by 9 and fun by 5 (fun itself not multiplied); a plate at 1 decayed past 0 is returned as crashed; `addGain(p,'dev',500)` → 100; `addGain(p,'dev',-500)` → 0; `applyCrashes({plates,stress:90},['dev','club'])` → stress 100, both plates 30.
- [ ] **Step 3:** Run `npm test` → FAIL (modules missing).
- [ ] **Step 4:** Implement the three modules.
- [ ] **Step 5:** Run `npm test` → PASS.
- [ ] **Step 6:** Commit `feat: clock and plate core logic`.

### Task 2: Larp Juice logic

**Files:** Create `src/logic/juice.js`; extend `src/config.js`; Test `tests/juice.test.js`

**Interfaces:**
- Consumes: `redCount` from plates.js.
- Produces: config `JUICE_FILL_PER_GAME_MIN = 100/1080`, `JUICE_PANIC_MULT = 3`, `JUICE_FUN_BONUS = 15`, `JUICE_DURATION_S = 10`, `JUICE_LINK_FILL_PER_S = 8`, `JUICE_MAX_LINKS = 3`, `JUICE_CRASH_SLEEP = 20`, `JUICE_CRASH_SLOW_S = 4`, `JUICE_CRASH_SPEED_MULT = 0.5`.
  `juice.js`: `createJuice() -> {meter:0, active:false, remaining:0, links:[], crashRemaining:0}`; `fillJuice(j, gameMin, redPlates:number)`; `bonusJuice(j, amt)`; `drink(j) -> boolean` (only if meter ≥ 100 and not active; sets active, remaining=10, meter=0); `link(j, plate) -> 'ok'|'max'|'dup'|'inactive'`; `tickJuice(j, realDt, plates) -> {ended:boolean}` (while active: each linked plate += 8×dt via addGain; on end: links cleared, plates.sleep −20, crashRemaining = 4); `speedMult(j, sleepLow)`; `gainMult(j)` (2 if active else 1); `timeScale(j)` (0.5 if active else 1).

- [ ] **Step 1: Failing tests:** meter fills 100 over 1080 game min with 0 red, over 360 with 3 red; `drink` false at 99, true at 100; 4th `link` returns `'max'`, duplicate returns `'dup'`; after `tickJuice` 1 s with 2 links each linked plate +8; after 10 s total `ended` true, links empty, sleep −20, `speedMult` 0.5 until crash time passes; `speedMult` 2 when active; meter never > 100.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat: Larp Juice logic`.

### Task 3: Deadlines, score, and game composition

**Files:** Create `src/logic/deadlines.js`, `src/logic/score.js`, `src/logic/game.js`; Test `tests/game.test.js`

**Interfaces:**
- Produces:
  - `DEADLINES = [{id:'quiz', plate:'academics', day:2, minute:600, label:'Thermo quiz'}, {id:'fest', plate:'club', day:3, minute:720, label:'Fest prep'}, {id:'demo', plate:'dev', day:4, minute:540, label:'Project demo'}, {id:'midsem', plate:'academics', day:4, minute:900, label:'Midsem'}]` (minute = minutes after 8:00 AM).
  - `checkDeadlines(game) -> Array<{id,met:boolean}>` — evaluates each deadline once when `game.time` passes it; missed adds stress 15.
  - `score(game) -> {total, met, missed, avgPlate, stress}` with `total = met*100 + round(avgPlate) - stress`.
  - `game.js`: `createGame() -> {time:0, plates, stress:0, juice, deadlines:{}, over:null|'burnout'|'week', events:[]}`; `tick(game, realDt) -> void` advances `time += realDt*18*timeScale(juice)`, decays, applies crashes, fills/ticks juice, checks deadlines, sets `over`; pushes `{type:'crash'|'deadline'|'juiceEnd', ...}` into `game.events` for scenes to consume.
- [ ] **Step 1: Failing tests:** ticking 60 real s advances to Tue 8:00 AM; ticking past Wed 6:00 PM with academics 60 records quiz met, with 40 records missed and stress +15; stress ≥ 100 sets `over='burnout'`; reaching 5400 sets `over='week'`; `score` formula on a fixed state; juice active halves time advance.
- [ ] **Step 2:** `npm test` → FAIL. **Step 3:** Implement. **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat: deadlines, scoring, game tick`.

### Task 4: Art, title screen, campus map, movement, HUD

**Files:** Create `index.html`, `styles.css`, `src/main.js`, `src/art/textures.js`, `src/scenes/TitleScene.js`, `src/scenes/CampusScene.js`, `src/scenes/HudScene.js`, `src/scenes/EndScene.js`

**Interfaces:**
- Consumes: `createGame`, `tick`, `score`, `toDayTime`, `PLATES`, juice helpers.
- Produces: `makeTextures(scene)` registers keys `player`, `monster`, `npc`, `laptop`, `can`, `clocktower`, `bld_library`, `bld_club`, `bld_bhawan`, `bld_anc`, `bld_lab`. `CampusScene` holds `this.game` (logic state) and exposes `this.registry.set('game', game)` for HUD; emits `'interact'` with plate name when E pressed in a location zone.
- Rules: canvas 1280×720; map is one screen (no scrolling needed) with Clock Tower centre (largest, cream/sandstone, clock face showing `toDayTime` hour hand), Library top-left, Club room top-right, Bhawan left, ANC right, Lab bottom-left; WASD/arrows walk at 220 px/s × `speedMult`; "Press E" label when inside a building zone; player sprite ≈ 64 px tall, NPCs ≈ 51 px wandering; head-bob tween while idle. Player texture: light skin, black glasses, headphone band, zip jacket with "BITS" text. HUD top bar: six labelled bars (red + shake < 25), stress bar, clock label, juice can that fills. Title: Clock Tower backdrop, "LiveLarper" title, one-line pitch, "Press Space". End scene: burnout or week-complete, score breakdown, deadlines list, "Space to replay".
- [ ] **Step 1:** Build files. Run local server `npx serve .` (or `npx vercel dev`) and open in the browser pane.
- [ ] **Step 2: Verify manually:** title shows Clock Tower + LiveLarper; Space → campus; player walks, is taller than NPCs; HUD bars decay; a plate hitting 0 shakes and stress jumps; letting the week run (temporarily set `DAY_REAL_SECONDS=5`) reaches End scene with a score. Console has no errors.
- [ ] **Step 3:** Commit `feat: campus map, player, HUD, title and end screens`.

### Task 5: Larp Juice in the scene

**Files:** Modify `src/scenes/CampusScene.js`, `src/scenes/HudScene.js`

**Interfaces:** Consumes `drink`, `link`, `tickJuice` results via `game.events`.
- Q or clicking the can → `drink`; on success: player texture swaps to `monster` (green, three arms, still glasses + headphones), screen-edge green glow, "crack-fizz" text pop. While active, clicking a building or a HUD bar calls `link(plate)`; draw a glowing green line from player to that building, updated each frame; `'max'` shows a "🧠 MAX 3" flash. On `juiceEnd`: lines snap (fade), texture back to player, slump tint for crash duration.
- [ ] **Step 1:** Implement. Set juice meter to 100 with a debug key `J` (only when URL has `?debug`).
- [ ] **Step 2: Verify manually:** drink → monster + speed; 3 links fill plates on their own; 4th shows MAX 3; after 10 s lines snap, sleep drops, player slows ~4 s.
- [ ] **Step 3:** Commit `feat: Larp Juice visuals and multitasking`.

### Task 6: Activity overlay + Dev, Sleep, Fun activities

**Files:** Create `src/activities/overlay.js`, `dev.js`, `sleep.js`, `fun.js`, `src/content/anc.js`; Test `tests/overlay.test.js`; Modify `CampusScene.js`

**Interfaces:**
- Produces: `openActivity(name, ctx) -> Promise<{gain:number}>` — mounts into `#overlay`, rejects (returns `null`) if one is already open; `isActivityOpen()`; each activity module exports `run(root: HTMLElement, ctx) -> Promise<{gain:number}>`. `ctx = {gainMult, sleepLow:boolean}`. Campus calls `addGain(plates, name, gain*gainMult)` on resolve. Game time keeps ticking while open; if `game.over` becomes set, overlay closes with gain 0.
- Gains: Dev = 6 per bug squashed (≈ 8 bugs over 5 s, bugs move faster if sleepLow); Sleep = 35 on success, 0 on any key/click during 4 s; Fun = 30 if correct item clicked within 3 s, else 10; Fun completion also calls `bonusJuice(15)`.
- [ ] **Step 1: Failing test (`overlay.test.js`, using a minimal fake DOM object):** second `openActivity` while one is pending returns `null`; after first resolves, `isActivityOpen()` is false.
- [ ] **Step 2:** `npm test` → FAIL. **Step 3:** Implement overlay + three activities. **Step 4:** `npm test` → PASS.
- [ ] **Step 5: Verify manually** each activity from its building; gains appear on HUD.
- [ ] **Step 6:** Commit `feat: activity overlay with dev, sleep, fun`.

### Task 7: Academics with Gemini tutor + fallback

**Files:** Create `api/tutor.js`, `api/tutorCore.js`, `src/logic/tutorFallback.js`, `src/content/topics.js`, `src/activities/academics.js`; Test `tests/tutor.test.js`

**Interfaces:**
- `tutorCore.js`: `TUTOR_SCHEMA` (JSON Schema: `explanation` string, `prompt_score` integer 0–10, `prompt_feedback` string, `questions` array of exactly 3 `{q:string, options:string[4], answer:integer 0–3}`); `buildTutorInput(topic, prompt) -> string` (instructs: student at BITS Pilani, explain ≤ 120 words at the quality the prompt deserves — a vague prompt gets a vague answer, score the prompt, write 3 MCQs answerable only from your explanation); `validateTutorResponse(obj) -> obj|null`; `sanitizePrompt(s) -> string` (trim, cut to 300).
- `api/tutor.js`: default export `async function handler(req, res)`; POST only (405 otherwise); 400 on empty prompt; calls `new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }).interactions.create({ model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite', input, generation_config:{thinking_level:'minimal'}, response_format:{type:'text', mime_type:'application/json', schema: TUTOR_SCHEMA} })`, parses `output_text`, validates; 502 with `{error}` if invalid. Keep the SDK call in one function `callGemini(input)` so it is the only place to adjust if the SDK shape differs (check `@google/genai` README at install time).
- `tutorFallback.js`: `scorePrompt(topic, prompt) -> 0..10` (+3 names the topic keyword, +2 asks simple/easy/ELI5, +2 asks example, +2 asks key points/summary/steps, +1 length > 40 chars); `fallbackFor(topic, score)` → topic tier `vague` (<4) / `okay` (4–6) / `great` (≥7) content in the same shape as the schema.
- `topics.js`: ≥ 3 topics (e.g. Thermodynamics first law, Data Structures stacks/queues, Probability Bayes) each with three tiers; vague tier omits facts needed for 2 of 3 questions.
- `academics.js`: shows topic, prompt textarea (300 max, counter), "Ask AI" → loading dots → `fetch('/api/tutor')` with `AbortController` 8 s; on any failure/invalid use fallback; enforce 20 calls/session (then fallback). Show explanation + prompt score/feedback, then quiz. `gain = round(prompt_score*3 + correct*10)` (max 60).
- [ ] **Step 1: Failing tests:** `validateTutorResponse` rejects missing `questions`, 2 questions, answer 5, non-object; accepts a good one. `sanitizePrompt('x'.repeat(400)).length === 300`. `scorePrompt('thermo','explain')` < 4; `scorePrompt('thermo','Explain thermo first law simply with an example and key points')` ≥ 7. `fallbackFor` returns valid shape for every topic/tier (run through `validateTutorResponse`).
- [ ] **Step 2:** `npm test` → FAIL. **Step 3:** `npm i @google/genai`; implement. **Step 4:** `npm test` → PASS.
- [ ] **Step 5: Verify manually** with `npx vercel dev` and a `.env.local` containing `GEMINI_API_KEY` (user sets it): good prompt → richer explanation + higher score; with server stopped → fallback appears within 8 s and the game continues.
- [ ] **Step 6:** Commit `feat: academics activity with Gemini tutor and fallback`.

### Task 8: Family + Club activities, interruptions, deadline toasts

**Files:** Create `src/activities/family.js`, `src/activities/club.js`, `src/content/dialogue.js`, `src/content/club.js`; Modify `CampusScene.js`, `HudScene.js`

**Interfaces:**
- Family: 2–3 rounds; each round a relative question + 3 replies (one good dodge 15, one okay 8, one bad 0). Club: picks `mail` or `junior` at random; mail = 4 blanks × 3 phrases, 8 s timer, right tone 10 each; junior = random outcome weights done 0.5 / almost 0.3 / seen 0.2 → gain 40 / 20 (+20 more on nudge, costs 30 game min) / 0.
- Interruptions (in CampusScene, roll every 20 real s, skipped if an activity is open — queue max 1): phone call (Accept → Family activity; Decline → family −10), "Bro quick question" toast (dev −5 unless E within 3 s), bug reopens (dev −15), friend "ANC chalein?" (Accept → Fun activity; Decline → fun −5), club spike (club −30, toast "Fest week: all hands!"). While juice active, interruptions auto-dodge with a gag line ("Sorry Mama, in a meeting!").
- Deadline events show a toast "✅ Thermo quiz met" / "❌ Project demo missed".
- [ ] **Step 1:** Implement.
- [ ] **Step 2: Verify manually:** each interruption fires (debug key `I` cycles them under `?debug`); queued call arrives after an activity closes; juice auto-dodge shows gag line; both club modes reachable.
- [ ] **Step 3:** Commit `feat: family and club activities, interruptions`.

### Task 9: Polish, deploy, README

**Files:** Create `README.md`, `vercel.json` (only if function config needed); Modify as needed.

- [ ] **Step 1:** README: what the real problem is, the two Devpost sentences (from spec), controls (WASD/arrows, E, Q, click to link), how to run locally (`npx vercel dev`, `.env.local` with `GEMINI_API_KEY`), deploy steps.
- [ ] **Step 2:** Full playthrough at real speed: no console errors; tune decay rates so a careful player can finish the week and a careless one burns out by Thursday.
- [ ] **Step 3:** `npm test` → PASS.
- [ ] **Step 4:** Commit `docs: README and tuning`; user makes repo public, imports into Vercel, sets `GEMINI_API_KEY`, deploys. Verify the live URL plays and the tutor responds.

### Task 10 (stretch): Say no / Ask a wingie
- Say no: key `N` near a building freezes that plate until next day (no decay/gain), stress +5. Ask a wingie: key `H`, chosen plate +4/s for 20 s, 1 use per day. Add to `plates.js`/`game.js` with tests mirroring Task 2.
