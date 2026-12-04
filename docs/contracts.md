# Contracts

Exported function signatures per module and the shared data shapes. Builders follow these names and signatures exactly. A change here is made by the main agent only.

All paths are absolute with forward slashes. All times in `timeline.json` are seconds from the first captured frame. All boxes and points in `timeline.json` are in video pixels (the size of `raw.mp4`).

## Shared shapes

```js
Box   = { x, y, width, height }
Point = { x, y }

Job = {
  command,                 // 'make' | 'record' | 'edit' | 'frame'
  name,                    // tutorial name, e.g. 'login-desktop'
  lang,                    // resolved, e.g. 'ar'
  frame,                   // frame folder name or 'none'
  ratio,                   // '16:9' | '9:16' | '1:1' | '4:5'
  dry,                     // boolean
  device,                  // 'desktop' | 'mobile'
  login,                   // boolean
  fps, cursor, brand, font,
  effects: { autoZoom, highlight, typingSound, clickSound, subtitles },
  steps: [Step],           // as written in the tutorial file
}

AudioClip = { path: string | null, duration: number }   // duration in seconds, 0 when silent
AudioMap  = { [stepId]: AudioClip }

Frame = { path, time }     // one captured JPEG

Zoom = { stepId, start, hold, scale, box }   // seconds; ease in/out uses ZOOM.easeSeconds

RecordContext = {
  page, job, session,      // session from launchBrowser
  cursor: Point,           // current cursor position, updated by actions
  now: () => number,       // seconds since capture start (0 in dry mode)
  markClick: () => void,   // pushes now() to timeline.clicks
  markKey: () => void,     // pushes now() to timeline.keys
}
```

## `timeline.json`

Written by `record/run.js` to `build/<tutorial>/<lang>/timeline.json`. Read by `edit/*`.

```json
{
  "tutorial": "login-desktop",
  "lang": "ar",
  "device": "desktop",
  "fps": 60,
  "viewport": { "width": 1920, "height": 1080 },
  "duration": 14.2,
  "steps": [
    {
      "id": "email",
      "action": "fill",
      "start": 2.1,
      "end": 4.9,
      "box": { "x": 820, "y": 500, "width": 280, "height": 44 },
      "text": "[whispers] أدخل بريدك الإلكتروني.",
      "audio": "C:/.../audio/login-desktop/ar/email.mp3",
      "audioDuration": 2.2
    }
  ],
  "zooms": [{ "stepId": "email", "start": 2.3, "hold": 1.5, "scale": 1.8, "box": { "x": 820, "y": 500, "width": 280, "height": 44 } }],
  "keys": [2.9, 3.0],
  "clicks": [2.5]
}
```

- `viewport` = pixel size of `raw.mp4`.
- `box` is the step target, or `null` for actions without a target (`goto`, `press`, `wait` with ms, `scroll` with pixels).
- `text` is the raw `say` text for `lang` (tags included), or `null`. Subtitles strip tags with `stripTags`.
- `audio` is `null` and `audioDuration` is `0` for silent steps. The voice clip starts at `start`.
- `zooms[].hold` is in seconds. Zoom in starts at `start`, full scale lasts `hold`, then zooms out.

## Build files

`build/<tutorial>/<lang>/`: `frames/`, `frames.txt`, `raw.mp4`, `timeline.json`, `graph.txt`, `subtitles.ass`, `edited.mp4`, `error.png`. Get paths with `buildPath(tutorial, lang, key)` using the `BUILD_FILES` keys.

## `utils/` (done)

| File       | Export                                        | Returns                          |
| ---------- | --------------------------------------------- | -------------------------------- |
| `files.js` | `toPosixPath(path)`                           | string                           |
|            | `fileExists(path)`                            | boolean                          |
|            | `ensureDir(dir)`                              | Promise<dir>                     |
|            | `readJson(path)`                              | Promise<object>                  |
|            | `writeJson(path, data)`                       | Promise<path>, creates parent    |
|            | `hashText(text)`                              | sha256 hex                       |
|            | `tutorialPath(name)`                          | `tutorials/<name>.json`          |
|            | `audioPath(tutorial, lang, stepId)`           | `audio/<t>/<lang>/<id>.mp3`      |
|            | `ttsCachePath(hash)`                          | `.cache/tts/<hash>.mp3`          |
|            | `frameDir(name)`                              | `frames/<name>`                  |
|            | `sfxPath(name)`                               | `sfx/<name>`                     |
|            | `buildDir(tutorial, lang)`                    | `build/<t>/<lang>`               |
|            | `buildPath(tutorial, lang, key)`              | file in build dir                |
|            | `outputPath(tutorial, lang, ratio)`           | `output/<t>-<lang>-9x16.mp4`     |
| `ffmpeg.js`| `quotePath(path)`                             | `"c:/forward/slashes"`           |
|            | `runFfmpeg(args)`                             | Promise<void>; adds `-y -hide_banner -loglevel error` |
|            | `probeDuration(path)`                         | Promise<seconds>                 |
|            | `probeVideo(path)`                            | Promise<{ width, height, fps }>; `fps` is ffprobe's `r_frame_rate` string, e.g. `'30/1'` |
| `log.js`   | `logInfo(msg)`, `logStep(stepId, msg)`, `logSuccess(msg)`, `logWarn(msg)`, `logError(msg)` | void |

