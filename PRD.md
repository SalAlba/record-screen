# PRD — record-screen

Automated tutorial video pipeline for the naanaa business panel.

## 1. Overview

record-screen turns a JSON tutorial file into a narrated, polished tutorial video. Playwright drives the panel, the screen is captured frame by frame, voice comes from ElevenLabs or local MP3 files, and ffmpeg produces the final video in any social media aspect ratio.

One command reproduces every language, device and ratio. When the UI changes, the tutorial is re-recorded, not re-edited.

## 2. Goals

- Write a tutorial once, render it in Arabic, Polish and English.
- Voice and screen always in sync, without manual editing.
- Desktop and mobile tutorials.
- Swappable frames (background, padding, device chrome, custom PNG/SVG).
- Export for YouTube, website, Reels, TikTok and Instagram feed.
- Pipeline split into stages, so a stage can be re-run without re-recording.
- Simple, readable, modular code.

## 3. Non-goals (v1)

- GUI or timeline editor.
- Live recording of a human user.
- Intro/outro cards, background music, callouts (planned for v2).
- Cloud rendering.

## 4. Pipeline

```
record  →  edit  →  frame
```

| Stage  | Input                             | Output                                             |
| ------ | --------------------------------- | -------------------------------------------------- |
| record | tutorial file, language, audio    | `build/<tutorial>/<lang>/raw.mp4`, `timeline.json` |
| edit   | `raw.mp4`, `timeline.json`, audio | `build/<tutorial>/<lang>/edited.mp4`               |
| frame  | `edited.mp4`, frame folder, ratio | `output/<tutorial>-<lang>-<ratio>.mp4`             |

In output file names the ratio colon becomes `x` (`9:16` → `9x16`), because Windows does not allow `:` in file names.

Each stage reads only files written by the previous stage. Later stages (intro/outro, music) are added to the list without changing existing ones.

## 5. Commands

```bash
pnpm make <tutorial> --lang ar --frame teal --ratio 9:16
pnpm record <tutorial> --lang ar
pnpm run edit <tutorial> --lang ar
pnpm frame <tutorial> --lang ar --frame teal --ratio 1:1
pnpm run login
pnpm make <tutorial> --lang ar --dry
pnpm inspect <url> --device desktop
pnpm inspect <url> --device desktop --after tutorials/<name>.json
```

- `make` runs all stages.
- `inspect` opens a page (with saved session), prints interactive elements with their best selector, and saves a screenshot to `build/inspect/`. Used by the `make-tutorial` skill.
- `edit` and `login` need `pnpm run`, because `pnpm edit` and `pnpm login` are built-in pnpm commands.
- `--dry` runs the steps in the browser without capture, audio or ffmpeg, to test selectors. It writes no build files (no `error.png`); with `login: true` it may refresh `auth.json`.
- `--lang` defaults to the first language in `config.json`.
- `--frame` defaults to `config.json` `frame`; `none` skips the frame stage.
- `--ratio` defaults to `16:9`.

## 6. Folder structure

```
record-screen/
├── .env
├── config.json
├── tutorials/<name>.json
├── audio/<tutorial>/<lang>/<step-id>.mp3
├── assets/<tutorial>/                (files for upload steps)
├── frames/<name>/frame.json (+ frame.png | frame.svg | bg.jpg)
├── sfx/type.wav, click.wav
├── src/
├── .cache/tts/
├── build/
├── output/
├── PRD.md
└── CLAUDE.md
```

`.env`, `auth.json`, `.cache/`, `build/`, `output/`, `audio/`, `assets/` are git-ignored.

## 7. Configuration

### 7.1 `.env`

```
LOGIN_URL=https://biz.naanaa.app/#/login
LOGIN_EMAIL=
LOGIN_PASSWORD=
LOGIN_EMAIL_SELECTOR=input[type=email]
LOGIN_PASSWORD_SELECTOR=input[type=password]
LOGIN_SUBMIT_SELECTOR=button[type=submit]
ELEVENLABS_API_KEY=
ELEVENLABS_MODEL=eleven_v3
ELEVENLABS_VOICE_AR=
ELEVENLABS_VOICE_PL=
ELEVENLABS_VOICE_EN=
```

