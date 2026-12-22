# LiveLarper — Game Design

*LARPATHON, 22 Dec 2026. Submission due 6:00 PM IST. Game name: **LiveLarper**.*

## Intent

The real problem: as a BITS Pilani student, everything needs me at once — academics, projects/dev work,
club commitments, family, fun, sleep — and while I'm on one, the others slip. How I actually handle it:
when it all piles up I drink a green energy can ("Larp Juice"), everything goes fast and I can multitask,
but never more than 3 things at once, and I pay for it afterwards.

The game must make a judge *feel* that juggling, and show those real coping moves as mechanics.

**Devpost draft:** "When my whole life piles up at BITS — academics, projects, club work, family, fun — I drink
a can and suddenly I can juggle three things at once, but never four, and I always pay for it later. LiveLarper
turns that week into a plate-spinning game where you walk campus, keep six parts of your life from
crashing, and decide when to crack open the Larp Juice."

## Goals
- Browser-playable link judges can open and play in ~5 minutes with no install.
- Clearly *my* life: BITS campus, club work, relatives' small talk, AI-assisted studying, Larp Juice.
- Every plate has a short activity that feels like the real task.
- Easy to film a 90-second demo.

## Non-goals
- No accounts, saves, leaderboards, multiplayer, mobile layout.
- No real BITS logo or official branding; no real energy-drink brand name or logo (original green can).

## Anti-goals (failure even if it "works")
- Ten half-built mini-games with no core loop. The plate loop must be solid first.
- The AI tutor breaking or hanging during judging.
- Feels like generic "student life" rather than mine.

## Constraints
- ~5 hours of build time; deadline 6:00 PM IST.
- Public GitHub repo (this one, first commit 12:01 PM today — satisfies "created after 11:45").
- Gemini API key must never reach the browser.

## Approaches considered
| Option | Trade-off | Decision |
|---|---|---|
| A. Plain JS + canvas on Vercel + serverless function | Fewest moving parts; map/animation by hand | Not chosen |
| **B. Phaser 3 on Vercel + serverless function** | Scenes, tweens, input, camera for the map out of the box; small learning cost | **Chosen by user** |
| C. GitHub Pages + Cloudflare Worker | Two deploys, two accounts | Rejected |

