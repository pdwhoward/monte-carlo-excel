// Interactive 1-year Geometric Brownian Motion (MC_GBM) stock-price fan chart for the manual's
// landing page (#193). Pure canvas, zero external libraries, automatic Light/Dark WFU palette.
(function () {
  var N_TRIALS = 1000;
  var STEPS = 252;
  var N_SAMPLE = 38;
  var S0 = 100;
  var DT = 1 / STEPS;
  var SQRT_DT = Math.sqrt(DT);

  var cleanup = null;

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function quantileSorted(arr, p) {
    var idx = p * (arr.length - 1);
    var lo = Math.floor(idx);
    var hi = Math.min(arr.length - 1, lo + 1);
    var frac = idx - lo;
    return arr[lo] + (arr[hi] - arr[lo]) * frac;
  }

  // Simulate N_TRIALS paths of standard Brownian motion W_t (t = 0..STEPS).
  // Because S_t = S0 * exp((mu - 0.5*sigma^2)*t + sigma*W_t) is strictly increasing in W_t,
  // caching the empirical quantiles of W_t lets Drift/Volatility sliders update all 1,000 trials
  // in under a millisecond with Common Random Numbers.
  function generateBrownian(seed) {
    var rand = mulberry32(seed);
    var spare = null;
    function randn() {
      if (spare !== null) {
        var v = spare;
        spare = null;
        return v;
      }
      var u1 = 0, u2 = 0;
      while (u1 <= 1e-12) u1 = rand();
      u2 = rand();
      var r = Math.sqrt(-2 * Math.log(u1));
      var theta = 2 * Math.PI * u2;
      spare = r * Math.sin(theta);
      return r * Math.cos(theta);
    }

    var W = new Float32Array(N_TRIALS);
    var col = new Float32Array(N_TRIALS);
    var q05 = new Float32Array(STEPS + 1);
    var q25 = new Float32Array(STEPS + 1);
    var q50 = new Float32Array(STEPS + 1);
    var q75 = new Float32Array(STEPS + 1);
    var q95 = new Float32Array(STEPS + 1);

    // Sample paths stored row-major: sampleW[k * (STEPS + 1) + t]
    var stride = Math.floor(N_TRIALS / N_SAMPLE);
    var sampleW = new Float32Array(N_SAMPLE * (STEPS + 1));

    for (var t = 1; t <= STEPS; t++) {
      for (var i = 0; i < N_TRIALS; i++) {
        W[i] += SQRT_DT * randn();
        col[i] = W[i];
      }
      for (var k = 0; k < N_SAMPLE; k++) {
        sampleW[k * (STEPS + 1) + t] = W[k * stride];
      }
      col.sort();
      q05[t] = quantileSorted(col, 0.05);
      q25[t] = quantileSorted(col, 0.25);
      q50[t] = quantileSorted(col, 0.50);
      q75[t] = quantileSorted(col, 0.75);
      q95[t] = quantileSorted(col, 0.95);
    }

    var endW = new Float32Array(N_TRIALS);
    endW.set(W);
    endW.sort();

    return {
      q05: q05, q25: q25, q50: q50, q75: q75, q95: q95,
      sampleW: sampleW,
      endW: endW
    };
  }

  function isDark() {
    return document.body && document.body.getAttribute("data-md-color-scheme") === "slate";
  }

  function palette(dark) {
    if (dark) {
      return {
        bg: "#14120E",
        grid: "rgba(255, 255, 255, 0.08)",
        axis: "rgba(255, 255, 255, 0.22)",
        axisText: "#BDB6A8",
        startLine: "rgba(255, 255, 255, 0.28)",
        band90: "rgba(206, 174, 95, 0.11)",
        band90Edge: "rgba(206, 174, 95, 0.42)",
        band50: "rgba(206, 174, 95, 0.22)",
        pathGold: "rgba(206, 174, 95, 0.30)",
        pathNeutral: "rgba(235, 228, 212, 0.14)",
        pathHigh: "rgba(92, 198, 138, 0.62)",
        pathLow: "rgba(232, 108, 102, 0.56)",
        median: "#FFFFFF",
        medianHalo: "#14120E",
        histLoss: "rgba(224, 98, 92, 0.48)",
        histMid: "rgba(206, 174, 95, 0.52)",
        histTop: "rgba(82, 188, 128, 0.56)",
        kde: "#F5E9C9",
        crosshair: "rgba(206, 174, 95, 0.72)",
        tooltipBg: "rgba(10, 9, 7, 0.94)",
        tooltipBorder: "rgba(206, 174, 95, 0.65)",
        tooltipTitle: "#DFC37B",
        tooltipText: "#F5F2EB",
        tooltipMuted: "#B8AE98",
        sep: "rgba(255, 255, 255, 0.14)"
      };
    }
    return {
      bg: "#FFFFFF",
      grid: "rgba(0, 0, 0, 0.065)",
      axis: "rgba(0, 0, 0, 0.18)",
      axisText: "#5B5449",
      startLine: "rgba(0, 0, 0, 0.26)",
      band90: "rgba(158, 126, 56, 0.11)",
      band90Edge: "rgba(158, 126, 56, 0.45)",
      band50: "rgba(158, 126, 56, 0.23)",
      pathGold: "rgba(158, 126, 56, 0.35)",
      pathNeutral: "rgba(58, 52, 44, 0.17)",
      pathHigh: "rgba(42, 128, 78, 0.58)",
      pathLow: "rgba(182, 58, 52, 0.52)",
      median: "#111111",
      medianHalo: "#FFFFFF",
      histLoss: "rgba(188, 66, 60, 0.44)",
      histMid: "rgba(158, 126, 56, 0.50)",
      histTop: "rgba(46, 128, 80, 0.52)",
      kde: "#262015",
      crosshair: "rgba(122, 95, 36, 0.68)",
      tooltipBg: "rgba(20, 18, 14, 0.94)",
      tooltipBorder: "rgba(158, 126, 56, 0.75)",
      tooltipTitle: "#DFC37B",
      tooltipText: "#FFFFFF",
      tooltipMuted: "#C7BFA9",
      sep: "rgba(0, 0, 0, 0.10)"
    };
  }

  function fmtDollar(v) {
    return "$" + (v >= 100 ? v.toFixed(0) : v.toFixed(1));
  }

  function fmtDollarPrecise(v) {
    return "$" + v.toFixed(2);
  }

  function niceStep(range, targetTicks) {
    var raw = range / targetTicks;
    var pow = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10));
    var norm = raw / pow;
    var step = norm <= 1.2 ? 1 : norm <= 2.2 ? 2 : norm <= 3.5 ? 2.5 : norm <= 7 ? 5 : 10;
    return step * pow;
  }

  function mount(card) {
    if (cleanup) {
      cleanup();
      cleanup = null;
    }

    var canvas = card.querySelector("canvas");
    var stage = card.querySelector(".mc-sim-stage");
    var driftSlider = card.querySelector("[data-mc-drift]");
    var volSlider = card.querySelector("[data-mc-vol]");
    var driftOut = card.querySelector("[data-mc-drift-val]");
    var volOut = card.querySelector("[data-mc-vol-val]");
    var formulaOut = card.querySelector("[data-mc-formula]");
    var rerunBtn = card.querySelector("[data-mc-rerun]");
    var statMed = card.querySelector("[data-mc-stat='median']");
    var statRange = card.querySelector("[data-mc-stat='range']");
    var statProb = card.querySelector("[data-mc-stat='prob']");
    if (!canvas || !stage) return;

    var ctx = canvas.getContext("2d");
    var seed = 4207;
    var brownian = generateBrownian(seed);
    var drift = 0.08;
    var vol = 0.25;
    var hoverStep = -1;
    var animStart = 0;
    var animProgress = 1;
    var rafId = 0;
    var reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Derived state for current (drift, vol, brownian)
    var p05 = new Float32Array(STEPS + 1);
    var p25 = new Float32Array(STEPS + 1);
    var p50 = new Float32Array(STEPS + 1);
    var p75 = new Float32Array(STEPS + 1);
    var p95 = new Float32Array(STEPS + 1);
    var samplePrices = new Float32Array(N_SAMPLE * (STEPS + 1));
    var endPrices = new Float32Array(N_TRIALS);
    var hiIdx = 0;
    var loIdx = 0;
    var yMin = 50;
    var yMax = 180;
    var layout = null;

    function recompute() {
      var adj = drift - 0.5 * vol * vol;
      for (var t = 0; t <= STEPS; t++) {
        var base = adj * (t * DT);
        p05[t] = S0 * Math.exp(base + vol * brownian.q05[t]);
        p25[t] = S0 * Math.exp(base + vol * brownian.q25[t]);
        p50[t] = S0 * Math.exp(base + vol * brownian.q50[t]);
        p75[t] = S0 * Math.exp(base + vol * brownian.q75[t]);
        p95[t] = S0 * Math.exp(base + vol * brownian.q95[t]);
      }

      var bestEnd = -Infinity;
      var worstEnd = Infinity;
      for (var k = 0; k < N_SAMPLE; k++) {
        var off = k * (STEPS + 1);
        samplePrices[off] = S0;
        for (var s = 1; s <= STEPS; s++) {
          samplePrices[off + s] = S0 * Math.exp(adj * (s * DT) + vol * brownian.sampleW[off + s]);
        }
        var endVal = samplePrices[off + STEPS];
        if (endVal > bestEnd) { bestEnd = endVal; hiIdx = k; }
        if (endVal < worstEnd) { worstEnd = endVal; loIdx = k; }
      }

      var above = 0;
      for (var i = 0; i < N_TRIALS; i++) {
        var ep = S0 * Math.exp(adj + vol * brownian.endW[i]);
        endPrices[i] = ep;
        if (ep > S0) above++;
      }

      var loBound = Math.min(S0 * 0.88, quantileSorted(endPrices, 0.015), p05[STEPS] * 0.92);
      var hiBound = Math.max(S0 * 1.15, quantileSorted(endPrices, 0.985), p95[STEPS] * 1.08);
      // Include peak/trough of quantiles so fan bands never touch edges
      for (var m = 1; m <= STEPS; m += 6) {
        if (p05[m] * 0.94 < loBound) loBound = p05[m] * 0.94;
        if (p95[m] * 1.05 > hiBound) hiBound = p95[m] * 1.05;
      }
      var step = niceStep(hiBound - loBound, 5);
      yMin = Math.max(0, Math.floor(loBound / step) * step);
      yMax = Math.ceil(hiBound / step) * step;
      if (yMax - yMin < step * 3) yMax = yMin + step * 3;

      var pctDrift = Math.round(drift * 100);
      var pctVol = Math.round(vol * 100);
      if (driftOut) driftOut.textContent = (pctDrift > 0 ? "+" : "") + pctDrift + "%";
      if (volOut) volOut.textContent = pctVol + "%";
      if (formulaOut) formulaOut.textContent = "=MC_GBM(B2, " + pctDrift + "%, " + pctVol + "%, 1/252)";
      if (statMed) statMed.textContent = fmtDollarPrecise(p50[STEPS]);
      if (statRange) statRange.textContent = fmtDollar(p05[STEPS]) + " – " + fmtDollar(p95[STEPS]);
      if (statProb) statProb.textContent = (above * 100 / N_TRIALS).toFixed(1) + "%";
    }

    function draw() {
      var W = stage.clientWidth;
      if (!W || W < 80) return;
      var compact = W < 540;
      var H = compact ? 265 : 315;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        canvas.style.width = W + "px";
        canvas.style.height = H + "px";
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var pal = palette(isDark());
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, W, H);

      var padL = compact ? 46 : 54;
      var padR = compact ? 12 : 16;
      var padT = 22;
      var padB = 30;
      var plotH = H - padT - padB;
      var gap = compact ? 8 : 12;
      var histW = compact ? Math.max(54, Math.round((W - padL - padR) * 0.20)) : Math.round((W - padL - padR) * 0.19);
      var mainW = W - padL - padR - histW - gap;
      var mainX0 = padL;
      var mainX1 = mainX0 + mainW;
      var histX0 = mainX1 + gap;

      layout = {
        W: W, H: H, mainX0: mainX0, mainX1: mainX1, mainW: mainW,
        padT: padT, plotH: plotH, histX0: histX0, histW: histW
      };

      function xOf(step) { return mainX0 + (step / STEPS) * mainW; }
      function yOf(price) { return padT + (1 - (price - yMin) / (yMax - yMin)) * plotH; }

      // Gridlines & Y-axis labels
      var yStep = niceStep(yMax - yMin, compact ? 4 : 5);
      ctx.font = (compact ? "10.5px" : "11px") + " Inter, system-ui, -apple-system, sans-serif";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      for (var yv = Math.ceil(yMin / yStep) * yStep; yv <= yMax + 1e-6; yv += yStep) {
        var py = Math.round(yOf(yv)) + 0.5;
        ctx.strokeStyle = pal.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(mainX0, py);
        ctx.lineTo(mainX1, py);
        ctx.stroke();

        ctx.fillStyle = pal.axisText;
        ctx.fillText("$" + Math.round(yv), mainX0 - 8, py);
      }

      // X-axis month labels
      ctx.textBaseline = "top";
      var months = compact ? [0, 3, 6, 9, 12] : [0, 2, 4, 6, 8, 10, 12];
      for (var mi = 0; mi < months.length; mi++) {
        var mo = months[mi];
        var mx = xOf(Math.round(mo * STEPS / 12));
        ctx.textAlign = mo === 0 ? "left" : (mo === 12 ? "right" : "center");
        ctx.fillStyle = pal.axisText;
        ctx.fillText(mo === 0 ? "Start" : (compact ? "M" + mo : "Month " + mo), mx, padT + plotH + 9);
      }

      // Compact inline legend in the open top-left corner of the plot
      ctx.save();
      ctx.font = "10.5px Inter, system-ui, -apple-system, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      var legX = mainX0 + 8;
      var legY = padT + 10;
      // Median line swatch
      ctx.strokeStyle = pal.median;
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(legX, legY); ctx.lineTo(legX + 14, legY); ctx.stroke();
      ctx.fillStyle = pal.axisText;
      ctx.fillText("Median", legX + 19, legY);
      legX += 64;
      // 50% band swatch
      ctx.fillStyle = pal.band50;
      ctx.strokeStyle = pal.band90Edge;
      ctx.lineWidth = 1;
      ctx.fillRect(legX, legY - 4.5, 12, 9);
      ctx.strokeRect(legX, legY - 4.5, 12, 9);
      ctx.fillStyle = pal.axisText;
      ctx.fillText("50% band", legX + 17, legY);
      legX += 72;
      // 90% band swatch
      ctx.fillStyle = pal.band90;
      ctx.fillRect(legX, legY - 4.5, 12, 9);
      ctx.setLineDash([2, 2]);
      ctx.strokeRect(legX, legY - 4.5, 12, 9);
      ctx.setLineDash([]);
      ctx.fillStyle = pal.axisText;
      ctx.fillText("90% band", legX + 17, legY);
      ctx.restore();

      // Vertical divider between time-series and terminal distribution
      ctx.strokeStyle = pal.sep;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(Math.round(histX0) + 0.5, padT);
      ctx.lineTo(Math.round(histX0) + 0.5, padT + plotH);
      ctx.stroke();

      // Right-panel micro-heading
      ctx.fillStyle = pal.axisText;
      ctx.font = "600 10.5px Inter, system-ui, -apple-system, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "bottom";
      ctx.fillText("Ending price", histX0 + 6, padT - 6);

      // Reveal progress for smooth animation
      var maxStep = Math.max(1, Math.round(STEPS * Math.min(1, animProgress / 0.88)));
      var histGrow = animProgress <= 0.55 ? 0 : Math.min(1, (animProgress - 0.55) / 0.45);
      // Ease out cubic on histogram grow
      histGrow = 1 - Math.pow(1 - histGrow, 3);

      // Clip fan chart strictly inside plot box
      ctx.save();
      ctx.beginPath();
      ctx.rect(mainX0, padT, mainW + 1, plotH);
      ctx.clip();

      // Starting price ($100) dashed reference line
      var y100 = Math.round(yOf(S0)) + 0.5;
      ctx.save();
      ctx.strokeStyle = pal.startLine;
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(mainX0, y100);
      ctx.lineTo(mainX1, y100);
      ctx.stroke();
      ctx.restore();

      // 5th-95th shaded percentile band
      ctx.fillStyle = pal.band90;
      ctx.beginPath();
      ctx.moveTo(xOf(0), yOf(p95[0]));
      for (var t = 1; t <= maxStep; t++) ctx.lineTo(xOf(t), yOf(p95[t]));
      for (var t2 = maxStep; t2 >= 0; t2--) ctx.lineTo(xOf(t2), yOf(p05[t2]));
      ctx.closePath();
      ctx.fill();

      // 25th-75th shaded percentile band
      ctx.fillStyle = pal.band50;
      ctx.beginPath();
      ctx.moveTo(xOf(0), yOf(p75[0]));
      for (var t3 = 1; t3 <= maxStep; t3++) ctx.lineTo(xOf(t3), yOf(p75[t3]));
      for (var t4 = maxStep; t4 >= 0; t4--) ctx.lineTo(xOf(t4), yOf(p25[t4]));
      ctx.closePath();
      ctx.fill();

      // Dashed 5th and 95th boundary lines
      ctx.save();
      ctx.strokeStyle = pal.band90Edge;
      ctx.lineWidth = 1.1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(xOf(0), yOf(p95[0]));
      for (var u1 = 1; u1 <= maxStep; u1++) ctx.lineTo(xOf(u1), yOf(p95[u1]));
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(xOf(0), yOf(p05[0]));
      for (var u2 = 1; u2 <= maxStep; u2++) ctx.lineTo(xOf(u2), yOf(p05[u2]));
      ctx.stroke();
      ctx.restore();

      // Individual sample daily stock-price paths
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      for (var k = 0; k < N_SAMPLE; k++) {
        if (k === hiIdx || k === loIdx) continue;
        var off = k * (STEPS + 1);
        ctx.strokeStyle = (k % 3 === 0) ? pal.pathNeutral : pal.pathGold;
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(xOf(0), yOf(samplePrices[off]));
        for (var s = 1; s <= maxStep; s++) {
          ctx.lineTo(xOf(s), yOf(samplePrices[off + s]));
        }
        ctx.stroke();
      }
      // Subtle highlight on the highest & lowest sample paths
      var specials = [[loIdx, pal.pathLow], [hiIdx, pal.pathHigh]];
      for (var sp = 0; sp < specials.length; sp++) {
        var idx = specials[sp][0];
        var offS = idx * (STEPS + 1);
        ctx.strokeStyle = specials[sp][1];
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(xOf(0), yOf(samplePrices[offS]));
        for (var s2 = 1; s2 <= maxStep; s2++) {
          ctx.lineTo(xOf(s2), yOf(samplePrices[offS + s2]));
        }
        ctx.stroke();
      }

      // Bold median curve
      ctx.strokeStyle = pal.median;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(xOf(0), yOf(p50[0]));
      for (var m2 = 1; m2 <= maxStep; m2++) ctx.lineTo(xOf(m2), yOf(p50[m2]));
      ctx.stroke();

      ctx.restore(); // end main plot clip

      // Baseline X axis rule
      ctx.strokeStyle = pal.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(mainX0, Math.round(padT + plotH) + 0.5);
      ctx.lineTo(mainX1, Math.round(padT + plotH) + 0.5);
      ctx.stroke();

      // Terminal distribution histogram + smooth KDE along the right panel
      if (histGrow > 0.01) {
        var nBins = 26;
        var bins = new Int32Array(nBins);
        var binSpan = (yMax - yMin) / nBins;
        var maxBin = 1;
        for (var i = 0; i < N_TRIALS; i++) {
          var ep = endPrices[i];
          if (ep < yMin || ep > yMax) continue;
          var bi = Math.min(nBins - 1, Math.floor((ep - yMin) / binSpan));
          bins[bi]++;
          if (bins[bi] > maxBin) maxBin = bins[bi];
        }

        // Smooth Gaussian KDE over 64 vertical points
        var kdeN = 64;
        var kde = new Float32Array(kdeN);
        var iqr = Math.max(1e-3, p75[STEPS] - p25[STEPS]);
        var bw = Math.max(binSpan * 1.15, 0.9 * Math.min(iqr / 1.34, (p95[STEPS] - p05[STEPS]) / 3.29) * Math.pow(N_TRIALS, -0.2));
        var inv2bw2 = 1 / (2 * bw * bw);
        var kdeMax = 1e-9;
        for (var j = 0; j < kdeN; j++) {
          var yVal = yMin + (j / (kdeN - 1)) * (yMax - yMin);
          var sum = 0;
          // Evaluate on every 2nd sorted trial for speed (500 points -> virtually exact)
          for (var i2 = 0; i2 < N_TRIALS; i2 += 2) {
            var d = yVal - endPrices[i2];
            if (Math.abs(d) < 3.5 * bw) sum += Math.exp(-d * d * inv2bw2);
          }
          kde[j] = sum;
          if (sum > kdeMax) kdeMax = sum;
        }

        var usableW = (histW - 8) * histGrow;
        var p95End = p95[STEPS];
        for (var b = 0; b < nBins; b++) {
          if (!bins[b]) continue;
          var vLo = yMin + b * binSpan;
          var vHi = vLo + binSpan;
          var vMid = 0.5 * (vLo + vHi);
          var yTop = yOf(vHi);
          var yBot = yOf(vLo);
          var barW = (bins[b] / maxBin) * usableW * 0.92;
          ctx.fillStyle = vMid < S0 ? pal.histLoss : (vMid >= p95End ? pal.histTop : pal.histMid);
          ctx.fillRect(histX0 + 1, yTop + 0.5, barW, Math.max(1, yBot - yTop - 1));
        }

        // Smooth KDE curve
        ctx.strokeStyle = pal.kde;
        ctx.lineWidth = 1.65;
        ctx.beginPath();
        for (var j2 = 0; j2 < kdeN; j2++) {
          var yVal2 = yMin + (j2 / (kdeN - 1)) * (yMax - yMin);
          var kx = histX0 + 1 + (kde[j2] / kdeMax) * usableW * 0.96;
          var ky = yOf(yVal2);
          if (j2 === 0) ctx.moveTo(kx, ky);
          else ctx.lineTo(kx, ky);
        }
        ctx.stroke();

        // Median reference tick across histogram
        var yMedEnd = Math.round(yOf(p50[STEPS])) + 0.5;
        ctx.strokeStyle = pal.median;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(histX0 + 1, yMedEnd);
        ctx.lineTo(histX0 + 1 + usableW, yMedEnd);
        ctx.stroke();

        // Starting-price tick in histogram
        ctx.save();
        ctx.strokeStyle = pal.startLine;
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(histX0 + 1, y100);
        ctx.lineTo(histX0 + histW - 4, y100);
        ctx.stroke();
        ctx.restore();
      }

      // Median end-point dot on main plot
      if (maxStep >= 1) {
        var ex = xOf(maxStep);
        var ey = yOf(p50[maxStep]);
        ctx.fillStyle = pal.medianHalo;
        ctx.beginPath();
        ctx.arc(ex, ey, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pal.median;
        ctx.beginPath();
        ctx.arc(ex, ey, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Interactive hover crosshair & tooltip
      if (hoverStep >= 0 && hoverStep <= maxStep) {
        var hx = xOf(hoverStep);
        ctx.save();
        ctx.strokeStyle = pal.crosshair;
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(hx, padT);
        ctx.lineTo(hx, padT + plotH);
        ctx.stroke();
        ctx.restore();

        // Dots on P95, P50, P05
        var dots = [
          [p95[hoverStep], pal.band90Edge, 3.2],
          [p05[hoverStep], pal.band90Edge, 3.2],
          [p50[hoverStep], pal.median, 4.2]
        ];
        for (var di = 0; di < dots.length; di++) {
          var dy = yOf(dots[di][0]);
          if (dy < padT || dy > padT + plotH) continue;
          ctx.fillStyle = pal.medianHalo;
          ctx.beginPath();
          ctx.arc(hx, dy, dots[di][2] + 1.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = dots[di][1];
          ctx.beginPath();
          ctx.arc(hx, dy, dots[di][2], 0, Math.PI * 2);
          ctx.fill();
        }

        // Floating tooltip pill
        var monthNum = (hoverStep / STEPS) * 12;
        var timeLabel = hoverStep === 0 ? "Start (Day 0)" : ("Month " + monthNum.toFixed(1) + "  ·  Day " + hoverStep);
        var lines = [
          ["Median", fmtDollarPrecise(p50[hoverStep])],
          ["50% band", fmtDollar(p25[hoverStep]) + " – " + fmtDollar(p75[hoverStep])],
          ["90% band", fmtDollar(p05[hoverStep]) + " – " + fmtDollar(p95[hoverStep])]
        ];
        var boxW = 164;
        var boxH = 74;
        var bx = hx + 12;
        if (bx + boxW > mainX1 - 4) bx = hx - boxW - 12;
        if (bx < mainX0 + 4) bx = mainX0 + 4;
        var by = padT + 8;

        ctx.save();
        ctx.fillStyle = pal.tooltipBg;
        ctx.strokeStyle = pal.tooltipBorder;
        ctx.lineWidth = 1;
        roundRect(ctx, bx, by, boxW, boxH, 6);
        ctx.fill();
        ctx.stroke();

        ctx.font = "600 11px Inter, system-ui, -apple-system, sans-serif";
        ctx.fillStyle = pal.tooltipTitle;
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillText(timeLabel, bx + 10, by + 8);

        ctx.font = "11px Inter, system-ui, -apple-system, sans-serif";
        for (var li = 0; li < lines.length; li++) {
          var ly = by + 26 + li * 15;
          ctx.fillStyle = pal.tooltipMuted;
          ctx.textAlign = "left";
          ctx.fillText(lines[li][0], bx + 10, ly);
          ctx.fillStyle = pal.tooltipText;
          ctx.textAlign = "right";
          ctx.fillText(lines[li][1], bx + boxW - 10, ly);
        }
        ctx.restore();
      }
    }

    function roundRect(c, x, y, w, h, r) {
      c.beginPath();
      c.moveTo(x + r, y);
      c.arcTo(x + w, y, x + w, y + h, r);
      c.arcTo(x + w, y + h, x, y + h, r);
      c.arcTo(x, y + h, x, y, r);
      c.arcTo(x, y, x + w, y, r);
      c.closePath();
    }

    function startAnimation() {
      cancelAnimationFrame(rafId);
      if (reducedMotion) {
        animProgress = 1;
        draw();
        return;
      }
      animProgress = 0;
      animStart = performance.now();
      var DURATION = 720;
      function frame(now) {
        var t = Math.min(1, (now - animStart) / DURATION);
        // Smooth ease-out cubic
        animProgress = 1 - Math.pow(1 - t, 3);
        draw();
        if (t < 1) rafId = requestAnimationFrame(frame);
      }
      rafId = requestAnimationFrame(frame);
    }

    function onSlider() {
      drift = parseFloat(driftSlider.value) / 100;
      vol = parseFloat(volSlider.value) / 100;
      animProgress = 1;
      recompute();
      draw();
    }

    function onRerun() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      brownian = generateBrownian(seed);
      recompute();
      startAnimation();
    }

    function onPointerMove(e) {
      if (!layout) return;
      var rect = canvas.getBoundingClientRect();
      var x = e.clientX - rect.left;
      var y = e.clientY - rect.top;
      if (x >= layout.mainX0 && x <= layout.mainX1 && y >= layout.padT && y <= layout.padT + layout.plotH) {
        var s = Math.round(((x - layout.mainX0) / layout.mainW) * STEPS);
        s = Math.max(0, Math.min(STEPS, s));
        if (s !== hoverStep) {
          hoverStep = s;
          draw();
        }
      } else if (hoverStep !== -1) {
        hoverStep = -1;
        draw();
      }
    }

    function onPointerLeave() {
      if (hoverStep !== -1) {
        hoverStep = -1;
        draw();
      }
    }

    if (driftSlider) driftSlider.addEventListener("input", onSlider);
    if (volSlider) volSlider.addEventListener("input", onSlider);
    if (rerunBtn) rerunBtn.addEventListener("click", onRerun);
    canvas.addEventListener("mousemove", onPointerMove);
    canvas.addEventListener("mouseleave", onPointerLeave);

    var ro = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(function () {
        if (stage.clientWidth > 0) draw();
      });
      ro.observe(stage);
    }
    var mo = new MutationObserver(function () { draw(); });
    if (document.body) mo.observe(document.body, { attributes: true, attributeFilter: ["data-md-color-scheme"] });

    recompute();
    startAnimation();

    cleanup = function () {
      cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
      mo.disconnect();
      if (driftSlider) driftSlider.removeEventListener("input", onSlider);
      if (volSlider) volSlider.removeEventListener("input", onSlider);
      if (rerunBtn) rerunBtn.removeEventListener("click", onRerun);
      canvas.removeEventListener("mousemove", onPointerMove);
      canvas.removeEventListener("mouseleave", onPointerLeave);
    };
  }

  function init() {
    var card = document.querySelector(".mc-sim-card[data-mc-sim='gbm']");
    if (card) mount(card);
    else if (cleanup) { cleanup(); cleanup = null; }
  }

  if (typeof document$ !== "undefined" && document$.subscribe) document$.subscribe(init);
  else document.addEventListener("DOMContentLoaded", init);
})();