All env values are read in one place: `src/constants.js`.

### 7.2 `config.json` (project defaults)

```json
{
  "languages": ["ar", "pl", "en"],
  "frame": "none",
  "fps": 60,
  "cursor": true,
  "brand": "#005B52",
  "font": "Segoe UI",
  "effects": {
    "autoZoom": false,
    "highlight": false,
    "typingSound": false,
    "clickSound": false,
    "subtitles": false
  }
}
```

All effects are off by default.

### 7.3 Tutorial file (`tutorials/login-desktop.json`)

```json
{
  "device": "desktop",
  "login": false,
  "effects": { "subtitles": true },
  "steps": [
    {
      "id": "open",
      "goto": "https://biz.naanaa.app/#/login",
      "say": { "ar": "افتح صفحة تسجيل الدخول.", "pl": "Otwórz stronę logowania." }
    },
    {
      "id": "email",
      "fill": ["input[type=email]", "demo@naanaa.app"],
      "say": { "ar": "[whispers] أدخل بريدك الإلكتروني." },
      "zoom": { "target": "input[type=email]", "scale": 1.8, "hold": 1500 }
    }
  ]
}
```

- `device`: `desktop` or `mobile`. Desktop and mobile are separate tutorial files.
- `pageZoom` (optional, 0.5–3, default 1): browser page zoom. The CSS viewport is divided by it and the device scale factor multiplied by it, so the video keeps its size and the page content is larger.
- `login: true` starts with a saved session (`auth.json`).
- `effects` overrides `config.json` effects for this tutorial.
- Step `id` is required and unique; audio files are named by it.
- `say` per language; a missing language means the step is silent.

## 8. Step actions

One main action per step, plus optional modifiers.

| Key      | Value                        | Behavior                            |
| -------- | ---------------------------- | ----------------------------------- |
| `goto`   | URL                          | Open page                           |
| `click`  | selector                     | Move cursor, click                  |
| `fill`   | `[selector, text]`           | Move, click, clear, type            |
| `select` | `[selector, value or label]` | Native `<select>`                   |
| `hover`  | selector                     | Move cursor (desktop only)          |
| `press`  | key                          | e.g. `Enter`, `Escape`, `Control+S` |
| `scroll` | selector or pixels           | Smooth scroll                       |
| `drag`   | `[from, to]`                 | Mouse drag                          |
| `upload` | `[selector, file]`           | Works on hidden inputs              |
| `wait`   | selector or ms               | Wait for element or time            |

Modifiers (any step):

| Key       | Value                            | Behavior                                                   |
| --------- | -------------------------------- | ---------------------------------------------------------- |
| `waitFor` | selector                         | After action, wait until visible                           |
| `pause`   | ms                               | Extra pause after action                                   |
| `zoom`    | `{ target, scale, hold }`        | Zoom in on element, hold, zoom out (applied in edit stage) |
| `blur`    | `{ target, duration?, amount? }` | CSS blur on element; no `duration` = stays blurred         |

Step duration = max(action time, voice length + 600 ms). Silent steps last 400 ms + `pause`.

## 9. Audio

Resolution order per step and language:

1. `audio/<tutorial>/<lang>/<step-id>.mp3`
2. `.cache/tts/<hash>.mp3` (hash of text + voice + model)
3. ElevenLabs API, if `ELEVENLABS_API_KEY` and the language voice are set; saved to cache
4. Silent, with a warning

ElevenLabs audio tags (`[whispers]`, `[laughs]`, `[excited]`, …):

- Sent as-is when model is `eleven_v3`.
- Stripped before sending for any other model.
- Always stripped from subtitles.

Free ElevenLabs plan has no commercial license; use a paid plan for published videos.

## 10. Record stage

- Chromium via Playwright, headless by default.
- Device profiles: desktop 1920×1080; mobile `iPhone 14 Pro` emulation (touch).
- Capture via CDP `Page.startScreencast`; frames saved as JPEG with timestamps.
- Injected overlay: cursor (desktop) or touch dot (mobile), click ripple, highlight ring (if `highlight` effect on).
- Blur applied in page via CSS `filter`.
- Encodes the frames to `raw.mp4` at constant `fps`.
- Writes `timeline.json` (full schema in `docs/contracts.md`):

