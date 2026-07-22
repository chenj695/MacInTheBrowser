# MacInTheBrowser

> A tiny macOS that lives in your browser tab - apps, games, and a few too many Apple easter eggs.

A pixel-perfect, web-based simulation of the **macOS desktop environment**, built entirely with vanilla HTML, CSS, and JavaScript. No frameworks, no build step, no dependencies.

Open it and you get a boot chime, a menu bar, a magnifying Dock, draggable/resizable windows, a Finder, a Terminal, Notes, games, **and a wandering British Shorthair desktop pet**. Tucked throughout are dozens of Apple / Steve Jobs / Tim Cook easter eggs, from the classic "One more thing..." keynote moment to AirDrop, Handoff, and Find My Mac.

> ⚠️ This is a fan-made tribute and is **not affiliated with or endorsed by Apple Inc.** All trademarks belong to their respective owners.

![MacInTheBrowser preview](macos_web_preview.png)

---

## ✨ Features

### Core desktop experience
- **Boot screen** with animated Apple logo and progress bar, plus a synthesized startup chime (toggleable).
- **Menu bar** — Apple menu, dynamic app menus, status icons (battery, Wi-Fi, Spotlight, Control Center, Find My), and a live clock.
- **Dock** with the signature macOS magnification effect and running-app indicator dots.
- **Window manager** — drag, resize, minimize, maximize, focus, z-ordering, and traffic-light controls, all with smooth animations.
- **Launchpad** and a **desktop** with icons and a right-click context menu.

### Built-in apps
| App | Highlights |
|-----|-----------|
| **Finder** | Sidebar + file grid, single/double-click selection, **Quick Look** previews, draggable files (powers AirDrop). |
| **Safari** | Simulated browser with address bar & navigation; type `about:apple` / `apple://1998` for a retro page, `about:apps` for the app list. |
| **Calculator** | Full calculator with `±`, `%`, and hidden year easter eggs. |
| **Terminal** | Command shell: `help`, `date`, `echo`, `whoami`, `ls`, `clear`, `open <app>`, `neofetch` — plus secret commands. |
| **Notes** | Create/edit notes, auto-saved to `localStorage`. |
| **System Settings** | Dark mode, wallpaper swatches, accent colors, startup-sound toggle, and an eco-mode "remove the charger" switch. |
| **About This Mac** | Detects real browser, screen resolution, and device memory. |
| **Trash** | Yes, even the Trash has a window. |

### Games (HTML5 Canvas)
- **Minecraft** — a procedurally generated pixel terrain you can mine and build on.
- **Stardew Valley** — a tiny farming sim: hoe, plant, water, harvest, sleep to advance days.
- **Snake** — classic, arrow keys / WASD.
- **Tetris** — with next-piece preview, rotation, and hard drop.

### Desktop pet 🐱
A British Shorthair cat that **walks around the desktop on its own**, reacts to dragging, shows speech bubbles ("Stay hungry, stay foolish"), spawns 🍎/💗 hearts on double-click, and switches idle poses. Its transparent sprites are generated at runtime via a corner-based background-cutout algorithm. Position is remembered in `localStorage`.

---

## 🥚 Easter Eggs

### Terminal commands
Run these in the **Terminal** app (type `help` for the base list):

| Command | Effect |
|---------|--------|
| `thinkdifferent` | "Think Different" tribute card. |
| `steve` / `jobs` | Bio of Steve Jobs. |
| `cook` / `tim` | Bio of Tim Cook. |
| `apple` | Facts about Apple Inc. |
| `1976` / `1984` | Historical milestone cards. |
| `rdistortion` | Activates the "Reality Distortion Field" (screen wobble). |
| `airpods` | Pops the AirPods connection card. |
| `chime` | Plays the startup chime on demand. |
| `airdrop` | Triggers an AirDrop send animation. |
| `handoff` | Triggers a Handoff continuity pill. |
| `findmy` | Opens Find My Mac. |
| `easter` | Lists all hidden eggs. |

