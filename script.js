/* Antenna Length Calculator
   All lengths derive from: wavelength (m) = speed of light / frequency (Hz).
   Linear antennas (dipole, verticals) are scaled by an adjustment factor
   (default 95%) for end effect; closed loops instead resonate ~2% long. */

(function () {
  "use strict";

  var SPEED_OF_LIGHT = 299792458; // metres per second
  var LOOP_FACTOR = 1.02;         // full-wave loops resonate ~2% longer
  var METERS_PER_INCH = 0.0254;
  var EIGHTHS = ["", "⅛", "¼", "⅜", "½", "⅝", "¾", "⅞"];

  var freqInput = document.getElementById("frequency");
  var unitSelect = document.getElementById("unit");
  var presetSelect = document.getElementById("preset");
  var kSlider = document.getElementById("kfactor");
  var kOut = document.getElementById("kfactor-out");
  var warningEl = document.getElementById("freq-warning");
  var wavelengthEl = document.getElementById("wavelength-display");
  var wavelengthNote = document.getElementById("wavelength-note");

  var outputs = {
    dipoleTotal: document.getElementById("dipole-total"),
    dipoleLeg: document.getElementById("dipole-leg"),
    verticalElement: document.getElementById("vertical-element"),
    verticalRadial: document.getElementById("vertical-radial"),
    loopTotal: document.getElementById("loop-total"),
    loopSide: document.getElementById("loop-side"),
    fiveEighthsElement: document.getElementById("fiveeighths-element")
  };

  /* ---------- formatting helpers ---------- */

  function formatMetric(metres) {
    // Thresholds sit just below each unit boundary so a value that ROUNDS
    // up to the next unit is formatted in that unit (0.9996 m -> "1.00 m",
    // not "100.0 cm").
    if (metres >= 999.95) {
      return (metres / 1000).toLocaleString(undefined, { maximumFractionDigits: 2 }) + " km";
    }
    if (metres >= 99.95) return metres.toFixed(1) + " m";
    if (metres >= 0.995) return metres.toFixed(2) + " m";
    if (metres >= 0.00995) return (metres * 100).toFixed(1) + " cm";
    return (metres * 1000).toFixed(2) + " mm";
  }

  function formatImperial(metres) {
    var inches = metres / METERS_PER_INCH;
    var feetExact = inches / 12;
    var feet = Math.floor(feetExact);

    if (feetExact >= 5280) {
      var miles = (feetExact / 5280).toLocaleString(undefined, { maximumFractionDigits: 2 });
      return miles + (miles === "1" ? " mile" : " miles");
    }
    if (feetExact >= 1000) {
      return Math.round(feetExact).toLocaleString() + " ft";
    }
    if (inches >= 12) {
      // Round the leftover inches to the nearest 1/8 inch, carrying if needed.
      var remEighths = Math.round((inches - feet * 12) * 8);
      var wholeIn = Math.floor(remEighths / 8);
      var frac = remEighths % 8;
      if (wholeIn === 12) { feet += 1; wholeIn = 0; }
      var s = feet + " ft";
      if (wholeIn > 0 || frac > 0) {
        s += " " + (wholeIn > 0 ? wholeIn : "") + EIGHTHS[frac] + " in";
      }
      return s;
    }
    if (inches >= 1) {
      var eighths = Math.round(inches * 8);
      var whole = Math.floor(eighths / 8);
      var f8 = eighths % 8;
      if (whole === 12) return "1 ft"; // 11.99… in rounded up
      return (whole > 0 ? whole : "") + EIGHTHS[f8] + " in";
    }
    return inches.toFixed(2) + " in";
  }

  function setLength(el, metres) {
    el.innerHTML = "";
    var metric = document.createElement("span");
    metric.className = "metric";
    metric.textContent = formatMetric(metres);
    var imperial = document.createElement("span");
    imperial.className = "imperial";
    imperial.textContent = formatImperial(metres);
    el.appendChild(metric);
    el.appendChild(imperial);
  }

  function setDash(el) {
    el.innerHTML = "";
    var metric = document.createElement("span");
    metric.className = "metric";
    metric.textContent = "—";
    el.appendChild(metric);
  }

  function showWarning(message) {
    // Skip the rewrite when nothing changed, so screen readers aren't
    // re-announcing the same message on every keystroke.
    if (!warningEl.hidden && warningEl.textContent === message) return;
    warningEl.textContent = message;
    warningEl.hidden = false;
  }

  function clearWarning() {
    warningEl.hidden = true;
    warningEl.textContent = "";
  }

  /* Standard wavelength-named bands (amateur allocations plus CB), as
     [min MHz, max MHz, name]. Frequencies outside these ranges get no
     nickname rather than an invented one. */
  var NAMED_BANDS = [
    [1.8, 2.0, "160-meter"],
    [3.5, 4.0, "80-meter"],
    [5.25, 5.45, "60-meter"],
    [7.0, 7.3, "40-meter"],
    [10.1, 10.15, "30-meter"],
    [14.0, 14.35, "20-meter"],
    [18.068, 18.168, "17-meter"],
    [21.0, 21.45, "15-meter"],
    [24.89, 24.99, "12-meter"],
    [26.5, 27.86, "11-meter (CB)"],
    [28.0, 29.7, "10-meter"],
    [50, 54, "6-meter"],
    [144, 148, "2-meter"],
    [219, 225, "1.25-meter"],
    [420, 450, "70-centimeter"],
    [902, 928, "33-centimeter"],
    [1240, 1300, "23-centimeter"],
    [2300, 2450, "13-centimeter"],
    [5650, 5925, "5-centimeter"]
  ];

  function bandNickname(hz) {
    var mhz = hz / 1e6;
    for (var i = 0; i < NAMED_BANDS.length; i++) {
      if (mhz >= NAMED_BANDS[i][0] && mhz <= NAMED_BANDS[i][1]) {
        return "the “" + NAMED_BANDS[i][2] + " band”";
      }
    }
    return null;
  }

  /* ---------- main calculation ---------- */

  function update() {
    var raw = parseFloat(freqInput.value);
    var multiplier = parseFloat(unitSelect.value);
    var k = parseFloat(kSlider.value) / 100;
    kOut.textContent = kSlider.value + "%";

    if (!isFinite(raw) || raw <= 0) {
      showWarning("Please enter a frequency greater than zero — for example 146 MHz.");
      wavelengthEl.textContent = "—";
      wavelengthNote.textContent = "";
      Object.keys(outputs).forEach(function (key) { setDash(outputs[key]); });
      return;
    }

    var hz = raw * multiplier;
    var wavelength = SPEED_OF_LIGHT / hz;

    // Friendly out-of-range notes (we still do the math).
    if (hz < 3000) {
      showWarning("That frequency is below the practical radio spectrum (about 3 kHz to 300 GHz). The math below still works, but no everyday radio service operates there.");
    } else if (hz > 300e9) {
      showWarning("That frequency is above the radio spectrum (about 3 kHz to 300 GHz) — you’re heading into infrared light territory! The math below still works, but this is no longer a wire-antenna project.");
    } else if (hz < 2e6) {
      showWarning("Heads-up: at frequencies this low, wavelengths are huge — a resonant antenna is the size of a building. That’s why AM broadcast stations use entire towers as antennas. For listening at these frequencies, people usually use compact loop or long random-wire antennas instead of the resonant designs below.");
    } else {
      clearWarning();
    }

    // Wavelength readout
    wavelengthEl.textContent = formatMetric(wavelength) + "  (" + formatImperial(wavelength) + ")";
    var nickname = bandNickname(hz);
    wavelengthNote.textContent = nickname
      ? "Radio bands are named after their approximate wavelength — frequencies around this one are known as " + nickname + "."
      : "Fun fact: radio bands are traditionally named after their approximate wavelength — for example, 146 MHz (wavelength about 2 m) sits in what hams call the “2-meter band”.";

    // Antenna lengths
    var dipoleTotal = k * wavelength / 2;
    var verticalElement = k * wavelength / 4;
    var loopTotal = LOOP_FACTOR * wavelength;
    var fiveEighths = k * wavelength * 0.625;

    setLength(outputs.dipoleTotal, dipoleTotal);
    setLength(outputs.dipoleLeg, dipoleTotal / 2);
    setLength(outputs.verticalElement, verticalElement);
    setLength(outputs.verticalRadial, verticalElement);
    setLength(outputs.loopTotal, loopTotal);
    setLength(outputs.loopSide, loopTotal / 4);
    setLength(outputs.fiveEighthsElement, fiveEighths);
  }

  /* ---------- events ---------- */

  presetSelect.addEventListener("change", function () {
    if (presetSelect.value === "") return;
    freqInput.value = presetSelect.value;
    unitSelect.value = "1000000"; // presets are stored in MHz
    update();
  });

  freqInput.addEventListener("input", function () {
    presetSelect.value = "";
    update();
  });

  unitSelect.addEventListener("change", function () {
    presetSelect.value = "";
    update();
  });

  kSlider.addEventListener("input", update);

  update();
})();
