# Metal Style Generator

[Українська](README.md) · **English**

A script for **Adobe Illustrator** that creates **vector metallic typography** and **metallic moulding frames** in seconds — gold, silver, chrome, bronze — for diplomas, certificates, letters of thanks, invitations and print.

Everything the script creates is ordinary Illustrator vector artwork: you can edit it, scale it without loss of quality, print and export it.

The interface is available in **Ukrainian** (default) and **English** — switch it at the bottom of the script window (**Українська / English**) or the panel (**UA | EN**).

## Examples

<p align="center">
  <a href="example/diploma-gold.png"><img src="example/diploma-gold.png" width="32%" alt="Diploma — gold, rosette corners"></a>
  <a href="example/certificate-chrome.png"><img src="example/certificate-chrome.png" width="32%" alt="Certificate — chrome, diamond corners"></a>
  <a href="example/thanks-bronze.png"><img src="example/thanks-bronze.png" width="32%" alt="Letter of thanks — bronze, rounded frame"></a>
</p>
<p align="center">
  <b>Diploma</b> — gold, rosette corners ·
  <b>Certificate</b> — chrome, diamond corners ·
  <b>Letter of thanks</b> — bronze, rounded frame
</p>

Full-size PNGs are in the [`example/`](example/) folder.

---

## Features

### Metals
Classic gold · Bright gold · Champagne · Antique gold · Rose gold · **Silver** · **Chrome** · **Bronze**

Chrome has its own gradient ("sky — dark horizon — ground"), like real chrome-plated metal.

### Text
- **Cast metal look**: dark outer outline, bevelled rim with a bright upper edge, a thin bevel line, a vertical gradient on every letter, and depth (extrusion).
- **Glints exactly on the stems** — the script analyses the shape of every letter and places glints on its real vertical stems, not at random.
- **Auto-kerning** — letters with a thick rim don't merge: the script measures the real distance between outlines and spaces only the pairs that need it.
- **Up to 4 lines**, each with its own size (e.g. "DIPLOMA" at 110 pt and "for first place" at 30 pt).
- **Any installed font** — search by name, then choose the family and style.
- **Selected text** — type text in your layout in your own font, select it and run the script: it turns exactly that text into metal, in the same place.
- Optional **soft warm glow** around the letters.
- A hidden **editable copy of the text** is kept in the group.

### Frame
- A moulding built from a profile of dozens of bands → true **mitred corners** on any shape.
- Glints along the outline (rotated to follow each side), metal "brush strokes", directional light.
- **Size**:
  - **fit to artboard** — the frame automatically follows the active artboard (A4, A3, any other);
  - **custom** — you choose the **shape** and the **size in mm**.
- **Shapes** (custom size): **rectangle**, **rhombus**, **circle / oval**, **polygon** (3–24 sides: triangle, hexagon, octagon…).
- **Quick formats**: A3, A4, A5, A6, DL, 200 and 150 mm squares, 150 and 100 mm circles; the **⇄** button swaps portrait / landscape.
- **Fit the artboard** to a frame of the given size (+ margin) — a ready layout of the right format at once.
- **Corners / ornaments**: square, rounded (with a radius), **chamfered** (cut at 45°, with a chamfer size — like a banner), diamonds, rosettes, squares. Rounded and chamfered are for rectangles. On a rhombus and polygons the ornaments sit on the vertices; on a circle — at the top, bottom, left and right.
- **Double keyline** — a thin inner moulding of the same shape.
- **Text auto-fit**: when text and frame are created together, text that is too large is scaled down automatically to fit inside the frame (taking the shape into account — rectangle, circle, rhombus, polygon).

### Background
- **No background** (transparent) by default.
- A **solid colour** or a two-colour **gradient**: top to bottom, left to right, diagonal or radial (from the centre).
- **Area**: **inside the frame** (following its shape — rectangle, chamfered corners, rhombus, circle, polygon) or the **whole artboard**.
- Pick colours with the **system colour picker** ("Pick…") or type a **HEX** code (`#6A2C91`); a swatch is shown next to it.
- **Ready colours**: royal purple, navy, burgundy, emerald, graphite, ivory.
- The background goes to the very bottom of the layer, under the text and frame.

### Print
- In **CMYK documents** colours are converted correctly for print.
- **Foil layer** — a separate "Фольга — тиснення" (foil stamping) layer with exact silhouettes of the text, frame and corners, filled with the **Foil** spot colour (overprint). It is a ready plate for foil stamping at the print shop. After creation the layer is hidden so it doesn't cover the metal on screen.
- **300 dpi PNG** export with a transparent background.