```json
{
  "tutorial": "login-desktop",
  "lang": "ar",
  "device": "desktop",
  "fps": 60,
  "viewport": { "width": 1920, "height": 1080 },
  "duration": 14.2,
  "steps": [{ "id": "email", "action": "fill", "start": 2.1, "end": 4.9, "box": { "x": 0, "y": 0, "width": 0, "height": 0 }, "text": "...", "audio": "path", "audioDuration": 2.2 }],
  "zooms": [{ "stepId": "email", "start": 2.3, "hold": 1.5, "scale": 1.8, "box": {} }],
  "keys": [2.9, 3.0],
  "clicks": [2.5]
}
```

Times are seconds from the first frame; boxes are in video pixels.

- On failure: screenshot `build/<tutorial>/<lang>/error.png`, log step id, exit 1.

## 11. Edit stage

- Reads `raw.mp4` and `timeline.json`.
- Applies step zooms and, if `autoZoom` is on, zoom to every target.
- Adds subtitles (ASS) if `subtitles` is on.
- Mixes voice clips at step start times, plus typing/click sounds if on.
- ffmpeg graphs are written to `build/.../graph.txt` and used with `-filter_complex_script`.

## 12. Frame stage

Frame = folder in `frames/` with `frame.json` and optional assets.

```json
{
  "background": { "type": "gradient", "colors": ["#0a6fb7", "#00c3bc"], "angle": 45 },
  "padding": 80,
  "radius": 16,
  "shadow": true,
  "chrome": "browser",
  "url": "biz.naanaa.app",
  "image": "frame.png",
  "screen": "auto"
}
```

- `background.type`: `color` (`value`), `gradient` (`colors`, `angle`), `image` (`src`, PNG/JPG/SVG).
- `chrome`: `none`, `browser` (drawn bar), or omitted when `image` is used.
- `image`: PNG or SVG overlay; `screen` is `{ x, y, width, height, radius }` in image pixels, or `"auto"` to detect the transparent area (PNG only).
- Layers: background → video (rounded, shadow) → frame image.
- Video plus chrome/image is scaled to fit the canvas minus padding, centered.

Ratios:

| Ratio  | Canvas    | Use                   |
| ------ | --------- | --------------------- |
| `16:9` | 1920×1080 | YouTube, website      |
| `9:16` | 1080×1920 | Reels, TikTok, Shorts |
| `1:1`  | 1080×1080 | Feed                  |
| `4:5`  | 1080×1350 | Instagram portrait    |

## 13. Inspect

`pnpm inspect <url> [--device desktop|mobile] [--after <tutorial.json>]`

- Opens the URL with the saved session if `LOGIN_EMAIL` is set, except for login pages (route ends in `/login`) and `--after` tutorials with `login: false`.
- `--after`: replays all steps of the tutorial file first (no capture, no audio, no pauses), then inspects the resulting state. Used to discover modals, forms and next pages step by step.
- Lists visible interactive elements: buttons, links, inputs, selects, textareas, elements with `role` or `data-testid`.
- For each: tag, visible text or label, best selector, bounding box.
- Selector priority: `[data-testid]`, `#id`, `[name]`, `role=<role>[name="<text>"]`, `text=<text>`, then `[placeholder]` and the tag. A selector is used only if its first match is the element; otherwise `>> nth=<n>` is added.
- Output: table in the console and `build/inspect/<slug>.json`, screenshot `build/inspect/<slug>.png`. The slug includes the device.

## 14. AI workflow

`.claude/skills/make-tutorial/SKILL.md` lets the agent build a tutorial from a general goal ("show how to add a service"):
brief → place assets → explore (`inspect`, draft steps, `inspect --after`, repeat) → decide zoom/blur/waits → narration → `--dry` until it passes → user approval → `make` → commit tutorial file.

## 15. Login

