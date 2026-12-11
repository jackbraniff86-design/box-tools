/* Box field test engine.
   Running fitness from one time trial, using Daniels and Gilbert's
   oxygen-cost and time-to-exhaustion equations (Oxygen Power, 1979).
   VDOT is an "effective VO2 max" for running: an estimate, not a lab measurement. */
(function (root) {
  'use strict';

  // Oxygen cost (ml/kg/min) of running at v metres per minute.
  function vo2Cost(v) { return -4.60 + 0.182258 * v + 0.000104 * v * v; }

  // Fraction of VO2 max that can be held for t minutes.
  function fractionHeld(t) {
    return 0.8 + 0.1894393 * Math.exp(-0.012778 * t) + 0.2989558 * Math.exp(-0.1932605 * t);
  }

  function vdot(metres, minutes) {
    return vo2Cost(metres / minutes) / fractionHeld(minutes);
  }

  // Speed (m/min) whose oxygen cost equals vo2.
  function speedFor(vo2) {
    var a = 0.000104, b = 0.182258, c = -4.60 - vo2;
    return (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a);
  }

  // Race time (minutes) a VDOT predicts for a distance.
  function predictMinutes(v, metres) {
    var lo = 0.5, hi = 2000;
    for (var i = 0; i < 100; i++) {
      var mid = (lo + hi) / 2;
      if (vdot(metres, mid) > v) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  }

  var MILE = 1609.344;

  // Seconds per km for a speed in m/min.
  function secPerKm(v) { return 60000 / v; }

  // Training paces in seconds per km.
  // Easy is 62 to 70% of VDOT (my setting, close to Daniels' published tables);
  // Threshold 88%, Interval 98%; Marathon and Repetition come from predicted
  // marathon and mile race pace, as in Daniels' Running Formula.
  function paces(v) {
    var mMin = predictMinutes(v, 42195);
    var mileMin = predictMinutes(v, MILE);
    return {
      easy: { slow: secPerKm(speedFor(v * 0.62)), fast: secPerKm(speedFor(v * 0.70)) },
      marathon: mMin * 60 / 42.195,
      threshold: secPerKm(speedFor(v * 0.88)),
      interval: secPerKm(speedFor(v * 0.98)),
      repetition: mileMin * 60 / (MILE / 1000)
    };
  }

  var RACES = [
    { key: 'mile', name: '1 mile', metres: MILE },
    { key: '5k', name: '5K', metres: 5000 },
    { key: '10k', name: '10K', metres: 10000 },
    { key: 'half', name: 'Half marathon', metres: 21097.5 },
    { key: 'marathon', name: 'Marathon', metres: 42195 }
  ];

  function predictions(v) {
    return RACES.map(function (r) {
      return { key: r.key, name: r.name, metres: r.metres, seconds: predictMinutes(v, r.metres) * 60 };
    });
  }

  // Heart rate zones from lactate threshold heart rate (Friel's running zones).
  function hrZones(lthr) {
    // Zone floors at 85, 90, 95 and 100% of LTHR; each zone ends 1 bpm below the next,
    // so the zones join up with no gaps after rounding.
    var r = function (p) { return Math.round(lthr * p); };
    var z2 = r(0.85), z3 = r(0.90), z4 = r(0.95), z5 = r(1.00);
    return [
      { zone: 1, name: 'Recovery', lo: null, hi: z2 - 1 },
      { zone: 2, name: 'Aerobic', lo: z2, hi: z3 - 1 },
      { zone: 3, name: 'Tempo', lo: z3, hi: z4 - 1 },
      { zone: 4, name: 'Threshold', lo: z4, hi: z5 - 1 },
      { zone: 5, name: 'Above threshold', lo: z5, hi: null }
    ];
  }

  function fmtTime(sec) {
    sec = Math.round(sec);
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    var ss = (s < 10 ? '0' : '') + s;
    if (h > 0) return h + ':' + (m < 10 ? '0' : '') + m + ':' + ss;
    return m + ':' + ss;
  }

  // Pace in seconds per km, shown per km or per mile.
  function fmtPace(secKm, unit) {
    var sec = unit === 'mi' ? secKm * MILE / 1000 : secKm;
    return fmtTime(sec);
  }

  var api = {
    vo2Cost: vo2Cost, fractionHeld: fractionHeld, vdot: vdot, speedFor: speedFor,
    predictMinutes: predictMinutes, paces: paces, predictions: predictions,
    hrZones: hrZones, fmtTime: fmtTime, fmtPace: fmtPace, RACES: RACES, MILE: MILE
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BoxField = api;
})(this);
