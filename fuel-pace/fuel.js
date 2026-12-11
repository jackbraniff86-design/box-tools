/* Box Fuel & Pace engine.
   Every number says where it comes from: a cited source, or "convention"
   (Box's working setting where research gives no single figure).
   Nothing here is a measurement of the athlete. */
(function (root) {
  'use strict';

  var MILE = 1609.344;

  var EVENTS = {
    '5k': { name: '5K', metres: 5000 },
    '10k': { name: '10K', metres: 10000 },
    'half': { name: 'Half marathon', metres: 21097.5 },
    'marathon': { name: 'Marathon', metres: 42195 },
    'hyrox': { name: 'HYROX', metres: 8000, hyrox: true }
  };

  // Carbohydrate during exercise by duration (ACSM/AND/DC joint position, 2016).
  function carbBand(hours) {
    if (hours < 0.75) return { lo: 0, hi: 0, band: 'short',
      text: 'Under about 45 minutes your stores cover it. No carbohydrate needed during.' };
    if (hours < 1.25) return { lo: 0, hi: 30, band: 'mouth',
      text: '45 to 75 minutes: small amounts, or a carbohydrate mouth rinse, can help.' };
    if (hours <= 2.5) return { lo: 30, hi: 60, band: 'mid',
      text: '1 to 2.5 hours: 30 to 60 g per hour.' };
    return { lo: 60, hi: 90, band: 'long',
      text: 'Over 2.5 hours: up to 90 g per hour, from glucose plus fructose.' };
  }

  // gut: the most g/h tolerated in training. 0 = never tried.
  function carbTarget(hours, gut) {
    var b = carbBand(hours);
    if (b.hi === 0) return { band: b, target: 0, flags: [] };
    var flags = [];
    // Never prescribe above proven tolerance plus a small step (convention: +10 g/h).
    var cap = gut > 0 ? gut + 10 : 30;
    var target = Math.min(b.hi, cap);
    if (b.band === 'mouth') target = Math.min(target, 30);
    if (target < b.lo) {
      flags.push('Your gut is trained below the usual range for this race. Build it in long runs: add about 10 g per hour every 1 to 2 weeks.');
    }
    if (gut === 0 && b.band !== 'mouth') {
      flags.push('You have not practised fuelling yet, so this starts at 30 g per hour. Rehearse it in long runs before race day.');
    }
    if (target > 60) {
      flags.push('Above 60 g per hour, use a glucose plus fructose mix (about 2:1). One type of sugar on its own is absorbed at up to about 60 g per hour.');
    }
    return { band: b, target: target, flags: flags };
  }

  // Gel times (minutes from the start) for a target g/h and a gel size.
  function gelSchedule(hours, target, gelGrams) {
    if (!target || !gelGrams) return [];
    var every = 60 * gelGrams / target;
    var first = Math.min(every, 30);
    var out = [];
    var end = hours * 60 - 10; // nothing in the last 10 minutes (convention)
    for (var t = first; t <= end; t += every) out.push(Math.round(t));
    return out;
  }

  // Sweat rate estimates by conditions, L/h (convention; Baker 2017 gives 0.5 to 2.0 L/h across athletes).
  var SWEAT = { cool: 0.75, mild: 1.0, warm: 1.25, hot: 1.5 };

  function sodium(heat, salty) {
    var rate = SWEAT[heat] || 1.0;
    var mmol = salty ? 60 : 40;          // placeholder inside Baker's 10 to 90 mmol/L
    var lossMg = rate * mmol * 23;       // 23 mg per mmol of sodium
    var replace = 0.5;                   // part, not all (convention)
    return { rate: rate, mmol: mmol, lossMg: lossMg, replace: replace, perHour: Math.round(lossMg * replace / 10) * 10 };
  }

  // Before the race (ACSM 2016): 1 to 4 g/kg carbohydrate 1 to 4 hours before.
  function preRace(kg) {
    return { lo: Math.round(kg * 1), hi: Math.round(kg * 4) };
  }

  // Carb loading (ACSM 2016): 10 to 12 g/kg/day for 36 to 48 h, for events over 90 minutes.
  function carbLoad(kg, hours) {
    if (hours <= 1.5) return null;
    return { lo: Math.round(kg * 10), hi: Math.round(kg * 12) };
  }

  // Caffeine (ISSN position stand 2021): 3 to 6 mg/kg, about 60 minutes before.
  function caffeine(kg) {
    return { lo: Math.round(kg * 3), hi: Math.round(kg * 6) };
  }

  // Even-pace splits. step in metres.
  function splits(metres, seconds, step) {
    var out = [];
    for (var d = step; d < metres - 1; d += step) out.push({ metres: d, seconds: seconds * d / metres });
    out.push({ metres: metres, seconds: seconds });
    return out;
  }

  // HYROX: 8 x 1 km runs; the rest of the finish time is stations and Roxzone.
  function hyrox(finishSec, runSecPerKm) {
    var runs = runSecPerKm * 8;
    return { runs: runs, rest: finishSec - runs };
  }

  function fmtTime(sec) {
    sec = Math.round(sec);
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    var ss = (s < 10 ? '0' : '') + s;
    if (h > 0) return h + ':' + (m < 10 ? '0' : '') + m + ':' + ss;
    return m + ':' + ss;
  }

  var api = {
    MILE: MILE, EVENTS: EVENTS, SWEAT: SWEAT,
    carbBand: carbBand, carbTarget: carbTarget, gelSchedule: gelSchedule,
    sodium: sodium, preRace: preRace, carbLoad: carbLoad, caffeine: caffeine,
    splits: splits, hyrox: hyrox, fmtTime: fmtTime
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BoxFuel = api;
})(this);
