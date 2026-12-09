# Terrain Viewer — Project Rules

Project instructions for the North Finland Terrain Viewer and its Swedish edition (`se/`). For architecture, build history, and pine blister rust simulation details, see [DEV-NOTES.md](./DEV-NOTES.md) and the `terrain-viewer-dev` skill in [.agents/skills/terrain-viewer-dev/SKILL.md](./.agents/skills/terrain-viewer-dev/SKILL.md).

## Pages and Build Markers

All 6 pages use one standardized `<head>` build marker directly after `<meta name="viewport">`: `<!-- build: <page> <N> (YYYY-MM-DD) -->` (enforced by `build/build.mjs`).

- **`index.html`** (`<!-- build: index N (YYYY-MM-DD) -->`, legacy `c1`–`c65`) — close-up 3D terrain view, 500 m cells, MML 2 m DEM via WCS `korkeusmalli_2m` with `&scaleSize=x(50)&scaleSize=y(50)` (10 m view).
- **`stand.html`** (`<!-- build: stand N (YYYY-MM-DD) -->`, legacy `s1`–`s47`) — single-forest-stand view opened from `index.html`; full 2 m DEM; includes pine blister rust simulation, procedural stem cankers, split comparison, walk trail, and 3D/2D change effects.
- **`map.html`** (`<!-- build: map N (YYYY-MM-DD) -->`, legacy `v14.1`–`v14.32`) — regional view (MML WMTS `ortokuva` CC BY 4.0 via `key.php` + AWS Terrarium elevation; falls back to elevation color ramp without `key.php`).
- **`se/index-se.html`, `se/stand-se.html`, `se/map-se.html`** (`<!-- build: <page>-se N (YYYY-MM-DD) -->`) — Swedish edition; data proxies are skeletons pending Lantmäteriet/Skogsstyrelsen API accounts except `se-search.php`.
- **Bump the in-file build marker on every build** (`<page> <N>` + date).

## Coding & Architecture Conventions

- **Copy-pasted shared components**: `DockWindow`, `CompassDial`, `Forests` pipeline, walk controls, etc. are copy-pasted across `index.html`, `stand.html`, and `map.html`. Check whether a bug fix or improvement applies to all three pages and edit each file individually (never reuse line numbers across files).
- **In-memory edits only**: Changes in `stand.html`'s Data tab and rust simulation are view-only/in-memory unless explicitly requested otherwise.
- **No cone fallbacks for trees**: GLB models load from `models/` with LOW LOD fallback; keep hard failures rather than cone placeholders.
- **UTF-8 / Finnish characters**: Source files contain Finnish `ä`/`ö`. After edits, verify there is no mojibake (`Â`, `Ã`) and that real `ä`/`ö` characters are preserved.
- **Data-driven debugging**: Diagnose data/API bugs against live endpoints (e.g., MML WCS supports `format=text/plain` ASCII grid; Metsäkeskus WFS requires no key) before theorizing about client code.

## Verification, Git Auto-Push & Delivery Workflow

- **Verify before committing**:
  1. Syntax-check the `<script type="text/babel" data-type="module">` block (using local Node + `@babel/standalone` via `build/build.mjs` or a Babel parse check) so broken JSX is never pushed.
  2. Check modified files for UTF-8 mojibake (`Â`, `Ã`) and confirm `git diff` is clean and minimal.
- **Automatic push to `main` while developing**:
  - After making and verifying changes during development, automatically commit (single atomic commit per logical build/change, noting bumped build markers in the commit message) and push to `origin/main`.
  - Update the newest-first timeline in [DEV-NOTES.md](./DEV-NOTES.md) when cutting a new build.
- **Precompiled `dist/` build**: Run `node build/build.mjs .. ../dist` from `build/` (or `node build/build.mjs . dist` from repo root) when updating precompiled production builds.
- **Production deployment**: Deploy the precompiled `dist/` files to any static/PHP web host (see [README.md](./README.md)); verify live versions by checking the `<head>` build marker via `view-source` (not file size on disk).
- **External assets**: 3D tree GLB models (`models/Tree_*.glb`) are never committed to the repository and are hosted separately alongside deployed HTML files.
