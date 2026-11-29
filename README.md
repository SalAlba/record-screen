# record-screen

Turns a JSON tutorial into a narrated tutorial video: Playwright drives the naanaa business panel, voice comes from local MP3s or ElevenLabs, ffmpeg edits and frames the result. Full spec: [PRD.md](PRD.md).

## Setup

Requirements: Node 20.6+, pnpm, ffmpeg 5+ with libass.

```bash
pnpm install
pnpm exec playwright install chromium
cp .env.example .env    # fill in login and ElevenLabs values
```

## Usage

```bash
pnpm make example --lang ar                        # record → edit → frame
pnpm make example --lang ar --dry                  # run the steps only, to test selectors
pnpm make example --lang ar --frame teal --ratio 9:16
pnpm record example --lang ar                      # single stages
pnpm run edit example --lang ar
pnpm frame example --lang ar --frame teal --ratio 1:1
pnpm run login                                     # save a session to auth.json
```

`edit` and `login` need `pnpm run` because `pnpm edit` and `pnpm login` are built-in pnpm commands.

- `--lang` defaults to the first language in `config.json`.
- `--frame` defaults to `config.json` `frame`; `none` copies the edited video at native size.
- `--ratio`: `16:9` (default), `9:16`, `1:1`, `4:5`.

Output: `output/<tutorial>-<lang>-<ratio>.mp4` (e.g. `example-ar-16x9.mp4`). Intermediate files: `build/<tutorial>/<lang>/`.

## Inspecting a page

```bash
pnpm inspect "https://biz.naanaa.app/#/services"
pnpm inspect "https://biz.naanaa.app/#/services" --device mobile
pnpm inspect "https://biz.naanaa.app/#/services" --after tutorials/example.json
```

Lists the visible elements with a selector you can use in a tutorial, and saves `build/inspect/<slug>.json` and `.png`. `--after` replays the tutorial steps first, for real: clicks that save or delete will happen. The `make-tutorial` skill (`.claude/skills/`) uses this command.

Files for `upload` steps go in `assets/<tutorial>/`.

## Writing a tutorial

`tutorials/<name>.json`:

```json
{
  "device": "desktop",
  "login": true,
  "effects": { "subtitles": true },
  "steps": [
    { "id": "open", "goto": "https://biz.naanaa.app/#/services", "say": { "ar": "افتح صفحة الخدمات." } },
    { "id": "name", "fill": ["#name", "قص"], "say": { "ar": "اكتب اسم الخدمة." }, "zoom": { "target": "#name" } }
  ]
}
```

- One action per step: `goto`, `click`, `fill`, `select`, `hover` (desktop only), `press`, `scroll`, `drag`, `upload`, `wait`.
- Modifiers: `waitFor`, `pause`, `zoom`, `blur`.
- `device`: `desktop` or `mobile`. `login: true` reuses `auth.json` (refreshed after 50 minutes).
- `effects` overrides `config.json` effects: `autoZoom`, `highlight`, `typingSound`, `clickSound`, `subtitles`.

See [tutorials/example.json](tutorials/example.json) and PRD §7–8.

## Audio

Per step and language, first match wins:

1. `audio/<tutorial>/<lang>/<step-id>.mp3`
2. `.cache/tts/` (earlier ElevenLabs result)
3. ElevenLabs, if `ELEVENLABS_API_KEY` and `ELEVENLABS_VOICE_<LANG>` are set
4. Silent, with a warning

Typing and click sounds (when those effects are on) come from `sfx/type.wav` and `sfx/click.wav`.

## Frames

`frames/<name>/frame.json` with a background (`color`, `gradient`, `image`), `padding`, `radius`, `shadow`, `chrome: "browser"` and `url`, or a PNG/SVG `image` with a `screen` rect (`"auto"` detects the transparent hole in a PNG). See PRD §12.