## `cli.js`, `pipeline.js` (done)

- `cli.js` has no exports. It parses `<command> [tutorial] --lang --frame --ratio --dry` and calls `runPipeline(args)`.
- `pipeline.js`: `runPipeline(args)` → Promise<void>; `selectStages(command, dry)` → string[]. `--dry` runs only `record`.
- Stages are wired as: `login` → `logInAndSave`, `record` → `runRecord`, `edit` → `runEdit`, `frame` → `runFrame`.

## `config/load.js`

| Export                         | Returns                                            |
| ------------------------------ | -------------------------------------------------- |
| `loadConfig()`                 | Promise<Config> from `config.json`                 |
| `loadTutorial(input)`          | Promise<{ name, tutorial }>; input is a name or `tutorials/<name>.json` |
| `validateTutorial(tutorial, name)` | tutorial, or throws with step id               |
| `loadJob(args)`                | Promise<Job>                                       |

## `auth/`

| File         | Export                 | Returns                                               |
| ------------ | ---------------------- | ----------------------------------------------------- |
| `login.js`   | `fillLoginForm(page)`  | Promise<void>; opens `LOGIN.url`, fills, submits, waits for navigation |
|              | `logInAndSave()`       | Promise<path>; own headless browser, saves `PATHS.auth` |
| `session.js` | `isSessionFresh(path)` | boolean; exists and younger than `SESSION_MAX_AGE_MS` |
|              | `ensureSession()`      | Promise<path>; reuses or calls `logInAndSave`         |

## `audio/`

| File            | Export                                      | Returns                                    |
| --------------- | ------------------------------------------- | ------------------------------------------ |
| `tags.js`       | `stripTags(text)`                           | text without `[tag]` parts, trimmed        |
|                 | `textForModel(text, model)`                 | text as-is for `ELEVENLABS.tagModel`, else stripped |
| `elevenlabs.js` | `synthesizeSpeech({ text, voiceId, model })`| Promise<Buffer> MP3; throws on HTTP error (never logs the key) |
| `resolve.js`    | `resolveStepAudio(job, step)`               | Promise<AudioClip>; order: file → cache → API → silent + warning |
|                 | `resolveAudio(job)`                         | Promise<AudioMap> for all steps            |

## `record/`

| File           | Export                                   | Returns                                           |
| -------------- | ---------------------------------------- | ------------------------------------------------- |
| `browser.js`   | `launchBrowser(job, storageState)`       | Promise<{ browser, context, page, video: { width, height }, scale }>; `storageState` is a path or `null`; `scale` = video px / CSS px |
|                | `closeBrowser(session)`                  | Promise<void>                                     |
| `overlay.js`   | `installOverlay(context, options)`       | Promise<void>; `options = { touch, cursor, highlight, brand }`; cursor follows mouse events, ripple on click, touch dot on tap |
|                | `showHighlight(page, box)`               | Promise<void>; box in CSS px                      |
|                | `hideHighlight(page)`                    | Promise<void>                                     |
| `capture.js`   | `startCapture(page, framesDir)`          | Promise<Capture>; CDP `Page.startScreencast`      |
|                | `captureTime(capture)`                   | seconds since first frame                         |
|                | `stopCapture(capture)`                   | Promise<Frame[]>                                  |
|                | `encodeFrames(frames, job, duration)`    | Promise<path> of `raw.mp4`, constant `job.fps`    |
| `cursor.js`    | `centerOf(box)`                          | Point                                             |
|                | `moveCursor(page, from, to)`             | Promise<Point> (= `to`); eased over `CURSOR.moveMs` |
| `actions.js`   | `getActionName(step)`                    | the one `STEP_ACTIONS` key in the step            |
|                | `runAction(ctx, step)`                   | Promise<{ box: Box \| null }>; box in CSS px      |
| `modifiers.js` | `applyBlur(ctx, step)`                   | Promise<void>; before the action                  |
|                | `applyWaits(ctx, step)`                  | Promise<void>; `waitFor`, then `pause`            |
|                | `collectZoom(ctx, step, start)`          | Promise<Zoom \| null>; box in CSS px              |
| `run.js`       | `runRecord(job)`                         | Promise<Timeline \| null>; writes `raw.mp4` + `timeline.json`; `null` in dry mode; `error.png` + throw on failure |

