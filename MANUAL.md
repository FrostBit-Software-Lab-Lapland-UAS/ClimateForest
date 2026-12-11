# ClimateForest 3D Visualization — User Manual

Interactive 3D terrain, forest-stand, and pine blister rust (*Cronartium pini* / *tervasroso*) visualization tool for Finnish Lapland, built on open Finnish geospatial data (National Land Survey of Finland / Maanmittauslaitos and Finnish Forest Centre / Suomen metsäkeskus).

---

## 1. The Three Views

The website consists of three linked pages:

| Page | Purpose | Best for |
|---|---|---|
| **`map.html`** | **Regional 3D view** — wide-area elevation with MML aerial orthophotos | Getting oriented in Lapland, finding a region, and jumping to any spot |
| **`index.html`** | **Close-up terrain & forest stands** — 500 m cells, 2 m elevation model, stand borders, roads, streams, buildings, and 3D trees | Browsing neighboring forest stands and choosing a stand to inspect |
| **`stand.html`** | **Single forest stand & simulation view** — full 2 m DEM, high-detail 3D trees, walk mode, forest operations, and pine blister rust simulator | Walking inside a specific forest stand, demonstrating rust outbreaks, management, and stem cankers |

All three pages link to one another from the navigation dock so you can move seamlessly between regional, area, and single-stand views.

---

## 2. Sharing Direct Links (URL Parameters for Emails & Presentations)

You can link directly to any location or specific forest stand in emails, slides, or reports using URL query parameters.

> **Quickest way to get a link:** Open the site, search for a place or click a forest stand / case study, and copy the URL directly from your browser's address bar — the app updates `?lat=...&lon=...` (and `&fid=...` on `stand.html`) automatically.

### Supported URL Parameters

| Page | Parameters | Required | Description |
|---|---|---|---|
| **`map.html`** | `lat`, `lon` | Optional | Centers the regional 3D map on the given WGS84 latitude and longitude (decimal degrees). |
| **`index.html`** | `lat`, `lon` | Optional | Loads the 500 m close-up 3D terrain and forest stands around the given WGS84 coordinates. |
| **`stand.html`** | `lat`, `lon` | Optional | Loads the terrain at the given WGS84 coordinates and selects the forest stand containing that point. |
| **`stand.html`** | `fid` | Optional *(with `lat`/`lon`)* | Exact Metsäkeskus WFS feature ID (e.g. `stand.24022641`). Guarantees the exact stand is selected even where neighboring estates share a stand number or have overlapping borders. |

*Notes:*
- Coordinates use **WGS84 decimal degrees** with a dot decimal separator (e.g. `lat=66.5039&lon=25.7294`), the same format copied from Google Maps or Karttapaikka.
- If no URL parameters are provided, the top-left panel expands automatically so the search box and presets are immediately visible.

### Ready-to-Use Email Links

Direct links to the deployed site (`https://frostbit-software-lab-lapland-uas.github.io/climateforest`):

- **Regional overview — Rovaniemi / Ounasvaara:**
  ```text
  https://frostbit-software-lab-lapland-uas.github.io/climateforest/map.html?lat=66.503900&lon=25.729400
  ```
- **Close-up forest stands — Syväsenvaara, Rovaniemi:**
  ```text
  https://frostbit-software-lab-lapland-uas.github.io/climateforest/index.html?lat=66.559223&lon=25.860784
  ```
- **Specific forest stand (exact WFS `fid`) — Kemijärvi fertile pure pine (`stand.24022641`):**
  ```text
  https://frostbit-software-lab-lapland-uas.github.io/climateforest/stand.html?lat=66.750509&lon=27.370940&fid=stand.24022641
  ```
- **Specific forest stand — Sodankylä young pole pine (`stand.41374131`):**
  ```text
  https://frostbit-software-lab-lapland-uas.github.io/climateforest/stand.html?lat=67.428352&lon=26.629639&fid=stand.41374131
  ```
- **Specific forest stand — Rovaniemi mixed pine–birch (`stand.28504916`):**
  ```text
  https://frostbit-software-lab-lapland-uas.github.io/climateforest/stand.html?lat=66.559223&lon=25.860784&fid=stand.28504916
  ```
- **Specific forest stand — Sodankylä 5.2 ha mature stand for split comparison & trail (`stand.41375531`):**
  ```text
  https://frostbit-software-lab-lapland-uas.github.io/climateforest/stand.html?lat=67.430011&lon=26.612327&fid=stand.41375531
  ```

---

## 3. Navigation & Controls

### Orbit Mode (Default Aerial View)
- **Desktop:**
  - **Left-click + drag:** Rotate camera around the scene.
  - **Right-click + drag** (or **Shift + drag**): Pan across the terrain.
  - **Mouse wheel:** Zoom in / out.
- **Touch / Mobile:**
  - **One-finger drag:** Rotate.
  - **Two-finger pinch:** Zoom.
  - **Two-finger drag:** Pan.
- **Compass dial:** Click or tap the compass at any time to smoothly rotate the camera to **face North**.

### Walk Mode (First-Person at 1.7 m Eye Height)
Available in **`index.html`** and **`stand.html`** via the **Walk** button:
- **Move forward / backward:** `W` / `S` or `↑` / `↓` arrow keys (desktop), or press and hold the on-screen walk buttons (mobile & desktop).
- **Look around:** Click/touch and drag anywhere on the 3D scene.
- **Face North:** Tap the compass dial.
- **Exit Walk Mode:** Click **Exit walk** to return to aerial orbit view.