### Interactions & shortcuts
- **Calculator** — type `1955` then `=` → *"Stay hungry, stay foolish 🍎"*; `1960` → *"Tim Cook · 最安静的革命"*.
- **About This Mac** — click the **chip row** to make it heartbeat and toggle to "Apple M-Web"; click 3× to get Tim Cook's signature.
- **System Settings** — toggle **Startup Sound** and **Remove Charger** (eco mode).
- **Safari** — visit `about:apple` or `apple://1998` for a 1998 retro Apple page.
- **Spotlight** (🔍) — search `apple` / `乔布斯` / `库克` for tribute cards.
- **Apple menu** — click the 🍎 in the menu bar **5 times** to replay the rainbow-logo timeline (1977 → 2015).
- **`Cmd/Ctrl + Shift + J`** — the *"One more thing…"* keynote spotlight reveals the Apple Lisa.
- **`Cmd/Ctrl + Shift + T`** — toggles the 1984 retro skin ("Time Machine").

### Ambient / ecosystem surprises
- **AirPods** card slides in (bottom-right) every 3–7 minutes.
- **AirDrop** — drag any file from the Finder onto the desktop to "send" it over AirDrop with a radar animation.
- **Handoff** — a continuity pill appears bottom-left every 4–7 minutes; click *"在 Mac 上继续"* to jump into the app.
- **Find My Mac** — the 📍 menu-bar icon opens a map; "Play Sound" shakes the screen.
- **Rainbow pinwheel** (🌀 "Even Apple has bugs") — appears at random.

---

## 🚀 Getting Started

No installation required. You only need a way to serve static files (a server is recommended so everything behaves like a real origin).

### Option A — Node (included)
```bash
node server.js
# then open http://localhost:8000
```

### Option B — Python
```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

### Option C — Just open the file
You can also double-click `index.html` (it loads fine over `file://` since there is no module bundling or fetch). A local server is still preferred for the most consistent behavior.

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Cmd/Ctrl + Shift + J` | One more thing… (Lisa keynote) |
| `Cmd/Ctrl + Shift + T` | Toggle 1984 retro skin |
| `Esc` | Close Launchpad / Quick Look |
| Arrow keys / WASD | Control Snake |
| ← → ↑ ↓ / Space | Control Tetris (rotate / soft-drop / hard-drop) |

*(On Windows/Linux, `Ctrl` stands in for the `Cmd` key.)*

---

## 🧱 Project Structure

```
MacInTheBrowser/
├── index.html        # Markup: boot screen, menu bar, desktop, dock, launchpad
├── app.js            # Core engine: app registry, window manager, all built-in apps, desktop pet
├── easter-eggs.js    # All Apple/Jobs/Cook eggs + ecosystem features (AirPods, AirDrop, Handoff, Find My)
├── style.css         # Full visual design (light/dark, retro skin, animations)
├── server.js         # Tiny zero-dependency static file server (Node)
└── assets/           # Cat sprite poses (PNG) + fallback (JPG) for the desktop pet
```

### How it fits together
- `app.js` defines a global `APPS` registry and a `renderApp()` dispatcher; each app is a self-contained `render*` function.
- `easter-eggs.js` loads **after** `app.js` and extends behavior by *wrapping* the global render functions (e.g. `window.renderFinder`, `window.renderSafari`, `window.renderSettings`) and adding global listeners — so the core logic stays untouched.
- State persistence (notes, wallpaper, accent, pet position, chime preference) uses `localStorage`.
- Sound is synthesized with the **Web Audio API** (no audio files needed).
- The pet's transparency is produced at runtime by sampling the four corners of each sprite to estimate and remove the background.

---

## 🛠️ Tech Stack

- **Vanilla JavaScript** (ES2015+, no frameworks, no bundler)
- **HTML5 + CSS3** (custom properties, flexbox, keyframe animations, backdrop-filter)
- **Canvas 2D** for games and the pet cutout
- **Web Audio API** for the chime
- **localStorage** for persistence
- Node's built-in `http` module for the optional dev server

Tested in modern Chromium-based browsers and Firefox.

---

## 📜 License

This project is provided for educational and entertainment purposes. It is an unofficial fan tribute and is **not affiliated with Apple Inc.** Apple, Mac, macOS, Finder, Safari, AirPods, AirDrop, Handoff, and Find My are trademarks of Apple Inc.
