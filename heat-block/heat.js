/* Box Heat Block engine: sauna and hot bath protocols after training.
   Every number says where it comes from: a cited study, or "convention"
   (Box's working setting where research gives no single figure). */
(function (root) {
  'use strict';

  // Sauna: Scoon 2007 (~31 min at ~90 °C humid, ~12 sessions in 3 weeks) and
  // Kirby 2021 (~28 min at 101-108 °C dry, ~3 a week for 3 weeks). Build-up for beginners is convention.
  function saunaWeeks(isNew) {
    var mins = isNew ? ['10 + 10', '15 + 10', '25–30'] : ['20–25', '25–30', '25–30'];
    return [0, 1, 2].map(function (i) {
      return {
        week: i + 1, sessions: '3–4', minutes: mins[i],
        temp: '80–100°C',
        note: isNew && i < 2 ? 'Split in two with a few minutes outside to cool between.' : 'One block if you feel fine. Get out early if dizzy or sick.'
      };
    });
  }

  // Hot bath: Zurawlew 2016/2018: 40-min easy run (65% VO2max), then up to 40 min in a 40 °C bath,
  // 6 days in a row. Beginners' build-up is convention.
  function bathDays(isNew) {
    var mins = isNew ? [20, 25, 30, 35, 40, 40] : [30, 40, 40, 40, 40, 40];
    return mins.map(function (m, i) {
      return { day: i + 1, minutes: m, temp: '40°C', note: 'After a 40-minute easy run. Shoulders under, head out.' };
    });
  }

  // When to start, counted back from race day.
  // Heat race: sauna block ends about 1 week out (convention); bath adaptations last at least 2 weeks (Zurawlew 2019),
  // so finish it 3 to 14 days out (convention: keep the last few days free for the taper).
  // Fitter in cool weather: finish 10+ days out so heat fatigue is gone (convention).
  function timing(method, goal) {
    if (method === 'bath') {
      if (goal === 'heat') return { endBefore: 3, latestEnd: 14, lengthDays: 6 };
      return { endBefore: 10, latestEnd: 28, lengthDays: 6 };
    }
    if (goal === 'heat') return { endBefore: 5, latestEnd: 14, lengthDays: 21 };
    return { endBefore: 10, latestEnd: 35, lengthDays: 21 };
  }

  function addDays(date, n) { var d = new Date(date.getTime()); d.setDate(d.getDate() + n); return d; }

  function schedule(method, goal, raceDate, today) {
    var t = timing(method, goal);
    if (!raceDate) return { t: t };
    var end = addDays(raceDate, -t.endBefore);
    var start = addDays(end, -(t.lengthDays - 1));
    var daysToRace = Math.round((raceDate - today) / 86400000);
    var tooLate = start < today;
    return { t: t, start: start, end: end, daysToRace: daysToRace, tooLate: tooLate };
  }

  // Rehydrate after each session: 1.25-1.5 L per kg lost (ACSM 2007).
  function rehydrate(kgLost) {
    return { lo: Math.round(kgLost * 1250 / 50) * 50, hi: Math.round(kgLost * 1500 / 50) * 50 };
  }

  var api = { saunaWeeks: saunaWeeks, bathDays: bathDays, timing: timing, schedule: schedule, rehydrate: rehydrate, addDays: addDays };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BoxHeat = api;
})(this);