AI provider: **Google Gemini** (user's choice), called only from the serverless function.

## The game

### Structure
- One run = one week, **Monday → Friday**. Each in-game day runs 8:00 AM → 2:00 AM in ~60 real seconds,
  so a full run is ~5 minutes. *(builder's call on exact pacing; tune by playtest)*
- Top-down **campus map** (original art, Phaser shapes/simple sprites). Player walks with WASD/arrow keys,
  presses **E** (or Space) at a location to start its activity.

### The player character (the user himself)
- A guy, light/white skin, **black glasses**, **tall** — drawn visibly taller than every NPC (6 ft is part
  of his identity; NPCs reach about his shoulder).
- Wears a **BITS merch zipper jacket** (hoodie-style, zip line visible, simple "BITS" lettering on the back
  or chest — plain text, not the official crest).
- **Headphones on** (over-ear band visible on the head at all times).
- Carries a **black gaming laptop** (his Victus — drawn generic: dark body, keyboard glow; no HP logo). The
  laptop opens on screen during Dev and Academics activities.
- Same look carries into the Larp Juice form: the green three-armed monster still wears the glasses and
  headphones so it's clearly him.
- Idle animation: head-bob to music. *(builder's call)*

### Locations → plates
| Location | Plate | Notes |
|---|---|---|
| Library | 🎓 Academics | Quizzes / midsem deadlines |
| Room desk / lab | 💻 Projects & Dev | Bugs re-open finished work |
| Club room | 🎭 Club | Decays slowly, then **spikes** (urgent asks, fest week) |
| Phone (anywhere) | 👨‍👩‍👧 Family | Relatives call wherever you are |
| ANC | 🎮 Fun | Low Fun makes all other plates decay faster |
| Your Bhawan | 😴 Sleep | Low Sleep makes you walk slower and activities harder |

**The BITS Clock Tower must be visibly in the picture** (user requirement):
- It stands at the centre of the campus map as the hub, drawn tall and recognisable (tall tower, clock face
  near the top, sandstone/cream colour), larger than the other buildings.
- It appears on the **title screen** behind the LiveLarper logo.
- Its clock face shows the live in-game time on the map. *(builder's call; HUD clock also stays)*

Builder may add a few more named buildings.

### Plates
- Each plate has a level 0–100 that decays over time (per-plate rate). HUD shows all six as bars with a
  wobble/red warning under 25.
- **Crash:** a plate hitting 0 adds a big chunk of **Stress** (~25) and resets that plate to ~30.
- **Stress** 0–100 on the HUD; reaching 100 = burnout, run over.
- **Deadlines** are scheduled events (e.g. Academics quiz Wed, Club fest prep Thu, Project demo Fri, Midsem
  Fri). At the deadline time, if the plate is ≥ 50 it's "met" (+score), otherwise "missed" (+stress).
- **Win:** survive to Friday 2:00 AM. Score = deadlines met + average plate level − stress. End screen shows a
  week summary.

### Activities (one per plate; normal mode fills the plate by doing it)
1. **🎓 Academics — ask the AI, then quiz (real AI).**
   - A chat window shows the topic of the day (e.g. "Midsem tomorrow: Thermodynamics Ch. 3"). Player types a
     prompt (≤ 300 chars).
   - Serverless function sends it to Gemini, which returns JSON: `explanation`, `prompt_score` (0–10 with a
     one-line reason), and 3 multiple-choice `questions` answerable **only from that explanation**.
   - Player reads the explanation (short), answers the quiz. Plate gain = f(prompt_score, quiz correct).
   - **Fallback:** if the call fails or takes > 8 s, silently use bundled pre-written content for that topic
     (vague/okay/great tiers chosen by a keyword heuristic on the prompt). Gameplay never blocks.
2. **💻 Projects & Dev — bug squash.** A code window; bugs crawl across it for ~5 s; click to squash. Gain =
   bugs squashed.
3. **🎭 Club — one of two, chosen at random each visit:**
   - **Draft the club mail:** email with blanks (greeting, ask, deadline, sign-off); pick the right-tone phrase
     for each from 3 options under a timer. Wrong-tone picks give less gain.
   - **Ask a junior if the work is done:** WhatsApp-style chat; send the ask; junior replies at random —
     ✅ done (full gain), 😅 "almost, 10 mins" (partial; may nudge again for more time), 👀 seen, no reply
     (time wasted, no gain). Junior lines are gender-neutral (no "bhaiya/didi").
4. **👨‍👩‍👧 Family — relatives' small talk.** Phone rings anywhere on the map. Answer → dialogue: 2–3 rounds of a
   relative's question ("What's your package?", "When's the marriage?", "Why so thin?") with 3 reply choices;
   good dodges fill the plate. Decline → Family drops. Plates keep decaying during the call.
5. **🎮 Fun — ANC order.** A craving appears; a menu of items shuffles; click the matching item within ~3 s
   before friends order for you.
6. **😴 Sleep — don't touch the phone.** Screen dims; phone buzzes with tempting notifications; player must
   press nothing for 4 s. Any input fails the attempt.

Plates fill only while their activity is done; walking between locations costs game time.

### Interruptions (random events)
- Relative calls (→ Family activity or decline).
- "Bro, quick question" from a teammate (small Dev hit if ignored).
- Bug reopens: Dev plate drops suddenly.
- Friend: "ANC chalein?" — accept → teleport/short walk to ANC Fun activity; decline → small Fun hit.

### 🧃 Larp Juice (signature mechanic)
- **Meter:** a green can in the HUD that refills over time (~1 full charge per in-game day). Refills **3× faster
  while 3+ plates are red** (panic powers you up). Small top-up after a Fun activity.
- **Drink** any time it's full (key **Q** or click the can): crack-fizz sound/visual.
- **While active (~10 s real time):**
  - Player walks ~2× faster; activity gains ×2; the clock visibly slows.
  - Player turns into the **green three-armed monster**.
  - **Multitask up to 3 plates:** click any plate (on the map or HUD) to attach a glowing green line; up to
    3 lines; each linked plate **fills on its own, no activity needed**. A 4th click flashes "🧠 MAX 3".
  - Interruptions are auto-dodged with a gag line ("Sorry Mama, in a meeting!").
- **Crash when it ends:** lines snap, Sleep plate takes a hit, player moves slowly for a few seconds.
- *(stretch)* half-can partial use.
- Can design: original green can with claw scratches and "LARP JUICE". No real brand name/logo.

### Stretch moves (only if time remains)
- **Say no / cut scope:** freeze a plate for the day (no decay, no gain, small stress).
- **Ask a wingie:** a friend spins one plate for 20 s; cooldown.

## The how (decided)
- **Phaser 3**, loaded from a pinned CDN version; no build step.
- **Hosting: Vercel** — static game files + one serverless function `api/tutor.js` (Node).
- **Gemini** via Google's official Gen AI SDK for JavaScript, called only in `api/tutor.js`; key in Vercel env
  var `GEMINI_API_KEY`; model name in env var `GEMINI_MODEL` with a current fast "flash" model as default
  (verify the current model id against Google's docs at build time). Request JSON output with a response schema.
- Activities are **HTML/DOM overlays** above the Phaser canvas (typing, chat, quiz, email are easier in HTML);
  Phaser handles map, movement, plates, Larp Juice visuals. *(builder's call, recommended)*
- Cost guard: prompt ≤ 300 chars, short response, simple per-session call cap (e.g. 20).

## Left to the builder
- Exact decay rates, pacing, deadline schedule, score formula — tune by playtesting.
- Art style (simple shapes/emoji/pixel), map layout, sound (optional).
- Content: topics + fallback explanations/quizzes, relative dialogue lines, club mail phrases, junior replies,
  ANC menu. Keep it BITS-flavoured; user can add local slang/inside jokes later.

## Build order (to protect the deadline)
1. Map + movement + six decaying plates + HUD + stress/crash + day clock + end screen.
2. Larp Juice (meter, drink, 3-line multitask, monster look, crash).
3. Activities: Academics (with Gemini + fallback), Dev, Family, Sleep.
4. Activities: Club (both), Fun.
5. Interruptions + deadlines + polish; deploy to Vercel; README with how to play.
6. Stretch moves if time remains.
