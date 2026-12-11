# ClimateForest

Sources for **ClimateForest 3D Visualization** — 3D terrain, forest-stand, and pine blister rust visualization for Finnish Lapland, plus an in-progress Swedish edition (`se/`).

For end-user instructions, controls, pine blister rust simulator walkthroughs, and shareable URL query parameters (`?lat=&lon=&fid=`), see **[MANUAL.md](./MANUAL.md)** (or the printable **[MANUAL.pdf](./MANUAL.pdf)**).

## Repository layout

The deployed site consists of **standalone single-file HTML apps** (React via esm.sh CDN + Babel, no build step). These HTML files *are* the sources:

- `index.html` — close-up 3D terrain view, 500 m cells, MML 2 m DEM, forest stands (WMS/WFS)
- `stand.html` — single forest-stand view (opened from index.html's stand info window)
- `map.html` — regional view (MML WMTS orthophotos CC BY 4.0 via `key.php` + AWS Terrarium elevation; falls back cleanly to elevation colors without `key.php`)
- `key.php`, `search.php`, `config.example.php` — server-side PHP endpoints and config template for the MML API key and Finnish place-name geocoding (copy `config.example.php` to `config.php` outside your web root)
- `se/` — Swedish edition (index-se.html, stand-se.html, map-se.html + PHP proxies); data proxies are skeletons pending Lantmäteriet/Skogsstyrelsen API accounts, except `se-search.php` (OSM Nominatim, working)

## Production build (precompiled JSX, no in-browser Babel)

The HTML sources above still contain `type="text/babel"` blocks for easy editing. `build/build.mjs` turns them into production deployables:

```bash
node build/build.mjs . dist   # or: node build/build.mjs <srcDir> <outDir>
```

- Validates each page's `<head>` build marker (`<!-- build: <page> <N> (YYYY-MM-DD) -->`) and compiles the JSX offline with `@babel/standalone` 7.24.7 (auto-downloaded to `build/babel.min.js` on first run; Node 18+ required).
- Replaces each `text/babel` module with a plain `type="module"` script and removes the ~2.9 MB Babel CDN script — no in-browser transpilation at page load.
- The pinned `esm.sh` / `unpkg.com` import map stays as-is (`react` 18.3.1, `three` 0.160.0, `@react-three/fiber` 8.15.19, `@react-three/drei` 9.99.7, `geotiff` 2.1.0).
- Output: `dist/index.html`, `dist/stand.html`, `dist/map.html` — standalone drop-in files ready for any web server.

## Installation & Deployment

All internal links and fetches (`key.php`, `search.php`, `models/Tree_*.glb`, `index.html`, `stand.html`, `map.html`) use **relative paths**, so the app runs out of the box from any web root or subdirectory (e.g. `https://example.com/ClimateForest/`).

### Quick start — Regional view only (`map.html`)

`dist/map.html` runs on any static web server (Nginx, Apache, GitHub Pages, `npx serve dist`, or `python -m http.server`). Without `key.php` it renders with the built-in elevation color ramp; when `key.php` is present it automatically overlays **MML WMTS orthophotos** (CC BY 4.0, pre-downsampled z11–z14 tiles).

### Full installation — Close-up & Stand views (`index.html`, `stand.html`)

The Finnish 2 m DEM and geocoding endpoints require a free **MML (National Land Survey of Finland) API key** served via two tiny PHP endpoints (`key.php` and `search.php`), plus your own 3D tree GLB assets in `models/`.

1. **Verify PHP executes on your web host first** (before placing any API key on the server):
   ```bash
   echo '<?php echo "php-ok"; ?>' > /path/to/webroot/php-test.php
   ```
   Open `https://your-host/php-test.php` and confirm it prints `php-ok` (not raw PHP source), then delete `php-test.php`.
2. **Keep `config.php` outside the web root** — copy `config.example.php` to `../config.php` or `../../config.php` (automatically checked by `key.php` and `search.php`) and insert your MML API key so it can never be served as plain text if PHP is ever disabled.
3. **Clone or upload the project** to your web server:
   ```bash
   git clone https://github.com/FrostBit-Software-Lab-Lapland-UAS/ClimateForest.git
   ```
   Serve the precompiled **`dist/`** directory (recommended for mobile speed — no Babel download/transpile) or copy `dist/*.html` to your web root.
4. **Wire up the server-only files (`key.php`, `search.php`, `models/`)**:
   - Place `key.php`, `search.php`, and your `models/` folder (`Tree_<Pine|Spruce|Birch>_<S|M|L>_<LOW|MEDIUM|HIGH>.glb`) alongside the deployed HTML files — or keep them in a separate directory outside the git checkout and symlink them into `dist/`:
     ```bash
     cd ClimateForest/dist
     ln -s /path/to/terrain-assets/key.php .
     ln -s /path/to/terrain-assets/search.php .
     ln -s /path/to/terrain-assets/models .
     ```
   - Ensure outbound HTTPS from PHP is enabled (`curl` or `allow_url_fopen`) so `search.php` can reach the MML geocoding API.
5. **Split hosting (e.g. GitHub Pages + external web host for PHP & GLBs):**
   Copy `site-config.example.json` to `site-config.json` alongside the deployed HTML files and set your external base URLs:
   ```json
   {
     "apiBase": "https://api.example.com/climateforest",
     "modelsBase": "https://assets.example.com/climateforest"
   }
   ```
   - `apiBase` prefixes `key.php` and `search.php` (used by `index.html`, `stand.html`, and `map.html`).
   - `modelsBase` prefixes `models/Tree_*.glb` (used by `index.html` and `stand.html`).
   - Both fields are optional and default to `""` (relative paths) when `site-config.json` is absent. Ensure your external host serves over HTTPS with `Access-Control-Allow-Origin` for your static site origin.
   - **GitHub Pages automation:** `.github/workflows/pages.yml` automatically builds `dist/` and deploys to GitHub Pages on every push to `main` (set repository **Settings → Pages → Source: GitHub Actions** and optionally define `API_BASE` / `MODELS_BASE` under **Settings → Secrets and variables → Actions → Variables** to auto-generate `dist/site-config.json`).
6. **Updating after new builds**:
   Pull or re-upload the updated `dist/*.html` files and verify the live version by checking line 6 (`<!-- build: <page> <N> (YYYY-MM-DD) -->`) via `view-source`.

## License & Data Attribution

### Source code (MIT)

The source code in this repository is licensed under the [MIT License](./LICENSE).

### 3D tree models (not included in repository)

The 3D tree model assets (`models/Tree_<Pine|Spruce|Birch>_<S|M|L>_<LOW|MEDIUM|HIGH>.glb`) are **not included** in this repository and are **not covered** by the MIT license. Deployers must supply their own compatible GLB tree models in `models/` and comply with whatever licenses apply to those assets.

### Third-party open data & services

The MIT license applies to the application code only. Running or deploying the viewer streams live third-party data subject to each provider's own license and attribution terms:

- **Maanmittauslaitos (National Land Survey of Finland)** — *Korkeusmalli 2 m* (WCS), *Maastotietokanta* (OGC API Features), and *Ortokuva* WMTS orthophotos (`map.html`): **CC BY 4.0** (free API key required via server-side `key.php`).
- **Suomen metsäkeskus (Finnish Forest Centre)** — open forest stand data (*metsävaratieto*, WFS `v1:stand`): **CC BY 4.0** (no API key required).
- **EOX `s2cloudless-2020`** (currently used only in the experimental Swedish preview `se/map-se.html`): **CC BY-NC-SA 4.0 (Non-Commercial)**. Commercial deployments must omit `se/map-se.html`, acquire a commercial EOX license, or swap its imagery tile source. Required attribution:
  > *EOxCloudless https://cloudless.eox.at by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2020)*
- **AWS Terrain Tiles (Mapzen Terrarium)** in `map.html` and `se/map-se.html`: source-dependent open elevation mosaic (including Copernicus EU-DEM in Europe and NASA/USGS SRTM & NOAA ETOPO1 globally — see [Tilezen Joerd attribution guidelines](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)).
- **OpenStreetMap Nominatim** (`se/se-search.php`): **ODbL** + [Nominatim Usage Policy](https://operations.osmfoundation.org/policies/nominatim/) (max 1 req/s; set your own contact email in `se-config.php`).
- **Blister rust scenarios** (`stand.html`): synthetic simulation parameters calibrated to published **Luke (Natural Resources Institute Finland) / Kaitera et al.** *Cronartium pini* (*tervasroso*) studies for educational/visualization purposes only.
- **CDN libraries**: `react`, `react-dom`, `three`, `@react-three/fiber`, `@react-three/drei`, `geotiff`, and `@babel/standalone` (build-time) are all MIT-licensed.
