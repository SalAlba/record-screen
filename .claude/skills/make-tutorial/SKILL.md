---
name: make-tutorial
description: Create a narrated naanaa panel tutorial video from a general goal such as "show how to add a service". Use when the user describes what a tutorial should teach, optionally with a start page, audio files or images. The skill explores the real page, plans the steps, decides zoom and blur, writes the tutorial file and renders it.
---

# Make a tutorial video

The user gives a goal, not steps. You explore the real panel, plan the flow, write `tutorials/<name>.json`, verify it, and render it.

Read `PRD.md` sections 7–9, 12 and 13 before writing the tutorial file. Follow its schema exactly.

## 1. Brief

Extract from the request; use defaults silently:

| Field         | Default                                                   |
| ------------- | --------------------------------------------------------- |
| Goal          | required                                                  |
| Start page    | panel home after login                                    |
| Tutorial name | kebab-case from goal + device, e.g. `add-service-desktop` |
| Languages     | `ar`                                                      |
| Device        | `desktop`                                                 |
| Login         | `true` unless the goal is about login                     |
| Ratios        | `16:9`                                                    |
| Frame         | `config.json` `frame`                                     |
| Effects       | all off unless requested                                  |

Ask only if the goal is too vague to pick a flow (e.g. "show the calendar"). One question, with 2–3 concrete options.

## 2. Place the user's files

- Audio: `audio/<tutorial>/<lang>/<step-id>.mp3`, matched to steps after planning; ask if the mapping is unclear.
- Upload files: `assets/<tutorial>/`.
- Frame or background images: `frames/<name>/` with a `frame.json`.
- Never modify or delete originals.

## 3. Explore the page

Never guess selectors or flows.

1. `pnpm inspect <start-url> --device <device>`: read the element list and look at the screenshot.
2. Pick the element that moves toward the goal (menu item, add button, tab).
3. Write a draft tutorial with the steps found so far.
4. `pnpm inspect <start-url> --device <device> --after tutorials/<name>.json`: replays the draft, then inspects the new state (modal, form, next page).
5. Repeat 2–4 until the goal is reached (saved, created, visible result).
6. Max 15 exploration rounds. If stuck, report what you see and ask.

Planning rules:
- Shortest normal user path. No shortcuts a real user would not use.
- Fill only required fields plus fields the goal mentions. Use realistic demo values in the panel language.
- End on visible proof: success toast, new row in a list, updated value.
- One action per step. Short ids: `open-services`, `add-button`, `name`, `price`, `save`.

## 4. Decide zoom, blur and waits

Zoom (`zoom` modifier):
- The field or button the goal is about (e.g. `price` in "set a price").
- Small targets: width < 160 px or height < 32 px on desktop.
- The success proof at the end.
- Scale 1.6–2.0, hold 1200–1800 ms. Max one zoom per 3 steps; skip zooms on consecutive steps.

Blur (`blur` modifier, no duration):
- Any visible phone numbers, emails, full names in client lists or tables that are not demo data.
- Payment amounts or IBANs on finance pages.
- If unsure whether data is demo data, blur it and mention it in the report.

Waits:
- `waitFor` after actions that open modals, drawers, dropdowns, or show toasts.
- `pause` 600–1000 ms after visual changes that have no narration.

## 5. Narration

- One sentence per step, max ~12 words, direct, present tense ("اضغط على إضافة خدمة.").
- Explain why only where it helps the user ("Price is shown to clients when booking.").
- Arabic: Modern Standard Arabic. Polish and English: natural, informal-polite.
- Same meaning and step count across languages.
- Steps that only scroll or wait: no `say`.
- ElevenLabs tags only if the user asks for a tone.

## 6. Verify

1. `pnpm make <name> --lang <lang> --dry`
2. On failure: read the error and `build/<name>/<lang>/error.png`, fix, repeat. Max 5 attempts.
3. Show a table: id · action · zoom/blur · narration. Wait for approval unless the user said to render directly.

## 7. Render

- `pnpm make <name> --lang <lang> --frame <frame> --ratio <ratio>` per language.
- Extra ratios: `pnpm frame` only.
- Report output paths, durations, silent steps, blurred elements.

## 8. Commit

`feat(tutorials): add <name>`. Only the tutorial file and new frame folders.

## Rules

- Do not change `src/` while making a tutorial. If an action is missing, stop and describe it.
- Never submit destructive actions (delete, cancel appointment, refund) unless the goal is exactly that and the account is a demo account.
- Demo data only in typed values.