- `pnpm run login` logs in headless and saves `auth.json` (cookies + localStorage).
- Tutorials with `login: true` reuse `auth.json` if younger than 50 minutes, otherwise log in again.

## 16. Requirements

- Node 20.6+ (`--env-file`), pnpm.
- ffmpeg 5+ with libass.
- `pnpm exec playwright install chromium`.
- Dependencies: `playwright`, `pngjs`. No others without approval.
- Windows, macOS and Linux.

## 17. Acceptance criteria (v1)

- `pnpm make login-desktop --lang ar` produces a synced MP4 with no effects.
- Same tutorial with `--lang pl` uses Polish audio, no code change.
- Missing audio for a step produces a warning and a silent step, not a crash.
- ElevenLabs is used only when key and voice exist; second run uses cache (no API call).
- `zoom` and `blur` step modifiers work with all effects off.
- Each effect toggles on/off via `config.json` or tutorial `effects`.
- `pnpm frame` with another `--frame`/`--ratio` re-renders without re-recording.
- `--frame none` outputs the edited video at its native size.
- Custom PNG frame with `screen: "auto"` places video correctly.
- Mobile tutorial records with touch dot and mobile layout.
- `pnpm inspect` lists elements with working selectors for the login and services pages.
- Every source file ≤ 100 lines, no comments, no classes.

## 18. Milestones

| Version | Scope                                                                                                                                                                                                |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| v1      | constants, CLI, login, audio resolution + ElevenLabs, record (all actions, zoom/blur modifiers), edit (voice, zoom, subtitles, sounds), frame (background, padding, browser chrome, PNG/SVG, ratios) |
| v2      | intro/outro cards, background music with ducking, callouts, step title badges                                                                                                                        |
| v3      | batch render (all languages × ratios), thumbnails, upload helpers                                                                                                                                    |

## 19. Module map (`src/`)

| File                     | Responsibility                                      |
| ------------------------ | --------------------------------------------------- |
| `constants.js`           | Load `.env`, paths, ratios, defaults; re-exports `constants/*` |
| `constants/<module>.js`  | Module tuning values (record, edit, frame, inspect) |
| `cli.js`                 | Parse args (`node:util` `parseArgs`)                |
| `pipeline.js`            | Run stages in order                                 |
| `config/load.js`         | Load and merge config + tutorial                    |
| `auth/login.js`          | Log in, save session                                |
| `auth/session.js`        | Reuse or refresh session                            |
| `audio/tags.js`          | Strip/keep ElevenLabs tags                          |
| `audio/elevenlabs.js`    | API call                                            |
| `audio/resolve.js`       | Audio resolution order + cache                      |
| `record/browser.js`      | Launch, context, device profile                     |
| `record/overlay.js`      | Injected cursor, ripple, ring                       |
| `record/capture.js`      | Screencast frames + list                            |
| `record/cursor.js`       | Smooth movement                                     |
| `record/actions.js`      | Action handlers map                                 |
| `record/modifiers.js`    | `waitFor`, `pause`, `zoom`, `blur`                  |
| `record/run.js`          | Step loop, timeline                                 |
| `edit/zoom.js`           | Keyframes → ffmpeg expression                       |
| `edit/subtitles.js`      | ASS file                                            |
| `edit/audio-mix.js`      | Voice + sfx graph                                   |
| `edit/run.js`            | Build edited video                                  |
| `frame/load.js`          | Load frame folder                                   |
| `frame/layout.js`        | Canvas, ratio, padding math                         |
| `frame/render.js`        | Background/chrome PNGs via Playwright               |
| `frame/detect-screen.js` | Transparent area detection                          |
| `frame/run.js`           | Compose final video                                 |
| `inspect/elements.js`    | Collect elements and best selectors in page         |
| `inspect/describe.js`    | In-page element text and selector candidates        |
| `inspect/replay.js`      | Replay tutorial steps without capture for `--after` |
| `inspect/run.js`         | Open page, print table, save JSON + screenshot      |
| `utils/ffmpeg.js`        | Run ffmpeg, probe duration                          |
| `utils/files.js`         | Paths, JSON read/write, hashing                     |
| `utils/log.js`           | Console output                                      |