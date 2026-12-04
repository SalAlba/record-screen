# CLAUDE.md — record-screen

Read `PRD.md` before any change. It is the source of truth for scope, config formats and the module map.

## Project

- Node.js ESM (`"type": "module"`), pnpm, Node 20.6+.
- Playwright (Chromium) + ffmpeg. Allowed dependencies: `playwright`, `pngjs`. Ask before adding any other.
- Separate project, not part of the naanaa repo.
- Must run on Windows, macOS and Linux.

## Code rules

- Keep code simple. Readable over clever. No over-engineering.
- No comments. Ever. Names must explain the code.
- No classes. No `this`. No `function` declarations.
- Arrow functions only: `export const fn = async (a, b) => {}`.
- Small functions, one job each. Extract a function instead of nesting.
- Max 100 lines per file. Split into a new file before reaching it.
- One responsibility per file. Follow the module map in `PRD.md`.
- Named exports only. No default exports.
- `const` by default, `let` only when reassigned. No `var`.
- `async/await`. No `.then()` chains.
- Early returns over nested `if`/`else`.
- Plain objects and arrays. No generic helpers or abstractions for one use.
- Pass data as arguments. No global mutable state outside `src/record/run.js` timeline collection.

## Constants and env

- `src/constants.js` is the only file that reads `process.env`.
- All paths, defaults, ratios, device profiles and magic numbers live in `src/constants.js` or `src/constants/<module>.js` (module tuning values, no env).
- `src/constants.js` re-exports every `src/constants/*.js` file. Other files import only from `src/constants.js`. No hardcoded paths or numbers elsewhere.
- Never log or write secrets.

## Naming

- Files: kebab-case (`audio-mix.js`).
- Functions and variables: camelCase, verbs for functions (`loadTutorial`, `buildZoomExpression`).
- Constants: UPPER_SNAKE_CASE.

## ffmpeg

- Build commands as arrays joined with spaces in `src/utils/ffmpeg.js`.
- Write filter graphs to a file in `build/` and pass with `-filter_complex_script`.
- Quote every path. Use forward slashes.
- Use `-preset veryfast` unless best quality is requested.

## Errors

- Fail fast with a clear message: what failed, which step id, what to check.
- Missing audio is a warning, not an error.
- On recording failure save `error.png` in the build folder.

## Workflow

- Ask before writing code when the request is ambiguous.
- Change only the files the task needs. No unrelated rewrites or reformatting.
- Work from the current files on disk, not from memory of earlier versions.
- After a change, run `pnpm make <tutorial> --lang ar --dry` and a full `pnpm make` on `tutorials/example.json`.
- Update `PRD.md` when behavior or config formats change.
- Keep answers short and direct.

## Build order

Implement v1 in this order. One step = one commit.

1. Project setup: `package.json`, `.gitignore`, `.env.example`, `config.json`, folders
2. `src/constants.js`, `src/utils/*`
3. `src/cli.js`, `src/pipeline.js` (stages as stubs)
4. `src/config/load.js`
5. `src/auth/*`, `pnpm run login`
6. `src/audio/*` (folder, cache, ElevenLabs, tags)
7. `src/record/browser.js`, `capture.js`, `overlay.js`, `cursor.js`
8. `src/record/actions.js`, `modifiers.js`, `run.js`, `timeline.json`
9. `--dry` mode
10. `src/edit/*` voice mix, then zoom, then subtitles, then sounds
11. `src/frame/*` background + padding, then browser chrome, then PNG/SVG + auto screen, then ratios
12. `tutorials/example.json`, README usage
13. `src/inspect/*`, `pnpm inspect`

After each step: run the checks from Workflow, then commit.

## Subagents

- Steps 1–4 are done by the main agent, sequentially. In step 3 the main agent also writes `docs/contracts.md`: every exported function signature per module and the `timeline.json` schema.
- Steps 5, 6, 7–8, 10 and 11 run in parallel with the `module-builder` subagent, one module folder each.
- Subagents never commit and never edit outside their folder.
- The main agent runs `code-reviewer` on each finished module, fixes issues, then commits that module alone.
- Step 13 can run in parallel with the modules (folder `inspect`).
- Steps 9 and 12 and the final integration are done by the main agent after all modules are committed.
- If two modules need a shared change, the main agent makes it in `constants.js` or `utils/`, commits it first, then continues.

## Git

- Conventional Commits: `type(scope): short summary`, lowercase, imperative, max 72 chars.
- Types: `feat`, `fix`, `refactor`, `docs`, `chore`, `test`, `perf`, `style`, `build`.
- Scope = module folder: `record`, `edit`, `frame`, `audio`, `auth`, `config`, `cli`, `utils`, `inspect`, `tutorials`.
- Examples:
  - `feat(audio): add elevenlabs fallback with cache`
  - `fix(record): wait for selector before zoom`
  - `refactor(frame): split layout math from render`
  - `docs: update prd step modifiers`
  - `chore: add gitignore and env example`
- One logical change per commit. Commit after every build step.
- `git add` only the files of that step. Never `git add -A` with untracked secrets.
- Never commit `.env`, `auth.json`, `.cache/`, `build/`, `output/`, audio or video files.
- Never push, amend pushed commits or rewrite history without asking.

## Commands

```bash
pnpm make <tutorial> --lang ar --frame teal --ratio 9:16
pnpm record <tutorial> --lang ar
pnpm run edit <tutorial> --lang ar
pnpm frame <tutorial> --lang ar --frame teal --ratio 1:1
pnpm run login
pnpm make <tutorial> --lang ar --dry
```

## Git-ignored

`.env`, `auth.json`, `.cache/`, `build/`, `output/`, `audio/`, `assets/`, `video/`, `node_modules/`

## Permissions

- `.env` and `auth.json` are unreadable by design. Use `.env.example` for variable names.
- Adding or removing dependencies, pushing, deleting files and web access require approval.