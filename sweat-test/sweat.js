/* Box Sweat Test engine (trail running).
   Every number says where it comes from: a cited source, or "convention"
   (Box's working setting where research gives no single figure). */
(function (root) {
  'use strict';

  var MILE = 1609.344;

  // Typical sweat rates by conditions, L/h (convention, inside Baker 2017's 0.5 to 2.0 L/h).
  // Same settings as Fuel & Pace, so the two tools agree.
  var SWEAT = { cool: 0.75, mild: 1.0, warm: 1.25, hot: 1.5 };

  // Sweat rate from a weigh-in test (Baker 2017 method).
  // L/h = (kg before - kg after + litres drunk - litres of urine) / hours
  function sweatTest(t) {
    var hours = t.minutes / 60;
    var lossKg = t.preKg - t.postKg;
    var litres = lossKg + (t.drankMl || 0) / 1000 - (t.urineMl || 0) / 1000;
    var rate = litres / hours;
    var pct = lossKg / t.preKg * 100;
    var flags = [];
    if (lossKg < 0) flags.push('You finished heavier than you started. You drank more than you sweated. In a long race that is how low blood sodium happens, so drink less than you did here.');
    else if (pct > 2) flags.push('You lost ' + pct.toFixed(1) + '% of your body weight in this run. Above about 2%, endurance usually drops (ACSM 2007). Your plan below aims to keep you under that.');
    if (t.minutes < 45) flags.push('Short tests are less accurate. A 60-minute run gives a better number.');
    if (rate < 0.2) flags.push('That rate is very low. Check the weights were taken on the same scales, without clothes, and after towelling off.');
    if (rate > 2.5) flags.push('That rate is higher than almost any athlete measured (Baker 2017). Check the numbers.');
    return { rate: rate, pct: pct, lossKg: lossKg, flags: flags };
  }

  // Scale a tested rate to race-day conditions (convention: 15% per weather band warmer or cooler).
  var BANDS = ['cool', 'mild', 'warm', 'hot'];
  function adjustForHeat(rate, testHeat, raceHeat) {
    var steps = BANDS.indexOf(raceHeat) - BANDS.indexOf(testHeat);
    var f = Math.pow(1.15, steps);
    return { rate: rate * f, factor: f };
  }

  // How much to drink. Aim to keep total weight loss under 2% (ACSM 2007, Sawka et al.),
  // never drink more than you sweat (Hew-Butler 2015), and no more than 1 L/h (convention: gut limit).
  function fluidPlan(rate, hours, kg) {
    var totalSweat = rate * hours;               // litres
    var allowance = kg * 0.02;                   // 2% of body weight, litres
    var need = Math.max(0, totalSweat - allowance);
    var perHour = hours > 0 ? need / hours : 0;
    var capped = false;
    var ceiling = Math.min(rate, 1.0);
    if (perHour > ceiling) { perHour = ceiling; capped = true; }
    perHour = Math.round(perHour * 1000 / 50) * 50; // ml, nearest 50
    var expectLoss = (totalSweat - perHour / 1000 * hours) / kg * 100;
    return {
      totalSweat: totalSweat, allowance: allowance, perHour: perHour,
      capped: capped, expectLossPct: Math.max(0, expectLoss),
      thirst: perHour < 300
    };
  }

  // Sodium. Loss = L/h x mmol/L x 23 mg; replace part, not all (convention: 50%, same as Fuel & Pace).
  function sodium(rate, mmol) {
    var lossMg = rate * mmol * 23;
    return { lossMg: lossMg, perHour: Math.round(lossMg * 0.5 / 10) * 10 };
  }

  // Split the course at aid stations. Time on each leg is shared by "effort distance":
  // distance plus 1 km for every 100 m climbed (convention used widely in trail and fell running).
  // legs: [{ km: leg length, gain: metres climbed on that leg }]
  function legs(list, hours, mlPerHour, naPerHour, carryMl) {
    var effort = list.map(function (l) { return l.km + (l.gain || 0) / 100; });
    var total = effort.reduce(function (a, b) { return a + b; }, 0);
    var t = 0;
    return list.map(function (l, i) {
      var h = total ? hours * effort[i] / total : 0;
      t += h;
      var ml = Math.round(mlPerHour * h / 50) * 50;
      return {
        km: l.km, gain: l.gain || 0, hours: h, endsAt: t,
        ml: ml, mg: Math.round(naPerHour * h / 10) * 10,
        short: carryMl > 0 && ml > carryMl
      };
    });
  }

  // Turn "12, 25, 38" (aid station distances from the start) into legs.
  function parseAid(text, totalKm) {
    var pts = String(text || '').split(/[\s,;]+/).map(parseFloat)
      .filter(function (x) { return x > 0 && x < totalKm; })
      .sort(function (a, b) { return a - b; });
    var out = [], prev = 0;
    pts.forEach(function (p) { if (p - prev > 0.05) { out.push(p - prev); prev = p; } });
    out.push(totalKm - prev);
    return out;
  }

  function fmtTime(h) {
    var m = Math.round(h * 60);
    return Math.floor(m / 60) + ':' + (m % 60 < 10 ? '0' : '') + (m % 60);
  }

  var api = {
    MILE: MILE, SWEAT: SWEAT, sweatTest: sweatTest, adjustForHeat: adjustForHeat,
    fluidPlan: fluidPlan, sodium: sodium, legs: legs, parseAid: parseAid, fmtTime: fmtTime
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BoxSweat = api;
})(this);