### Convenience
- **Presets**: "Diploma A4", "Certificate of Merit", "Letter of Thanks", "Certificate", **"Custom"** (enables a custom frame shape and size) + your own ("Save as…").
- The script **remembers all settings** from the last run.
- **Apply** — the result appears at once and the window stays open; pressing it again replaces the previous result. Handy for trying metals and settings.
- **Replace the result of the previous run** — no need to delete the old version by hand.
- **Two interface languages**: Ukrainian (default) and English.

---

## Installation

Requires **Adobe Illustrator** (tested with Illustrator 2026 on macOS). The script is written in ExtendScript and should also work in the Windows version.

### Option 1 — in the Illustrator menu (recommended)

Copy `Metal_Style_Generator.jsx` into Illustrator's scripts folder and restart Illustrator. The script will appear under **File → Scripts → Metal Style Generator**.

**macOS** (in Terminal; asks for an administrator password):
```bash
sudo cp "Metal_Style_Generator.jsx" \
  "/Applications/Adobe Illustrator 2026/Presets.localized/en_GB/Scripts/Metal Style Generator.jsx"
```
> The language folder name (`en_GB`, `en_US`, `uk_UA`…) depends on your Illustrator language — check which one exists in `Presets.localized/`.

**Windows** (copy the file; administrator rights required):
```
C:\Program Files\Adobe\Adobe Illustrator 2026\Presets\<language>\Scripts\
```

> When Illustrator is upgraded to a new version (e.g. 2027), it is installed into a new folder — copy the script again. Copy it again after updating the script too.

To use the script in English, open it and choose **English** in the language selector at the bottom of the window. The window reopens in English and remembers the choice.

### Option 2 — panel (like Image Trace)

A persistent panel that docks with other Illustrator panels and collapses to an icon. Change the metal, the background colour or the frame size, press **Apply**, and the result is rebuilt — no need to reopen a window each time.

<p align="center">
  <a href="example/panel.png"><img src="example/panel.png" width="90%" alt="The Metal Style Generator panel in Illustrator"></a>
</p>

#### Installing on macOS (automatic)

1. Download the repository: on GitHub **Code → Download ZIP** and unzip it, or
   ```bash
   git clone https://github.com/qdua/metal_style_generator.git
   ```
2. Open **Terminal**, go to the repository folder and run the installer:
   ```bash
   cd metal_style_generator
   bash panel/install.sh
   ```
3. **Restart Illustrator** (quit it completely and open it again).
4. Open the panel: **Window → Extensions → Metal Style Generator**.

What `install.sh` does:
- copies the panel to `~/Library/Application Support/Adobe/CEP/extensions/com.metalstylegenerator.panel/` and puts the `Metal_Style_Generator.jsx` engine next to it;
- enables unsigned extensions (`PlayerDebugMode`). Without it, Illustrator doesn't show third-party panels that aren't signed with an Adobe certificate. No administrator password is needed.

#### Installing manually (macOS and Windows)