`overlay.js` also exports `showTouchDot(page, point)`. Internal helpers (not used outside `record/`): `overlay-script.js`, `device.js`, `targets.js`, `pointer.js`, `scroll.js`, `step.js`, `timeline.js`, `timing.js`. `launchBrowser` passes `--force-device-scale-factor` so mobile frames are captured at device resolution; `scale` is that factor. `hover` throws on mobile.

`run.js` resolves audio before opening the browser (skipped in dry mode), calls `ensureSession()` when `job.login`, and converts CSS px boxes to video px with `session.scale`. Step duration = max(action time, `audioDuration` + `STEP_TIMING.voicePaddingMs`); silent steps last `STEP_TIMING.silentStepMs` + `pause`.

## `inspect/`

| File          | Export                                   | Returns                                                   |
| ------------- | ---------------------------------------- | --------------------------------------------------------- |
| `elements.js` | `collectElements(page)`                  | Promise<[{ tag, text, selector, box }]>, box in CSS px    |
| `describe.js` | `describeElement(element, maxTextLength)`| runs in the page; `{ tag, text, candidates }`             |
| `replay.js`   | `replaySteps(session, job)`              | Promise<void>; actions and `waitFor`, no `pause`          |
|               | `waitForSettle(page)`                    | Promise<void>; network idle or `INSPECT.settleTimeoutMs`  |
| `run.js`      | `runInspect({ url, device, after })`     | Promise<void>; table, `build/inspect/<slug>.json` + `.png` |

## `edit/`

| File           | Export                                 | Returns                                             |
| -------------- | -------------------------------------- | --------------------------------------------------- |
| `zoom.js`      | `collectZooms(timeline, effects)`      | Zoom[] sorted, non-overlapping: step zooms, plus one per step box without a step zoom when `autoZoom`; a zoom starting before the previous one ends is dropped |
|                | `buildZoomFilter(zooms, viewport)`     | filter string for one video stream, output size = viewport |
| `subtitles.js` | `writeSubtitles(timeline, job)`        | Promise<path \| null>; `subtitles.ass`, `null` when no text |
| `audio-mix.js` | `buildAudioMix(timeline, effects)`     | `{ inputs: string[], filter, label } \| null`; `inputs` are quoted paths after video input 0, `label` is the mixed output pad |
| `run.js`       | `runEdit(job)`                         | Promise<path> of `edited.mp4`; graph in `graph.txt` |

## `frame/`

| File               | Export                                   | Returns                                         |
| ------------------ | ---------------------------------------- | ----------------------------------------------- |
| `load.js`          | `loadFrame(name)`                        | Promise<FrameConfig> merged over `FRAME_DEFAULTS`, asset paths absolute |
| `layout.js`        | `computeLayout({ canvas, video, frame, screen })` | `{ canvas, video: Box, chrome: Box \| null, image: Box \| null }` |
| `render.js`        | `renderBackground(frame, canvas, path)`  | Promise<path> PNG                               |
|                    | `renderChrome(frame, width, path)`       | Promise<path> PNG                               |
|                    | `renderSvg(svgPath, size, path)`         | Promise<path> PNG                               |
| `detect-screen.js` | `detectScreen(pngPath)`                  | Promise<Box & { radius: 0 }> transparent area   |
| `run.js`           | `runFrame(job)`                          | Promise<path> in `output/`; `frame: 'none'` copies `edited.mp4` at native size |

Internal helpers (not used outside `frame/`): `validate.js` (`validateFrame`), `html-shot.js` (`shootHtml`), `mask.js` (`renderMask`, `renderShadow`), `image-size.js` (`readImageSize`, `isSvg`), `graph.js` (`buildInputs`, `buildFilter`), `assets.js` (`framePaths`, `renderAssets`), `layout.js` also exports `chromeHeightFor`, `contentBox`. `computeLayout` reads `frame.imageSize` (natural image size), set by `run.js` when the frame has an `image`. Inside a screen rect the video is cover-scaled; the shadow applies only without `image`.
