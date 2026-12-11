/* Box Critical Speed engine. Distance = CS x time + D' (the linear
   distance-time model; Hill 1993, Jones 2010). CS is the fastest speed you can
   hold in a steady state; D' is the fixed distance you can run above it. */
(function (root) {
  'use strict';

  // trials: [{ metres, seconds }], two or more. Least-squares fit of distance on time.
  function fit(trials) {
    var flags = [];
    var n = trials.length;
    if (n < 2) return { error: 'You need at least two runs.' };
    var mt = 0, md = 0;
    trials.forEach(function (t) { mt += t.seconds; md += t.metres; });
    mt /= n; md /= n;
    var sxy = 0, sxx = 0, syy = 0;
    trials.forEach(function (t) {
      sxy += (t.seconds - mt) * (t.metres - md);
      sxx += (t.seconds - mt) * (t.seconds - mt);
      syy += (t.metres - md) * (t.metres - md);
    });
    if (sxx === 0) return { error: 'Your runs need different lengths: one short (about 3 min) and one long (about 12 min).' };
    var cs = sxy / sxx;
    var dPrime = md - cs * mt;
    var r2 = syy ? (sxy * sxy) / (sxx * syy) : 1;

    if (cs <= 0) return { error: 'These times don\'t fit: the longer run should cover more distance.' };
    if (dPrime <= 0) return { error: 'The longer run was relatively faster than the short one, so D\' comes out at zero or below. Usually the short run wasn\'t all-out. Redo it fresh.' };

    var short = Math.min.apply(null, trials.map(function (t) { return t.seconds; }));
    var long = Math.max.apply(null, trials.map(function (t) { return t.seconds; }));
    // Box settings from the model's usual range: runs of about 2 to 15 minutes (Jones 2010).
    if (short < 120) flags.push('Your shortest run was under 2 minutes. That is outside the range the model fits well, so D\' may read high.');
    if (long > 20 * 60) flags.push('Your longest run was over 20 minutes. Past about 15 minutes the model starts to read CS low.');
    if (long - short < 5 * 60) flags.push('Your runs are close in length. Spread them out (about 3 and 12 minutes) for a steadier answer.');
    // Typical D' for trained runners is roughly 100 to 300 m (Box setting from published ranges).
    if (dPrime > 450) flags.push('D\' over 450 m is unusually large. Check the short run was timed right and the long run was all-out.');
    if (dPrime < 50) flags.push('D\' under 50 m is unusually small. The short run may not have been all-out.');
    if (n > 2 && r2 < 0.995) flags.push('Your runs don\'t sit on a straight line (fit ' + (r2 * 100).toFixed(1) + '%). One of them may not have been all-out.');

    return { cs: cs, dPrime: dPrime, r2: r2, flags: flags };
  }

  // How long until D' runs out at a speed above CS (seconds). Infinity at or below CS.
  function timeToEmpty(cs, dPrime, speed) {
    return speed <= cs ? Infinity : dPrime / (speed - cs);
  }

  // Predicted all-out time for a distance; only trusted for about 2 to 20 minutes.
  function predict(cs, dPrime, metres) {
    var s = (metres - dPrime) / cs;
    return { seconds: s, ok: s >= 120 && s <= 20 * 60 };
  }

  // Reps above CS. Each rep uses 60% of D' (Box setting: hard but repeatable);
  // rest long enough to refill most of it (Box setting: rest equal to the rep, 60 s to 3 min).
  function reps(cs, dPrime) {
    return [1.05, 1.10, 1.15, 1.20].map(function (p) {
      var v = cs * p;
      var empty = timeToEmpty(cs, dPrime, v);
      var rep = 0.6 * empty;
      return { pct: p, speed: v, empty: empty, repSec: rep, repMetres: Math.round(v * rep / 10) * 10, restSec: Math.min(180, Math.max(60, Math.round(rep / 15) * 15)) };
    });
  }

  var api = { fit: fit, timeToEmpty: timeToEmpty, predict: predict, reps: reps };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BoxCS = api;
})(this);
