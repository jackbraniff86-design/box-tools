/* Box MAS engine: maximal aerobic speed from a short all-out run, and the
   interval distances that train at it. Every number says where it comes from:
   a cited study, or "Box setting" where research gives no single figure. */
(function (root) {
  'use strict';

  // MAS (m/s) is the average speed of an all-out run of about 5 to 7 minutes.
  // Berthon 1997: a 5-minute run gives MAS close to the lab value.
  // Billat & Koralsztein 1996: runners hold their speed at VO2max for about 4 to 11 min, ~6 min on average.
  function fromRun(metres, seconds) {
    var flags = [];
    var mas = metres / seconds;
    if (seconds < 240) flags.push('Your run was under 4 minutes, so this reads high. A 5 or 6 minute run is best.');
    if (seconds > 480) flags.push('Your run was over 8 minutes, so this reads low: you were running below your MAS. A 5 or 6 minute run is best.');
    return { mas: mas, kmh: mas * 3.6, flags: flags };
  }

  // Sessions. Percentages and set lengths are Box settings drawn from common MAS
  // practice; 30-30 follows Billat 2000 (30 s at vVO2max, 30 s at 50%).
  var SESSIONS = [
    { key: '30-30', name: '30-30', on: 30, pct: [1.00, 1.00], off: 30, offPct: 0.5,
      reps: '12 to 20 reps', use: 'The classic. 30 s at MAS, 30 s jog at half of it. Start with 12, build to 20.' },
    { key: '15-15', name: '15-15', on: 15, pct: [1.10, 1.20], off: 15, offPct: 0,
      reps: '2 to 3 sets of 6 min, 3 min easy between', use: '15 s fast, 15 s standing or walking. Short and sharp, good for team sports.' },
    { key: 'long', name: 'Long reps', on: 180, pct: [0.90, 0.95], off: 120, offPct: 0.5,
      reps: '4 to 6 reps', use: '3 min just under MAS, 2 min jog. Closer to 5K and 10K racing.' }
  ];

  function round5(m) { return Math.round(m / 5) * 5; }

  // Distance to cover in each rep, and the pace that means.
  function session(mas, s) {
    var lo = round5(mas * s.pct[0] * s.on), hi = round5(mas * s.pct[1] * s.on);
    return {
      key: s.key, name: s.name, on: s.on, off: s.off, reps: s.reps, use: s.use,
      pct: s.pct, metres: [lo, hi],
      secPerKm: [1000 / (mas * s.pct[1]), 1000 / (mas * s.pct[0])],
      offMetres: s.offPct ? round5(mas * s.offPct * s.off) : 0
    };
  }

  function sessions(mas) { return SESSIONS.map(function (s) { return session(mas, s); }); }

  var api = { fromRun: fromRun, sessions: sessions, SESSIONS: SESSIONS, round5: round5 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BoxMAS = api;
})(this);
