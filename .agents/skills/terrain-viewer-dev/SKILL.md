---
name: terrain-viewer-dev
description: >-
  Use for any work on the North Finland Terrain Viewer and Swedish edition:
  index.html, stand.html, map.html, se/*, the precompiled dist build
  (build/build.mjs), GitHub auto-push, deployment verification, or bug fixes
  and performance/feature work in the React Three Fiber terrain and forest apps.
---

# Terrain Viewer Development (`terrain-viewer-dev`)

Operational runbook and conventions for developing and delivering the North Finland Terrain Viewer (`origin/main`).

For full architecture notes, build timeline (`c63`/`s41`/`v14.30` and earlier), and pine blister rust simulation math, read [DEV-NOTES.md](../../../DEV-NOTES.md).

## Pages and Version Markers

All 6 pages use one standardized `<head>` build marker directly after `<meta name="viewport">`: `<!-- build: <page> <N> (YYYY-MM-DD) -->` (validated by `build/build.mjs`).

- **`index.html`** (`<!-- build: index N (YYYY-MM-DD) -->`, legacy `c1`–`c65`) — close-up 3D terrain view, 500 m cells, MML 2 m DEM via WCS `korkeusmalli_2m` + `&scaleSize=x(50)&scaleSize=y(50)` (10 m view).
- **`stand.html`** (`<!-- build: stand N (YYYY-MM-DD) -->`, legacy `s1`–`s47`) — single-forest-stand view opened from `index.html`; full 2 m DEM; includes pine blister rust simulation, procedural cankers, split comparison, walk trail, and 3D/2D change effects.
- **`map.html`** (`<!-- build: map N (YYYY-MM-DD) -->`, legacy `v14.1`–`v14.32`) — regional view (MML WMTS `ortokuva` CC BY 4.0 via `key.php` + AWS Terrarium elevation; falls back to elevation colors without `key.php`).
- **`se/index-se.html`, `se/stand-se.html`, `se/map-se.html`** (`<!-- build: <page>-se N (YYYY-MM-DD) -->`) — Swedish edition; PHP proxies are skeletons except `se-search.php` (OSM Nominatim).

## Source of Truth and Delivery Routes

1. **Git repository (`origin/main`)** — Primary source of truth for HTML sources, `build/build.mjs`, `dist/`, `se/`, `AGENTS.md`, `.agents/`, and `DEV-NOTES.md`.
   - While developing, automatically commit verified changes in an atomic commit and `git push origin main`.
   - 3D tree GLB assets (`models/Tree_*.glb`) are **never** committed to the repo; they are hosted separately alongside deployed builds.
2. **Precompiled `dist/` build** — `build/build.mjs` compiles `<script type="text/babel" data-type="module">` blocks offline with `@babel/standalone` 7.24.7 and removes the ~2.9 MB Babel CDN tag:
   ```powershell
   node build/build.mjs . dist
   ```
   (Run from the repo root, or `node build.mjs .. ../dist` from `build/`. Downloads `build/babel.min.js` on first run if missing.)
3. **Deployment** — Deploy `dist/` to any static/PHP web host with `key.php`, `search.php`, and `models/` placed alongside or symlinked into `dist/` (and `config.php` kept outside the web root — see [README.md](../../../README.md)). After deploy, verify the live version by checking the `<head>` build marker via `view-source` ("size on disk" is block-rounded and unreliable).

## Verification Checklist (Every Build)

1. **Bump build marker** in `<head>` (`<!-- build: <page> <N> (YYYY-MM-DD) -->`, directly after `<meta name="viewport">`).
2. **Verify JSX syntax** before pushing:
   - Run `node build/build.mjs . dist` (validates build markers + compiles via `@babel/standalone`) and syntax-check compiled `dist/*.html` modules with `node --check`.
3. **Verify UTF-8 encoding**:
   - Check changed files for mojibake (`Â`, `Ã`) and confirm Finnish `ä`/`ö` remain intact.
4. **Update `DEV-NOTES.md`** timeline (newest first) with the build number, date, summary, and commit hash if applicable.
5. **Commit & push to `origin/main`** (`git status`, `git diff --stat`, `git add ...`, `git commit`, `git push origin main`).

## Project Conventions

- **Shared copy-pasted components**: `DockWindow`, `CompassDial`, `Forests` pipeline, and walk-mode controls are duplicated across `index.html`, `stand.html`, and `map.html`. When fixing a shared bug or optimizing shared code, check all three pages and apply edits per-file.
- **In-memory/view-only pattern**: `stand.html` Data tab and rust simulation state live at the `App` level in memory (never written back to WFS or `localStorage` unless explicitly requested).
- **Data-driven debugging**: Query live APIs directly (MML WCS supports `format=text/plain` ASCII grid; Metsäkeskus WFS requires no key) before guessing about upstream schemas or values.
- **Large single-file HTMLs**: `index.html` (~3.6k lines) and `stand.html` (~4.7k lines) exceed single-read limits — read targeted line ranges and use targeted edits rather than rewriting entire files.
