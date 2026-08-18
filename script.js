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
    if (metres >= 1000) {
      return (metres / 1000).toLocaleString(undefined, { maximumFractionDigits: 2 }) + " km";
    }
    if (metres >= 100) return metres.toFixed(1) + " m";
    if (metres >= 1) return metres.toFixed(2) + " m";
    if (metres >= 0.01) return (metres * 100).toFixed(1) + " cm";
    return (metres * 1000).toFixed(2) + " mm";
  }

  function formatImperial(metres) {
    var inches = metres / METERS_PER_INCH;
    var feet = Math.floor(inches / 12);

    if (feet >= 5280) {
      return (feet / 5280).toLocaleString(undefined, { maximumFractionDigits: 2 }) + " miles";
    }
    if (feet >= 1000) {
      return Math.round(feet).toLocaleString() + " ft";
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
    warningEl.textContent = message;
    warningEl.hidden = false;
  }

  function clearWarning() {
    warningEl.hidden = true;
    warningEl.textContent = "";
  }

  /* "the 2-meter band" style nickname from a wavelength in metres */
  function bandNickname(metres) {
    var value, unit;
    if (metres >= 1) {
      value = metres >= 10 ? Math.round(metres / 10) * 10 : Math.round(metres);
      unit = "meter";
      if (metres >= 10) value = Math.round(metres); // keep it simple: whole metres
    } else {
      value = Math.round(metres * 100);
      unit = "centimeter";
    }
    if (value < 1) return null;
    return "the “" + value + "-" + unit + " band”";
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
    var nickname = bandNickname(wavelength);
    wavelengthNote.textContent = nickname
      ? "Radio bands are named after their wavelength — frequencies near this one are called " + nickname + "."
      : "Radio bands are named after their wavelength.";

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