1. Create a folder named `com.metalstylegenerator.panel` in the extensions folder:
   - **macOS**: `~/Library/Application Support/Adobe/CEP/extensions/`
   - **Windows**: `%APPDATA%\Adobe\CEP\extensions\` (paste this path into the File Explorer address bar)
2. Copy the **contents** of the repository's `panel/` folder into it (`CSXS`, `css`, `icons`, `js`, `jsx`, `index.html`).
3. Copy `Metal_Style_Generator.jsx` from the repository root into its `jsx/` subfolder.
   You should end up with `…/com.metalstylegenerator.panel/jsx/Metal_Style_Generator.jsx` next to `host.jsx`.
4. Enable unsigned extensions:
   - **macOS** (Terminal):
     ```bash
     for v in 9 10 11 12 13; do defaults write com.adobe.CSXS.$v PlayerDebugMode 1; done
     ```
   - **Windows** (`cmd` command prompt):
     ```
     for %v in (9 10 11 12 13) do reg add HKCU\Software\Adobe\CSXS.%v /v PlayerDebugMode /t REG_SZ /d 1 /f
     ```
5. Restart Illustrator → **Window → Extensions → Metal Style Generator**.

> The panel hasn't been tested on Windows, but it uses the same technology (CEP), so it should work.

#### Setting the panel up

- **Dock it**: drag the "Metal Style Generator" tab by its title onto the panel column on the right — a blue line appears; release.
- **Collapse to an icon**: click **»** in the panel column header — the panel becomes a button with its name, like Image Trace. Click the button to expand it.
- **Size**: drag the panel edge (width 260–600 px).
- **Workspace**: to have the panel open in the same place every time, save a workspace: **Window → Workspace → New Workspace…**
- **Language**: the **UA | EN** toggle at the bottom of the panel.
- **Theme**: the panel colours follow the Illustrator theme automatically (**Settings → User Interface → Brightness**).

#### Using the panel

1. Open a document and activate the artboard you need.
2. Choose a **metal** (the swatches at the top or the list) and what to **create**: text, frame or both.
3. Expand the sections you need — **Text**, **Frame**, **Background**, **Print & output** — and change the settings (the same as in the script window, see below).
4. Press **Apply**. Pressing it again replaces the previous result.
5. Turn on **Preview** and the result rebuilds itself after every change (handy for trying metals and colours; large texts take a few seconds to generate).

Buttons and features:
- **Clear** removes the generated artwork and restores the original selected text;
- **PNG** exports the active artboard at 300 dpi with transparency;
- **text lines**: 2 to start with, **"＋ Add line"** adds up to 10, **✕** removes a line;
- **presets**: built-in + your own (**＋** saves the current settings, **−** deletes your preset);
- the **selected text** is remembered: apply, change the metal and apply again without reselecting;
- the panel remembers the last settings between Illustrator sessions.

#### Updating and uninstalling

- **Update**: get the new version of the repository (`git pull` or a new ZIP), run `bash panel/install.sh` again and reopen the panel (or restart Illustrator). For a manual install, replace the files in the extension folder.
- **Uninstall**: `bash panel/install.sh --uninstall`, or just delete the `com.metalstylegenerator.panel` folder from the extensions folder.

#### If the panel doesn't appear

- **No item in Window → Extensions** — Illustrator wasn't restarted after installation, or `PlayerDebugMode` isn't enabled (step 4 of the manual install). Check it and restart Illustrator.
- **The panel is empty or says "Could not start the engine"** — `Metal_Style_Generator.jsx` is missing from the extension's `jsx/` folder. Run `install.sh` again or copy the file manually.
- **If generation reports an error** — a technical report is saved to `MetalStyleGenerator/last-error.txt` in the user data folder (`~/Library/Application Support/` on macOS, `%APPDATA%` on Windows). Attach it when reporting the problem.
- **Window → Extensions is greyed out** — older Illustrator versions (before CC 2019) don't support the panel; use the script (option 1).

### Option 3 — without installing

**File → Scripts → Other Script…** (⌘F12 / Ctrl+F12) → choose `Metal_Style_Generator.jsx`.

### Keyboard shortcut (optional)

Scripts in the menu can't be given a shortcut directly, but you can do it through Actions:
1. **Window → Actions** → new set → new action; in **Function Key** choose, for example, `F5`.
2. In the Actions panel menu → **Insert Menu Item…** → in Illustrator's menu click **File → Scripts → Metal Style Generator** → OK.
3. Stop recording. Now `F5` opens the script window.

---

## How to use

1. Open or create a document (for print — **CMYK**: *File → Document Color Mode → CMYK*).
2. Activate the artboard where you want the result.
3. *(optional)* Select text if you want exactly that text turned into metal.
4. Run **File → Scripts → Metal Style Generator**.

### The script window

**General**
- **Preset** — a ready set of settings or your own.
- **Create** — text, frame, or text + frame.
- **Metal** — one of 8 metals.

**Text tab**
- **Source** — lines from the window or the selected text in the document.
- **Lines** — up to 4 lines, each with its own size in pt; empty lines are skipped.
- **Font** — search by part of the name, family, style (bold is picked automatically).
- **Tracking**, **line gap**, **depth** (extrusion).
- **Bevel**, **glints**, **glow**, **auto-kerning**, **keep editable text**.

**Frame tab**
- **Frame size** — "Fit to artboard" or "Custom".
- **Custom shape and size** (active for "Custom"):
  - **Shape** — rectangle, rhombus, circle / oval, polygon (+ **number of sides**);
  - **Width** and **height** in mm, the **⇄** button (swap), **quick format**;
  - **Fit the artboard to the frame** — the artboard becomes the frame size + margin (the centre stays in place).
- **Thickness** and **edge margin** from the artboard.
- **Corners** / **Vertices** / **Ornaments** (the name depends on the shape) + **radius** (rounded) or **chamfer** (chamfered) for rectangles.
- **Double keyline**, **glints**.

> To make a frame of any shape quickly: **Preset → "Custom"** → choose a shape → enter a size (or a format) → **Apply**.

**Background tab**
- **Background** — none / colour / gradient.
- **Area** — inside the frame or the whole artboard.
- **Colour 1**, **Colour 2** (for a gradient) — HEX or the "Pick…" button.
- Gradient **direction** and **ready colours**.

**Print & output tab**
- **Foil layer** — a plate for stamping in the "Foil" spot colour.
- **Replace the result of the previous run**.
- **Export a 300 dpi PNG** with transparency (after "Create").

**Buttons and the bottom of the window**
- **Developed by sparklingman** — a link to the author's website; next to it, the **language selector** (Українська / English; the window reopens with the same settings).
- **Apply** — create and keep the window open (pressing again replaces the result).
- **Create** — create, export a PNG if enabled, and close the window.
- **Close** — close the window (the applied result stays).

### Tips
- **Bold serif fonts** look best: Times New Roman Bold, Georgia Bold, Playfair Display Black, Cormorant Bold, Trajan Bold. On thin fonts the rim "eats" the stroke — increase the size.
- To change the text after generation: ungroup the result or find the object "Редагований текст (прихований)" (hidden editable text) in the Layers panel, show it (**Object → Show All**), edit it and run the script again with "Replace the result" on.
- **Layers**: the result is created on the active layer. If it is locked, hidden or a template, the first suitable layer is used, or a new "Metal Style" layer. Isolation mode (double-clicking a group) is exited automatically before generation.
- For foil stamping at the print shop: show the **"Фольга — тиснення"** layer and hide the others — it is a separate plate.

> Object and layer names created in the document (e.g. "Фольга — тиснення") stay in Ukrainian in both interface languages.

---

## How it works (technical)

- **Text** is converted to outlines, then each letter is built as a stack of vector layers: glow → extrusion → outer outline → bevelled rim (gradient stroke) → face (vertical gradient) → inner edge and glints (clipped exactly to the letter shape) → bevel line.
- **Glints** are radial gradients in *Screen* blending mode that fade to black and to transparency, so they look right on any background and in any Illustrator version.
- **Stem detection and auto-kerning**: Bézier outlines are approximated with polylines, and horizontal slices give the real "inside the letter" intervals. For kerning, the Euclidean distance between the outlines of neighbouring letters is measured, taking the rim width into account.
- **The frame** is a set of concentric rings (compound paths) coloured from a smoothed moulding profile, so the corners are mitred automatically. For a rhombus and polygons each ring is the shape offset inwards parallel to its sides (intersection of offset lines); for a circle — concentric ellipses. On top are *Multiply* (brush strokes) and *Overlay* (light) layers.
- The script works around several Illustrator 2026 quirks: an unreliable `gradients.getByName()`, broken entries in the gradients collection (`MRAP` error), the inability to use a compound path as a clipping mask directly (the *Make Clipping Mask* menu command is used), and `applyEffect` blur being ignored (the glow is pure vector).
- **The panel** is built with CEP (HTML/CSS/JS). It doesn't duplicate the logic: `host.jsx` runs the same `Metal_Style_Generator.jsx` in windowless mode (`MSG_JOB`, `MSG_INFO`, `MSG_CLEAR`) and passes it the settings, so the script and the panel always produce identical results.
- **Translation**: the Ukrainian text is the key of a built-in English dictionary (`EN` in the script, `panel/js/i18n.js` in the panel).
- Script settings and presets are stored in `MetalStyleGenerator/settings.txt` in the user data folder (`~/Library/Application Support/` on macOS, `%APPDATA%` on Windows).

---

## Repository structure

```
Metal_Style_Generator.jsx        — the script (and the engine for the panel)
panel/                           — the Illustrator panel (CEP): HTML/CSS/JS interface,
                                   jsx/host.jsx — bridge to the engine, install.sh — installer
example/                         — example works (diploma, certificate, letter of thanks) and a panel screenshot
README.md                        — description in Ukrainian
README.en.md                     — description in English
```

---

Developed by [sparklingman](https://sparklingman.com)
