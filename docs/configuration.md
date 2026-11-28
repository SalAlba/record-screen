# Configuration files

This project uses three kinds of JSON files to make a video:

| File | Where | What it controls |
| --- | --- | --- |
| `config.json` | project root | Settings for **all** videos (languages, video speed, colours, effects). |
| Tutorial file | `tutorials/<name>.json` | **One** video: which pages to open, what to click and type, what the voice says. |
| `frame.json` | `frames/<name>/frame.json` | How the finished video **looks** around the screen (background, browser window, padding). |

How they work together:

```
pnpm make example --lang ar --frame browser-teal --ratio 16:9
          │              │            │                  │
          │              │            │                  └─ size of the final video
          │              │            └─ frames/browser-teal/frame.json
          │              └─ language from config.json "languages"
          └─ tutorials/example.json
```

Settings in the tutorial file are stronger than settings in `config.json`. For example, if `config.json` turns subtitles off but the tutorial turns them on, the video has subtitles.

---

## 1. `config.json` — project settings

These settings are used by every tutorial.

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

| Setting | Values | What it does |
| --- | --- | --- |
| `languages` | list of language codes, e.g. `["ar", "pl", "en"]` | The languages you can make videos in. The **first one** is used when you do not write `--lang`. Using a language that is not in this list gives an error. |
| `frame` | a folder name in `frames/`, or `"none"` | The frame used when you do not write `--frame`. `"none"` means no frame: the video keeps its original size. |
| `fps` | a number, e.g. `30` or `60` | Frames per second of the video. `60` is smoother, `30` makes smaller files. |
| `cursor` | `true` or `false` | Show a mouse cursor in desktop videos. Mobile videos always show a touch dot instead. |
| `brand` | a hex colour, e.g. `"#005B52"` | Your brand colour. Used for the highlight ring and the subtitle outline. |
| `font` | a font name, e.g. `"Segoe UI"` | Font for subtitles. The font must be installed on the computer. |
| `effects` | object, see below | Extra effects. All are off (`false`) by default. |

### Effects

Each effect is `true` (on) or `false` (off).

| Effect | What it does when on |
| --- | --- |
| `autoZoom` | Zooms in a little on every element the video clicks or types into. Steps with their own `zoom` keep their own zoom. If steps are very close together, some auto zooms are skipped so zooms do not overlap. |
| `highlight` | Draws a coloured ring (in the `brand` colour) around the element of each step. |
| `typingSound` | Plays `sfx/type.wav` for every key typed. If the file is missing, you get a warning and no sound. |
| `clickSound` | Plays `sfx/click.wav` for every click. If the file is missing, you get a warning and no sound. |
| `subtitles` | Shows the `say` text at the bottom of the video. Arabic text is shown right to left. |

---

## 2. Tutorial file — `tutorials/<name>.json`

One tutorial file = one video. The file name is the tutorial name: `tutorials/example.json` is used with `pnpm make example`.

```json
{
  "device": "desktop",
  "login": true,
  "effects": { "subtitles": true },
  "steps": [
    {
      "id": "open",
      "goto": "https://biz.naanaa.app/#/services",
      "say": { "ar": "افتح صفحة الخدمات." }
    },
    {
      "id": "name",
      "fill": ["#name", "قص"],
      "zoom": { "target": "#name", "scale": 1.8, "hold": 1500 },
      "say": { "ar": "اكتب اسم الخدمة." }
    }
  ]
}
```

### Top-level settings

| Setting | Values | Required | What it does |
| --- | --- | --- | --- |
| `device` | `"desktop"` or `"mobile"` | yes | `desktop`: 1920×1080 screen with a mouse cursor. `mobile`: iPhone 14 Pro screen with a touch dot. |
| `pageZoom` | a number from `0.5` to `3` | no (default `1`) | Browser zoom for the whole page, like Ctrl and +. `1.5` = 150%: all text and buttons are 50% bigger. The video size and sharpness stay the same. The cursor also gets bigger. |
| `login` | `true` or `false` | no (default `false`) | `true`: start already logged in. The login is saved in `auth.json` and reused for 50 minutes, then the tool logs in again with the details from `.env`. |
| `effects` | same object as in `config.json` | no | Turns effects on or off **for this video only**. You only need to write the effects you want to change. |
| `steps` | a list of steps | yes | What happens in the video, in order. At least one step. |