### Demo / Screen-Recording Mode (Clean Fullscreen Capture)
Available on all three pages for clean screenshots and presentations:
- Press **`H`** on the keyboard, or click the small **viewfinder icon** in the top-left dock header (also available under **Settings → Hide UI (demo mode)**).
- Optional setting: **Hide signs/pins** hides floating 3D callout badges and town pins for pure 3D footage.
- To restore the interface, press **`H`** again or click the faint restore button in the **bottom-right corner**.

---

## 4. Page-by-Page Guide

### A. Regional View (`map.html`)
1. **Find a location:** Use the **Search a place in Finland** box (e.g. *Sodankylä*, *Kemijärvi*, *Inari*) or select a preset.
2. **Jump into 2 m close-up terrain:** **Press and hold (~1 second)** anywhere on the 3D regional terrain to drop a marker and open that exact coordinate in `index.html`.
3. **Mobile / slow connections:** Open **Settings** and enable **Low-bandwidth orthophotos (`z11/z13`)** (enabled automatically on touch devices) to reduce tile downloads and memory usage.

### B. Close-Up Forest Stands (`index.html`)
1. **Load an area:** Search any Finnish place name in the **Area** tab (or open a `?lat=&lon=` link).
2. **Inspect a stand:** Click/tap any forest stand polygon on the terrain to highlight it and open its details in the **Stand** tab (species proportions, mean height, stem count, age, area, and site fertility).
3. **Open single-stand detail:** In the **Stand** tab, click **Open stand view** to jump straight to `stand.html` with that exact stand selected (`lat`, `lon`, and `fid`).
4. **Layers & appearance:** Use the **Settings** tab to switch Light/Dark theme and toggle trees, shadows, stand borders, roads, streams, and buildings.

### C. Single Forest Stand & Blister Rust Simulator (`stand.html`)
`stand.html` renders the selected stand on the full 2 m elevation model with three LOD tiers of 3D pine, spruce, and birch models (`LOW`, `MEDIUM`, and close-up `HIGH`).

- **Area tab:**
  - Search any Finnish place, or launch one of the **4 verified Lapland open-data case studies** (Kemijärvi fertile pure pine, Sodankylä young pole stand, Rovaniemi mixed pine–birch, and Sodankylä 5.2 ha mature stand) with calibrated outbreak presets.
- **Stand tab:**
  - Shows live Metsäkeskus WFS stand properties, tree count breakdown, and quick shortcuts to **Walk mode** and **Inspect stem canker close-up**.
- **Data tab** *(all edits are in-memory for visualization only — nothing is written back to external databases)*:
  - **Forest operations:** Simulate thinning, selection cutting, clear-cutting, or reset to the original WFS inventory.
  - **Stand sliders:** Adjust species composition (Pine / Spruce / Birch), mean height, and stem density in real time with 3D/2D visual feedback.
  - **Pine Blister Rust (*Cronartium pini* / *tervasroso*):**
    - **Severity & Time-lapse:** Toggle the outbreak on, adjust direct severity (`0–100%`), scrub or press **Play** across **0–20 years** of spread (accelerated near creeks/ditches), or pick quick presets (`Endemic (NFI)`, `Active 35%`, `Epidemic 65%+`, `Humid creek`, `Fertile surge`, `Dry heath`).
    - **Management interventions:** Compare `No management`, `Lower-bole branch pruning` (visually removes lower 2–3 m branches), `Alternate-host removal` (slows spread rate), or `Pruning + Host removal`.
    - **Post-outbreak succession:** Preview `+10 yr`, `+20 yr`, and `+50 yr` regeneration profiles (`Boreal natural`, `Fertile birch pioneer burst`, `Mixed buffer`, `Dry heath pine collapse`) or reset to `WFS`.
    - **Split-stand comparison:** Divide the stand along the spread axis into **Untreated** vs. **Managed** halves with an adjustable divider position and independent year sliders.
    - **Walk-mode infestation trail:** Enable the terrain-draped trail (`Healthy → Flagging → Mortality pocket`), jump between stops, or use **Guided auto-walk**.
    - **🔍 Inspect stem canker close-up (1.3 m):** Positions the walk camera directly facing an infected pine's sculpted eye-level *Cronartium pini* resinous stem canker (with blackened tar fissures, glossy amber/cream resin droplets, and orange aecial blister clusters). Walking away automatically restores normal 70° walk FOV.
- **Settings tab:**
  - Toggle theme, 3D layers, shadows, **Visual change effects (particles & 2D cues)**, and Demo/recording mode.

---

## 5. Tips & Troubleshooting

- **Mobile devices:** Touch devices automatically cap tree models at `MEDIUM` LOD, cap maximum tree count, and enable low-bandwidth regional orthophotos for smooth performance.
- **Data edits are temporary:** Changes in `stand.html`'s **Data** tab exist only in browser memory; reloading the page or clicking **Reset to WFS** restores the original Metsäkeskus open forest data.
- **Data sources:** Elevation, topographic features, and orthophotos are streamed live from Maanmittauslaitos (CC BY 4.0) and forest stand inventories from Suomen metsäkeskus (CC BY 4.0). Blister rust scenarios are educational/visualization simulations calibrated to published Luke / Kaitera et al. *Cronartium pini* literature.
