# LiveLarper

**Juggle a week at BITS Pilani before your life falls apart.**

LiveLarper is a pixel-art plate-spinning game about a real problem: being a BITS Pilani student
who is also building ~11 side projects, running club work, calling home, eating, sleeping and
trying to have fun, all at once. Six plates (Academics, Dev, Club, Family, Fun, Sleep) drain
all the time. Walk the campus, do activities to refill them, and survive Monday to Friday
without your stress hitting 100.

Built for LARPATHON (22 Dec 2026). Phaser 3, plain ES modules, no build step.

## Play

Open the deployed link, or run it locally (below). Press **Space** on the title screen.

| Key | Action |
|---|---|
| WASD / arrows | Walk |
| E / Space | Use the place you're standing at (or read a sign). Glowing yellow rings mark every spot |
| P | Call home (Family) |
| N | Campus map: click a place to take an auto there (10 game min) |
| Q | Drink Larp Juice (when the can is full) |
| Click a plate bar | While on Larp Juice: multitask that plate (up to 3) |
| M | Music on/off: an original hardcore track (lowers stress) |
| F | Fullscreen |
| Esc | Leave the room, close a screen, or leave an activity early (✕ LEAVE; no points) |

On a **phone or tablet** you get a joystick and buttons instead (play it sideways).

A **How to Play** screen comes up before Monday. Survive the week and the **end credits** roll in your room, with a post-credits scene.

## Where to go

| Place | Plate | Activity |
|---|---|---|
| Krishna Bhawan → your room → **laptop** | Dev | Your projects are all open; squash the 🐛 bugs |
| Krishna Bhawan → your room → **bed** | Sleep | Don't touch your buzzing phone |
| **Library** | Academics | Prompt the Gemini AI tutor, then take the quiz. Better prompt = better explanation |
| **SAC** | Club | Draft the fest mail, or chase a junior who left you on seen |
| **ANC / C'not / FM** | Fun | Order your craving before the line moves. C'not has a candy counter: sugar = Larp Juice |
| Anywhere (P) | Family | Mummy, Papa, Nani & co. ask about CGPA, food and Sharma ji ka beta |

**Larp Juice:** the can fills over time (faster when you're struggling). Drink it and you become
a green three-armed monster: everything speeds up and you can link up to 3 plates that fill
themselves. Then you crash.

Stay away from Meera Bhawan and Birla Balika Vidyapeeth.

## Media

Screenshots, alert GIFs and a 1-minute playthrough video (with sound) are in [`media/`](media).

## Run locally

```bash
npm install
npx serve -l 5173 .          # game only; the tutor falls back to its offline answers
npx vercel dev               # game + real Gemini tutor (needs GEMINI_API_KEY in .env.local)
```

Debug helpers: `?debug` (J fills the juice can, exposes `window.__campus`), `?speed=4`.

## AI tutor (Gemini)

The Library tutor calls `POST /api/tutor`, a Vercel serverless function (`api/tutor.js`)
using `@google/genai`. The API key lives only on the server:

- Vercel → Project → Settings → Environment Variables → `GEMINI_API_KEY`
- optional `GEMINI_MODEL` (default `gemini-3.8-flash`)

If the key is missing, the request fails, or it takes over 8 s, the game uses a built-in
offline tutor that grades your prompt the same way, so it never gets stuck.

## Tests

```bash
npm test
```

Game logic (plates, clock, deadlines, stress, Larp Juice, thoughts, tutor validation, candy)
lives in `src/logic` and is covered by `node --test`.

## Credits

All art is drawn in code and all music and sirens are synthesised with WebAudio: no
external assets. Larp Juice is an original drink.