### Steps

Every step has:

- an **`id`** — a short unique name, e.g. `"open"`. It is required. The voice file for the step uses this name: `audio/<tutorial>/<lang>/<id>.mp3`.
- **exactly one action** — what the step does (see the table below).
- optionally **`say`** — the voice text, per language.
- optionally **modifiers** — extra behaviour like zoom or blur.

A step with any other key gives an error, so typing mistakes are found early.

#### `say` — the voice text

```json
"say": { "ar": "افتح صفحة الخدمات.", "pl": "Otwórz stronę usług." }
```

- One text per language code.
- If a language is missing, that step is silent in that language.
- You can add ElevenLabs tags like `[whispers]` or `[excited]`. They change the voice only with the `eleven_v3` model. They are never shown in subtitles.
- Where the voice comes from (first match wins):
  1. your own file: `audio/<tutorial>/<lang>/<id>.mp3`
  2. a saved voice from an earlier run (`.cache/tts/`)
  3. ElevenLabs, if the API key and the voice for this language are in `.env`
  4. no voice — the step is silent and you get a warning

**Step length:** a step lasts as long as its action, but at least as long as its voice plus 0.6 seconds. A silent step lasts at least 0.4 seconds plus its `pause`.

#### Actions (choose one per step)

A **selector** tells the tool which element on the page to use. Examples: `"#name"` (element with id `name`), `"input[type=email]"`, `"text=إضافة خدمة"` (element with this text).

| Action | Value | What it does | Example |
| --- | --- | --- | --- |
| `goto` | a URL | Opens a page. | `"goto": "https://biz.naanaa.app/#/services"` |
| `click` | a selector | Moves the cursor to the element and clicks it (taps on mobile). | `"click": "text=إضافة خدمة"` |
| `fill` | `[selector, text]` | Clicks the field, clears it, then types the text key by key. | `"fill": ["#name", "قص"]` |
| `select` | `[selector, value or label]` | Chooses an option in a drop-down list (`<select>`). You can use the option's value or the text you see. | `"select": ["#category_id", "قص وتصفيف الشعر"]` |
| `hover` | a selector | Moves the cursor over the element without clicking. **Desktop only** — gives an error on mobile. | `"hover": "#menu"` |
| `press` | a key name | Presses a key or key combination. | `"press": "Enter"`, `"press": "Control+S"` |
| `scroll` | a selector **or** a number | Selector: scrolls smoothly until the element is in the middle of the screen. Number: scrolls that many pixels (positive = down, negative = up). | `"scroll": "text=إنشاء الخدمة"`, `"scroll": 600` |
| `drag` | `[from, to]` (two selectors) | Drags the first element and drops it on the second. | `"drag": ["#card-1", "#column-done"]` |
| `upload` | `[selector, file]` | Chooses a file in a file input, even a hidden one. The file path starts from the project folder. | `"upload": ["input[type=file]", "assets/logo.png"]` |
| `wait` | a selector **or** a number | Selector: waits until the element is visible. Number: waits that many milliseconds. | `"wait": ".toast"`, `"wait": 1000` |

#### Modifiers (optional, any step)

| Modifier | Value | What it does | Example |
| --- | --- | --- | --- |
| `waitFor` | a selector | After the action, waits until this element is visible. Useful when a page loads slowly. | `"waitFor": "#name"` |
| `pause` | milliseconds | After the action, waits this extra time. | `"pause": 800` |
| `zoom` | `{ target, scale, hold }` | Zooms in on an element, keeps the zoom, then zooms out. | `"zoom": { "target": "#name", "scale": 1.8, "hold": 1500 }` |
| `blur` | `{ target, duration, amount }` | Blurs an element, for example private data. | `"blur": { "target": ".phone", "amount": 8 }` |

**`zoom` details**

| Field | Values | Default | Meaning |
| --- | --- | --- | --- |
| `target` | a selector | the step's own element | The element to zoom on. Needed for steps without an element (`goto`, `press`, `wait` with a number, `scroll` with a number). |
| `scale` | a number above 1 | `1.8` | How much to zoom. `2` = twice as big. |
| `hold` | milliseconds | `1500` | How long the zoom stays in. Zooming in and out takes 0.5 seconds each. |

