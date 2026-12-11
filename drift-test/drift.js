/* Box Drift Test engine: aerobic decoupling (pace:heart rate drift) between
   the first and second half of a steady run, and what it says about your
   aerobic threshold. Thresholds follow Uphill Athlete (Johnston & House) and
   Friel's 5% rule for aerobic endurance. */
(function (root) {
  'use strict';

  // Efficiency = speed per heartbeat. Pace in seconds per km (any unit works, it cancels).
  function efficiency(secPerKm, hr) { return (1000 / secPerKm) / hr; }

  // Decoupling % = how much efficiency fell from half 1 to half 2.
  function decoupling(h1, h2) {
    var e1 = efficiency(h1.pace, h1.hr), e2 = efficiency(h2.pace, h2.hr);
    return (e1 - e2) / e1 * 100;
  }

  // Verdicts. Under 3.5%: below aerobic threshold; 3.5 to 5%: at it; over 5%: above it.
  // Retest steps of about 5 bpm are a Box setting.
  function verdict(pct) {
    if (pct < 0) return { key: 'negative', title: 'No drift', move: 5 };
    if (pct < 3.5) return { key: 'below', title: 'Below your aerobic threshold', move: 5 };
    if (pct <= 5) return { key: 'at', title: 'At your aerobic threshold', move: 0 };
    if (pct <= 10) return { key: 'above', title: 'Above your aerobic threshold', move: -5 };
    return { key: 'well-above', title: 'Well above your aerobic threshold', move: -10 };
  }

  // Aerobic threshold vs lactate threshold heart rate. A gap over 10% suggests
  // the aerobic base is behind the top end (Uphill Athlete's "aerobic deficiency").
  function gap(aetHr, lthr) {
    var pct = (lthr - aetHr) / lthr * 100;
    return { pct: pct, deficient: pct > 10 };
  }

  function check(minutes, sameRoute) {
    var flags = [];
    if (minutes < 40) flags.push('A run under 40 minutes is too short to show drift. Aim for 60 minutes after a 10 to 15 minute warm-up.');
    if (!sameRoute) flags.push('Hills, wind or stops change pace for reasons other than fitness. A flat loop, a track or a treadmill gives a clean result.');
    return flags;
  }

  var api = { efficiency: efficiency, decoupling: decoupling, verdict: verdict, gap: gap, check: check };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BoxDrift = api;
})(this);
