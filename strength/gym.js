/* Box Strength Builder engine: a gym programme for runners, and the
   progressive-overload rules that set next session's weight and reps.
   Heavy, low-rep lifting plus plyometrics is what improves running economy
   (Blagrove 2018, Beattie 2014). Phase prescriptions, increments, deload
   timing and the progression rules are Box settings. */
(function (root) {
  'use strict';

  // type: load (weight x reps), bw (bodyweight reps), time (seconds), plyo (ground contacts per set)
  // inc: smallest sensible jump in kg. harder: what to do once the top of the range is easy.
  var EX = {
    'back-squat':   { name: 'Back squat', type: 'load', inc: 5, cue: 'Hip width, sit down between your heels, drive up hard.' },
    'goblet-squat': { name: 'Goblet squat', type: 'load', inc: 2, cue: 'Hold the weight at your chest, elbows inside the knees.' },
    'split-squat':  { name: 'Split squat', type: 'bw', cue: 'Long stance, back knee to just above the floor. Each leg.', harder: 'Raise the back foot on a bench, or hold a backpack.' },
    'trap-bar':     { name: 'Trap bar deadlift', type: 'load', inc: 5, cue: 'Push the floor away, hips and shoulders rise together.' },
    'db-rdl':       { name: 'Romanian deadlift', type: 'load', inc: 2, cue: 'Soft knees, push the hips back until you feel the hamstrings.' },
    'sl-rdl':       { name: 'Single-leg Romanian deadlift', type: 'bw', cue: 'Hinge on one leg, hips square, reach long. Each leg.', harder: 'Hold a weight in the opposite hand.' },
    'bss':          { name: 'Rear-foot-elevated split squat', type: 'load', inc: 2, cue: 'Back foot on a bench, front shin near vertical. Each leg. Weight is per hand.' },
    'bss-bw':       { name: 'Rear-foot-elevated split squat', type: 'bw', cue: 'Back foot on a sofa or step. Each leg.', harder: 'Slow the way down to 3 seconds, or hold a backpack.' },
    'step-up':      { name: 'Step-up', type: 'load', inc: 2, cue: 'Knee-height box, drive through the top foot, no push from the back. Each leg. Weight is per hand.' },
    'step-up-bw':   { name: 'Step-up', type: 'bw', cue: 'Knee-height step, drive through the top foot. Each leg.', harder: 'Higher step, or hold a backpack.' },
    'calf-machine': { name: 'Standing calf raise', type: 'load', inc: 5, cue: 'Full stretch at the bottom, pause at the top. Machine or Smith.' },
    'calf-sl':      { name: 'Single-leg calf raise', type: 'load', inc: 2, cue: 'Straight knee, off a step, dumbbell in the same hand. Each leg.' },
    'calf-sl-bw':   { name: 'Single-leg calf raise', type: 'bw', cue: 'Straight knee, off a step, full range. Each leg.', harder: 'Wear a loaded backpack.' },
    'seated-calf':  { name: 'Seated calf raise', type: 'load', inc: 5, cue: 'Bent knee works the soleus, the calf muscle that takes most load when you run.' },
    'bent-calf':    { name: 'Bent-knee calf raise', type: 'load', inc: 2, cue: 'Knee bent about 30°, off a step, weight in the same hand. Each leg.' },
    'bent-calf-bw': { name: 'Bent-knee calf raise', type: 'bw', cue: 'Knee bent about 30°, off a step. Each leg.', harder: 'Wear a loaded backpack.' },
    'pogo':         { name: 'Pogo hops', type: 'plyo', cue: 'Stiff ankles, quick off the floor, small height. Count ground contacts.' },
    'bounds':       { name: 'Alternate-leg bounds', type: 'plyo', cue: 'Long, springy strides on grass or a track. Count ground contacts.' },
    'drop-jump':    { name: 'Drop jump', type: 'plyo', cue: 'Step off a 30 cm box, land and rebound as fast as you can.' },
    'hip-thrust':   { name: 'Hip thrust', type: 'load', inc: 5, cue: 'Upper back on a bench, chin tucked, squeeze at the top.' },
    'hip-thrust-db':{ name: 'Hip thrust', type: 'load', inc: 2, cue: 'Upper back on a bench, dumbbell on the hips, squeeze at the top.' },
    'sl-bridge':    { name: 'Single-leg glute bridge', type: 'bw', cue: 'Push through the heel, hips level. Each leg.', harder: 'Shoulders on the sofa for more range.' },
    'pulldown':     { name: 'Lat pulldown', type: 'load', inc: 5, cue: 'Pull to the top of the chest, elbows down.' },
    'db-row':       { name: 'One-arm row', type: 'load', inc: 2, cue: 'Hand and knee on a bench, pull to the hip. Each arm.' },
    'inv-row':      { name: 'Inverted row', type: 'bw', cue: 'Under a sturdy table or bar, body straight, pull your chest up.', harder: 'Feet raised.' },
    'push-up':      { name: 'Push-up', type: 'bw', cue: 'Body in one line, chest to a fist from the floor.', harder: 'Feet raised, or a slow 3-second lower.' },
    'copenhagen':   { name: 'Copenhagen plank', type: 'time', cue: 'Side plank with the top leg on a bench. Start with the knee on the bench. Each side.', harder: 'Move the bench to your ankle (long lever).' },
    'side-plank':   { name: 'Side plank', type: 'time', cue: 'Straight line from head to feet. Each side.', harder: 'Raise the top leg.' },
    'dead-bug':     { name: 'Dead bug', type: 'bw', cue: 'Back flat to the floor, slow opposite arm and leg. Each side.', harder: 'Hold a light weight overhead.' }
  };

  // Which exercise fills each slot for each kit level.
  var SLOT = {
    squat:  { gym: 'back-squat', db: 'goblet-squat', home: 'split-squat', role: 'main' },
    hinge:  { gym: 'trap-bar', db: 'db-rdl', home: 'sl-rdl', role: 'main' },
    single: { gym: 'bss', db: 'bss', home: 'bss-bw', role: 'acc' },
    stepup: { gym: 'step-up', db: 'step-up', home: 'step-up-bw', role: 'acc' },
    calf:   { gym: 'calf-machine', db: 'calf-sl', home: 'calf-sl-bw', role: 'calf' },
    soleus: { gym: 'seated-calf', db: 'bent-calf', home: 'bent-calf-bw', role: 'calf' },
    hip:    { gym: 'hip-thrust', db: 'hip-thrust-db', home: 'sl-bridge', role: 'acc' },
    pull:   { gym: 'pulldown', db: 'db-row', home: 'inv-row', role: 'acc' },
    push:   { gym: 'push-up', db: 'push-up', home: 'push-up', role: 'acc' },
    pogo:   { gym: 'pogo', db: 'pogo', home: 'pogo', role: 'plyo' },
    plyo2:  { gym: 'bounds', db: 'bounds', home: 'bounds', role: 'plyo' },
    cph:    { gym: 'copenhagen', db: 'copenhagen', home: 'copenhagen', role: 'core' },
    side:   { gym: 'side-plank', db: 'side-plank', home: 'side-plank', role: 'core' },
    bug:    { gym: 'dead-bug', db: 'dead-bug', home: 'dead-bug', role: 'core' }
  };

  // Sessions by days per week. Plyometrics first, while fresh.
  var LAYOUT = {
    1: [{ key: 'A', name: 'Full body', slots: ['pogo', 'squat', 'hinge', 'soleus', 'pull', 'cph'] }],
    2: [{ key: 'A', name: 'Squat day', slots: ['pogo', 'squat', 'single', 'calf', 'pull', 'cph'] },
        { key: 'B', name: 'Hinge day', slots: ['plyo2', 'hinge', 'stepup', 'soleus', 'push', 'bug'] }],
    3: [{ key: 'A', name: 'Squat day', slots: ['pogo', 'squat', 'single', 'calf', 'pull', 'cph'] },
        { key: 'B', name: 'Hinge day', slots: ['plyo2', 'hinge', 'stepup', 'soleus', 'push', 'bug'] },
        { key: 'C', name: 'Single-leg day', slots: ['pogo', 'single', 'hip', 'calf', 'pull', 'side'] }]
  };

  // [sets, low, high, reps in reserve]. For time: seconds. For plyo: contacts per set.
  var PHASE = {
    base:  { name: 'Base', main: [3, 8, 10, 3], acc: [3, 8, 12, 3], calf: [3, 12, 15, 2], plyo: [2, 10, 15], core: [2, 20, 40], bwCore: [2, 8, 12] },
    build: { name: 'Build', main: [4, 4, 6, 2], acc: [3, 6, 8, 2], calf: [4, 8, 12, 2], plyo: [3, 10, 20], core: [2, 30, 45], bwCore: [2, 10, 12] },
    peak:  { name: 'Race-specific', main: [3, 3, 5, 2], acc: [2, 6, 8, 2], calf: [3, 8, 12, 2], plyo: [3, 10, 15], core: [2, 30, 45], bwCore: [2, 10, 12] },
    taper: { name: 'Race week', main: [2, 3, 3, 4], acc: [2, 6, 6, 4], calf: [2, 10, 10, 3], plyo: [2, 8, 10], core: [1, 30, 30], bwCore: [1, 10, 10] }
  };

  // Bodyweight versions of the main lifts can't go heavy, so they use the accessory range.
  function prescribe(ex, role, phase, level) {
    var P = PHASE[phase], e = EX[ex];
    var p;
    if (e.type === 'plyo') p = P.plyo.slice();
    else if (e.type === 'time') p = P.core.slice();
    else if (role === 'core') p = P.bwCore.slice();
    else if (role === 'main' && e.type === 'load') p = P.main.slice();
    else if (role === 'calf') p = P.calf.slice();
    else p = P.acc.slice();
    if (e.type === 'bw' && role !== 'core' && p[2] < 8) { p[1] = 8; p[2] = 12; }
    if (level === 'new') {
      // New lifters: one set fewer, no sets under 6 reps, one more rep in reserve, fewer contacts.
      if (p[0] > 2) p[0] -= 1;
      if (e.type === 'load' && p[1] < 6 && phase !== 'taper') { p[1] = 6; p[2] = 8; }
      if (p[3] != null) p[3] = Math.min(4, p[3] + 1);
      if (e.type === 'plyo') p[2] = Math.min(p[2], 10);
    }
    return { sets: p[0], lo: p[1], hi: p[2], rir: p[3] == null ? null : p[3] };
  }

  function build(setup) {
    var layout = LAYOUT[setup.days] || LAYOUT[2];
    return layout.map(function (s) {
      var items = [];
      s.slots.forEach(function (slot) {
        var def = SLOT[slot];
        var ex = def[setup.equip] || def.gym;
        // Bounds need space and some experience; new lifters hop instead. Drop jumps replace bounds
        // for experienced lifters in the build and race-specific phases.
        if (slot === 'plyo2') {
          if (setup.level === 'new' || setup.phase === 'base') ex = 'pogo';
          else if (setup.level === 'exp' && (setup.phase === 'build' || setup.phase === 'peak')) ex = 'drop-jump';
        }
        if (setup.phase === 'taper' && slot === 'plyo2') return;
        if (items.some(function (it) { return it.ex === ex; })) return;
        var rx = prescribe(ex, def.role, setup.phase, setup.level);
        items.push({ ex: ex, slot: slot, role: def.role, sets: rx.sets, lo: rx.lo, hi: rx.hi, rir: rx.rir });
      });
      return { key: s.key, name: s.name, items: items };
    });
  }

  // Every 4th week is a deload: about 40% fewer sets, same weight (Box setting). None in race week.
  function weekInfo(startISO, today, phase) {
    var days = Math.floor((today - new Date(startISO)) / 86400000);
    var week = Math.max(1, Math.floor(days / 7) + 1);
    return { week: week, deload: phase !== 'taper' && week % 4 === 0 };
  }
  function deloadSets(sets) { return Math.max(1, Math.round(sets * 0.6)); }

  function roundTo(x, step) { return Math.round(x / step) * step; }

  // Epley estimated one-rep max.
  function e1rm(kg, reps) { return reps <= 1 ? kg : kg * (1 + reps / 30); }

  function best(entry) {
    var b = 0;
    entry.sets.forEach(function (s) { if (s.kg && s.reps) b = Math.max(b, e1rm(s.kg, s.reps)); });
    return b;
  }

  // Progressive overload. history: this exercise's past entries, oldest first: [{ date, sets: [{ kg, reps, rir }] }].
  // Double progression: stay at a weight and add reps until every set reaches the top of the range,
  // then add the smallest jump. Two sessions in a row below the bottom of the range: drop 10%.
  function next(item, history) {
    var e = EX[item.ex];
    var last = history.length ? history[history.length - 1] : null;
    var done = last ? last.sets.filter(function (s) { return s.reps > 0; }) : [];
    if (!last || !done.length) {
      var first = { kg: null, reps: item.lo, action: 'start' };
      if (e.type === 'load') first.note = 'Pick a weight you could lift for ' + item.lo + ' reps with ' + (item.rir || 2) + ' more left in the tank. Easy is fine for the first session.';
      else if (e.type === 'plyo') first.note = 'Start at ' + item.lo + ' contacts a set. Stop a set if your contacts get slow or heavy.';
      else if (e.type === 'time') first.note = 'Hold for ' + item.lo + ' seconds with good form.';
      else first.note = 'Aim for ' + item.lo + ' reps with good form.';
      return first;
    }
    var minReps = Math.min.apply(null, done.map(function (s) { return s.reps; }));
    var allTop = done.length >= item.sets && done.every(function (s) { return s.reps >= item.hi; });
    var anyMiss = done.some(function (s) { return s.reps < item.lo; });
    var rirs = done.filter(function (s) { return s.rir != null; }).map(function (s) { return s.rir; });
    var lowRir = rirs.length && Math.min.apply(null, rirs) < (item.rir == null ? 0 : item.rir) - 1;

    if (e.type === 'load') {
      var kg = Math.max.apply(null, done.map(function (s) { return s.kg || 0; }));
      if (allTop && !lowRir) return { kg: kg + e.inc, reps: item.lo, action: 'up', note: 'You hit ' + item.hi + ' on every set. Add ' + e.inc + ' kg and go back to ' + item.lo + ' reps.' };
      if (anyMiss) {
        var prev = history.length > 1 ? history[history.length - 2] : null;
        var prevMiss = prev && prev.sets.some(function (s) { return s.reps > 0 && s.reps < item.lo; });
        if (prevMiss) {
          var down = Math.max(e.inc, roundTo(kg * 0.9, e.inc));
          return { kg: down, reps: item.lo, action: 'down', note: 'Two sessions short of ' + item.lo + ' reps. Drop to ' + down + ' kg and build back up.' };
        }
        return { kg: kg, reps: item.lo, action: 'repeat', note: 'Stay at ' + kg + ' kg and aim for ' + item.lo + ' reps on every set. Tired legs from running count: that\'s normal.' };
      }
      if (allTop && lowRir) return { kg: kg, reps: item.hi, action: 'repeat', note: 'Top of the range, but it was a grind. Repeat ' + kg + ' kg; add weight when it feels smoother.' };
      var aim = Math.min(item.hi, minReps + 1);
      return { kg: kg, reps: aim, action: 'reps', note: 'Same weight, aim for ' + aim + ' on every set.' };
    }
    if (e.type === 'plyo') {
      if (allTop) return { kg: null, reps: item.hi, action: 'hold', note: 'Top of the range. Stay here: quality beats quantity. Make it harder only if every contact is quick.' };
      var c = Math.min(item.hi, minReps + 2);
      return { kg: null, reps: c, action: 'reps', note: 'Add 2 contacts a set: ' + c + '.' };
    }
    if (e.type === 'time') {
      if (allTop) return { kg: null, reps: item.hi, action: 'harder', note: 'Easy at ' + item.hi + ' s. Next: ' + e.harder };
      var t = Math.min(item.hi, minReps + 5);
      return { kg: null, reps: t, action: 'reps', note: 'Hold for ' + t + ' s.' };
    }
    if (allTop) return { kg: null, reps: item.lo, action: 'harder', note: 'Every set at ' + item.hi + '. Next: ' + e.harder + ' Then back to ' + item.lo + ' reps.' };
    var r = Math.min(item.hi, minReps + 1);
    return { kg: null, reps: r, action: 'reps', note: 'Aim for ' + r + ' reps on every set.' };
  }

  var api = { EX: EX, SLOT: SLOT, LAYOUT: LAYOUT, PHASE: PHASE, prescribe: prescribe, build: build, weekInfo: weekInfo, deloadSets: deloadSets, e1rm: e1rm, best: best, next: next, roundTo: roundTo };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BoxGym = api;
})(this);
