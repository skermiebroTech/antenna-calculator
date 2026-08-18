# 📡 Antenna Length Calculator

A friendly, single-page calculator that tells you how long to make an antenna
for any radio frequency — written for people with **no prior radio knowledge**.
Type in a frequency (or pick a common radio service from a list) and it gives
you cutting lengths for four classic antenna designs, with plain-English
explanations of every concept along the way.

**Features**

- 🧮 Instant lengths for a **half-wave dipole**, **quarter-wave ground plane**,
  **full-wave loop**, and **⅝-wave vertical**
- 📏 Every result shown in both **metric** (m/cm) and **imperial** (ft/in)
- 🎚️ Presets for common services: FM radio, CB, ham bands, marine VHF,
  Wi-Fi, FPV drones, LoRa, aircraft, walkie-talkies, and more
- 📖 Built-in beginner's guide: what frequency and wavelength are, why antenna
  length matters, which design to build first, how to build and tune it, and
  safety/legal basics
- 🌙 Automatic light/dark theme, fully responsive, no dependencies, works offline

## Try it locally

No build step, no installs — it's plain HTML, CSS and JavaScript.
Just open `index.html` in any browser, or serve the folder:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Host it on GitHub Pages

1. Make sure these files are on your repository's **default branch**
   (merge this branch into `main`, or set this branch as the default under
   **Settings → General → Default branch**).
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to *Deploy from a branch*,
   choose your default branch and the **/ (root)** folder, then click **Save**.
4. Wait a minute or two, then visit:
   `https://<your-username>.github.io/antenna-calculator/`

## The math

- Wavelength (m) = 299,792,458 ÷ frequency (Hz)
- Half-wave dipole = ½ wavelength × 0.95 (adjustable) — equivalent to the
  classic ham formula **468 / f MHz feet**
- Quarter-wave vertical = ¼ wavelength × 0.95 — the classic **234 / f** feet
- Full-wave loop = 1 wavelength × 1.02 (closed loops resonate slightly long) —
  the classic **1005 / f** feet
- ⅝-wave vertical = 0.625 × wavelength × 0.95 — the classic **585 / f** feet

The 95% "adjustment factor" accounts for the end effect and the slightly
slower wave speed along real wire; it's adjustable in the app under
*Advanced*. Real-world antennas are also affected by height, wire thickness
and nearby objects, so cut a little long and trim to tune.

## License

Public domain / [Unlicense](https://unlicense.org) — use it however you like.