The zoom starts when the step starts. Zoom is added when the video is edited, but the element position is measured during recording — so after changing a zoom, run the full `pnpm make` again.

**`blur` details**

| Field | Values | Default | Meaning |
| --- | --- | --- | --- |
| `target` | a selector | — (required) | The element to blur. |
| `amount` | pixels | `8` | Blur strength. Bigger = more blurred. |
| `duration` | milliseconds | none | How long the blur stays. Without `duration`, the element stays blurred until the end. |

---

## 3. `frame.json` — how the video looks

A frame is a folder in `frames/`, for example `frames/browser-teal/`. It contains `frame.json` and any images it uses. Choose it with `--frame browser-teal`. Use `--frame none` for no frame.

The final video size comes from `--ratio`:

| Ratio | Size | Use for |
| --- | --- | --- |
| `16:9` (default) | 1920×1080 | YouTube, website |
| `9:16` | 1080×1920 | Reels, TikTok, Shorts |
| `1:1` | 1080×1080 | Instagram / Facebook feed |
| `4:5` | 1080×1350 | Instagram portrait |

The video is made of layers, from back to front: **background → shadow → recorded screen → frame image**.

There are two ways to build a frame:

**A. Drawn frame** — the tool draws a browser bar for you:

```json
{
  "background": { "type": "gradient", "colors": ["#0a6fb7", "#00c3bc"], "angle": 45 },
  "padding": 80,
  "radius": 16,
  "shadow": true,
  "chrome": "browser",
  "url": "biz.naanaa.app"
}
```

**B. Image frame** — you give your own picture (for example a browser or a phone) with a transparent "screen" hole:

```json
{
  "background": { "type": "gradient", "colors": ["#0a6fb7", "#00c3bc"], "angle": 45 },
  "padding": 0,
  "image": "frame.png",
  "screen": "auto"
}
```

### Settings

| Setting | Values | Default | What it does |
| --- | --- | --- | --- |
| `background` | object, see below | black colour | What is behind everything. |
| `padding` | pixels, `0` or more | `0` | Empty space between the edge of the video and the content. The background shows in this space. |
| `radius` | pixels, `0` or more | `0` | Round corners of the recorded screen (drawn frame only). |
| `shadow` | `true` or `false` | `false` | Soft shadow under the screen. Only used without `image`. |
| `chrome` | `"browser"` or `"none"` | `"none"` | `"browser"` draws a browser bar (three dots and an address bar) above the screen. Not used with `image`. |
| `url` | text | empty | The address shown in the drawn browser bar. |
| `image` | file name of a PNG or SVG | none | Your own frame picture, placed on top of the video. The file is in the same folder as `frame.json`. |
| `screen` | `"auto"` or `{ x, y, width, height, radius }` | `"auto"` | Where the video goes inside `image`, in the image's own pixels. `"auto"` finds the transparent hole by itself (**PNG only**). For SVG you must give the numbers. |

### `background`

| Type | Fields | Example |
| --- | --- | --- |
| `color` | `value`: one CSS colour | `{ "type": "color", "value": "#101820" }` |
| `gradient` | `colors`: list of CSS colours; `angle`: degrees (optional) | `{ "type": "gradient", "colors": ["#0a6fb7", "#00c3bc"], "angle": 45 }` |
| `image` | `src`: PNG, JPG or SVG file in the frame folder | `{ "type": "image", "src": "bg.jpg" }` |

A background image always covers the whole video (it is cropped if needed).

### Rules for image frames

- The **screen area must be transparent** in the PNG. If the screen area is white or another solid colour, the video will be hidden behind it.
- The image is scaled to fit the video size minus `padding`, and centred.
- The recorded screen fills the screen hole completely. If the shapes are a little different, the recording is cropped a little at the edges — there are never empty gaps.
- Example: `frames/browser-teal/` uses a 1920×1080 PNG with a transparent 1600×900 hole.

### Checks

The tool checks `frame.json` before it starts and stops with a clear message if something is wrong, for example:

- `padding` or `radius` is not a number, or is negative
- a colour contains characters that are not allowed
- `background.type` is not `color`, `gradient` or `image`
- `screen` is not `"auto"` or a complete `{ x, y, width, height }`
- a file in `image` or `background.src` does not exist
