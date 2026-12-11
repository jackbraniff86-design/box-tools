import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const F = require('../field-test/field.js');
const B = require('../fuel-pace/fuel.js');
const S = require('../sweat-test/sweat.js');
const H = require('../heat-block/heat.js');
const P = require('../race-pack/pack.js');
const M = require('../mas/mas.js');
const C = require('../critical-speed/cs.js');
const V = require('../vo2max/vo2.js');
const D = require('../drift-test/drift.js');
const G = require('../strength/gym.js');
let fail = 0;
const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } else console.log('ok  ', m); };
const near = (a, b, tol, m) => ok(Math.abs(a - b) <= tol, `${m} (${a.toFixed ? a.toFixed(2) : a} vs ${b})`);

// Daniels published VDOT 50 table: 5K 19:57, 10K 41:21, HM 1:31:35, M 3:10:49; T 4:15/km, I 3:55/km
near(F.vdot(5000, 19 + 57 / 60), 50, 0.2, 'VDOT from 5K 19:57');
const p = F.predictions(50);
near(p[2].seconds, 41 * 60 + 21, 10, '10K prediction');
near(p[3].seconds, 91 * 60 + 35, 20, 'half prediction');
near(p[4].seconds, 190 * 60 + 49, 30, 'marathon prediction');
const pc = F.paces(50);
near(pc.threshold, 255, 3, 'threshold pace');
near(pc.interval, 235, 3, 'interval pace');
ok(pc.easy.slow > pc.easy.fast && pc.easy.fast > pc.marathon, 'easy slower than marathon');
ok(pc.marathon > pc.threshold && pc.threshold > pc.interval && pc.interval > pc.repetition, 'pace order');
ok(F.fmtPace(300, 'mi') === '8:03', 'mile pace format');
ok(F.hrZones(170)[3].lo === 162 && F.hrZones(170)[4].lo === 170, 'Friel zones');

// Fuel
ok(B.carbTarget(0.3, 40).target === 0, '5K: no carbs');
ok(B.carbTarget(1.0, 60).target <= 30, '1h: small amounts');
ok(B.carbTarget(1.75, 40).target === 50, 'half 1:45, gut 40 -> 50');
ok(B.carbTarget(3.5, 90).target === 90, 'marathon gut 90 -> 90');
ok(B.carbTarget(3.5, 40).target === 50 && B.carbTarget(3.5, 40).flags.length > 0, 'gut cap + flag');
ok(B.carbTarget(3.5, 0).target === 30, 'never tried -> 30');
const g = B.gelSchedule(3.5, 60, 25);
ok(g.length === 8 && g[0] === 25, 'gel schedule 3:30 @60 g/h, 25 g gels: ' + g.join(','));
ok(g[g.length - 1] <= 200, 'no gel in last 10 min');
ok(B.sodium('mild', false).perHour === 460, 'sodium mild 1.0x40x23x0.5');
ok(B.carbLoad(70, 1.2) === null && B.carbLoad(70, 3).lo === 700, 'carb load only >90 min');
ok(B.caffeine(70).lo === 210, 'caffeine 3 mg/kg');
ok(B.hyrox(5400, 300).rest === 3000, 'hyrox remainder');

// Sweat
const st = S.sweatTest({ preKg: 70, postKg: 69.2, drankMl: 200, urineMl: 0, minutes: 60 });
near(st.rate, 1.0, 0.001, 'sweat rate 0.8 kg + 0.2 L in 1 h');
near(st.pct, 1.14, 0.01, 'weight loss %');
ok(S.sweatTest({ preKg: 70, postKg: 70.3, drankMl: 1000, minutes: 60 }).flags.length > 0, 'gained weight -> flag');
near(S.adjustForHeat(1.0, 'cool', 'warm').rate, 1.3225, 0.001, 'heat scaling cool->warm 15% per band');
const fp = S.fluidPlan(1.0, 6, 70);
ok(fp.perHour === 750 && !fp.capped, '6 h at 1 L/h, 70 kg -> 750 ml/h: ' + fp.perHour);
ok(S.fluidPlan(1.6, 6, 70).perHour === 1000 && S.fluidPlan(1.6, 6, 70).capped, 'capped at 1 L/h');
ok(S.fluidPlan(0.6, 1.5, 70).thirst, 'short + low rate -> to thirst');
ok(S.fluidPlan(0.5, 10, 60).perHour <= 500, 'never above sweat rate');
ok(S.sodium(1.0, 40).perHour === 460, 'sodium matches Fuel & Pace');
const pa = S.parseAid('12, 24,37', 50);
ok(pa.length === 4 && pa[3] === 13, 'parse aid stations: ' + pa.join(','));
const lg = S.legs([{ km: 10, gain: 1000 }, { km: 20, gain: 0 }], 6, 600, 400, 1000);
near(lg[0].hours, 3, 0.001, 'effort distance shares time (10+10 vs 20)');
ok(lg[0].ml === 1800 && lg[0].short, 'leg 1 needs more than carried');

// Heat
ok(H.saunaWeeks(true).length === 3 && H.bathDays(false).length === 6, 'heat plan lengths');
ok(H.bathDays(true).every(d => d.minutes <= 40), 'bath never over 40 min');
const race = new Date(2027, 2, 21), today = new Date(2027, 0, 1);
const hs = H.schedule('bath', 'heat', race, today);
ok(Math.round((race - hs.end) / 864e5) === 3 && Math.round((hs.end - hs.start) / 864e5) === 5 && !hs.tooLate, 'bath block 6 days, ends 3 days out');
ok(H.schedule('sauna', 'fitness', race, new Date(2027, 2, 10)).tooLate, 'too late flagged');
ok(H.rehydrate(1).lo === 1250 && H.rehydrate(1).hi === 1500, 'rehydrate 1.25-1.5 L/kg');

// Race pack
const pk = P.packLeg({ hours: 2, carbsPerHour: 60, mlPerHour: 0, naPerHour: 0, gel: 25, mixCarbs: 0, cap: 0, spare: true });
ok(pk.gels === 5 && pk.spare === 1, '2 h at 60 g/h, 25 g gels -> 5 gels + spare: ' + pk.gels);
const pm = P.packLeg({ hours: 2, carbsPerHour: 60, mlPerHour: 500, naPerHour: 500, gel: 25, mixCarbs: 30, mixNa: 300, mixMl: 500, cap: 250, spare: false });
ok(pm.servings === 2 && pm.gels === 3 && pm.caps === 2, 'mix covers 60 g -> 3 gels, caps for remaining 400 mg: ' + JSON.stringify(pm));
ok(P.kitFor('trail', { dark: true, weather: 'hot', drop: true }).length === 6, 'trail kit groups');

// MAS
const ma = M.fromRun(1500, 360);
near(ma.kmh, 15, 0.001, 'MAS 1500 m in 6 min = 15 km/h');
ok(ma.flags.length === 0 && M.fromRun(1000, 200).flags.length === 1 && M.fromRun(2400, 600).flags.length === 1, 'MAS flags outside 4-8 min');
const ms = M.sessions(ma.mas);
ok(ms[0].metres[0] === 125 && ms[0].offMetres === 65, '30-30 at 15 km/h: 125 m on, 65 m jog');
ok(ms[1].metres[0] === 70 && ms[1].metres[1] === 75, '15-15 at 110-120%: 70-75 m');
ok(ms[2].metres[0] === 675 && ms[2].metres[1] === 715, '3 min at 90-95%: 675-715 m');

// Critical speed
const cf = C.fit([{ metres: 1000, seconds: 180 }, { metres: 3600, seconds: 720 }]);
near(cf.cs, 2600 / 540, 1e-9, 'CS two-point');
near(cf.dPrime, 1000 - 180 * 2600 / 540, 1e-6, "D' two-point");
ok(cf.flags.length === 0, 'clean 3 + 12 min test has no flags');
const c3 = C.fit([{ metres: 1000, seconds: 180 }, { metres: 2000, seconds: 390 }, { metres: 3600, seconds: 720 }]);
ok(c3.r2 > 0.99 && c3.cs > 4.7 && c3.cs < 4.9, 'three-point fit');
ok(C.fit([{ metres: 1000, seconds: 240 }, { metres: 3600, seconds: 720 }]).error, "negative D' rejected");
near(C.timeToEmpty(4, 200, 5), 200, 1e-9, "D' 200 m at 1 m/s above CS lasts 200 s");
ok(C.timeToEmpty(4, 200, 4) === Infinity, 'at CS: no limit');
const cp = C.predict(cf.cs, cf.dPrime, 5000);
ok(cp.ok && Math.abs(cp.seconds - (5000 - cf.dPrime) / cf.cs) < 1e-9, '5K prediction');
const cr = C.reps(4, 200);
near(cr[1].repSec, 0.6 * 200 / 0.4, 1e-6, 'rep at 110% uses 60% of D\'');
ok(cr[0].restSec === 180 && cr[3].restSec >= 60, 'rest 60 s to 3 min');

// VO2max
near(V.cooper(3000), 55.78, 0.01, 'Cooper 3000 m');
near(V.hrMaxFromAge(40), 180, 1e-9, 'Tanaka 40 y');
near(V.hrRatio(190, 50), 58.14, 0.01, 'Uth 190/50');
near(V.rockport(70, 40, true, 15, 130), 42.47, 0.05, 'Rockport 70 kg, 40 y, male, 15 min, 130 bpm');
const vc = V.combine([{ value: 50, weight: 2 }, { value: 56 }]);
near(vc.best, 52, 1e-9, 'weighted combine');
ok(vc.spread === 6, 'spread');
near(V.litres(50, 70), 3.5, 1e-9, 'absolute VO2max');

// Drift
near(D.decoupling({ pace: 300, hr: 140 }, { pace: 300, hr: 147 }), 4.76, 0.01, 'steady pace, HR up 7');
near(D.decoupling({ pace: 300, hr: 140 }, { pace: 315, hr: 140 }), 4.76, 0.01, 'steady HR, pace slower');
ok(D.verdict(2).key === 'below' && D.verdict(4.2).key === 'at' && D.verdict(7).key === 'above' && D.verdict(-1).key === 'negative', 'drift verdicts');
ok(D.gap(140, 165).deficient && !D.gap(152, 165).deficient, 'aerobic gap over 10%');

// Strength
const g2 = G.build({ days: 2, phase: 'build', level: 'some', equip: 'gym' });
ok(g2.length === 2 && g2[0].items[0].ex === 'pogo' && g2[0].items[1].ex === 'back-squat', '2 days, plyo first then squat');
const sq = g2[0].items[1];
ok(sq.sets === 4 && sq.lo === 4 && sq.hi === 6 && sq.rir === 2, 'build phase main lift 4x4-6 @2 RIR');
ok(g2[1].items[0].ex === 'bounds', 'build, some experience: bounds');
ok(G.build({ days: 2, phase: 'build', level: 'exp', equip: 'gym' })[1].items[0].ex === 'drop-jump', 'experienced: drop jumps');
const gn = G.build({ days: 2, phase: 'build', level: 'new', equip: 'gym' });
ok(gn[0].items[1].sets === 3 && gn[0].items[1].lo === 6 && gn[0].items[1].rir === 3 && gn[1].items[0].ex === 'pogo', 'new lifter: fewer sets, 6-8, more in reserve, no bounds');
const gh = G.build({ days: 1, phase: 'base', level: 'some', equip: 'home' });
ok(gh[0].items.every(i => G.EX[i.ex].type !== 'load'), 'home: no loaded lifts');
ok(gh[0].items.find(i => i.ex === 'split-squat').hi === 12, 'bodyweight main lift uses 8-12');
ok(G.build({ days: 3, phase: 'taper', level: 'some', equip: 'db' }).every(s => s.items.every(i => i.ex !== 'bounds')), 'race week: no bounds');
ok(G.build({ days: 3, phase: 'base', level: 'some', equip: 'gym' }).every(s => new Set(s.items.map(i => i.ex)).size === s.items.length), 'no repeats in a session');
const it = { ex: 'back-squat', sets: 3, lo: 4, hi: 6, rir: 2 };
const H1 = (reps, kg = 80, rir = 2) => ({ date: '2026-12-01', sets: reps.map(r => ({ kg, reps: r, rir })) });
ok(G.next(it, []).action === 'start', 'no history: start note');
const up = G.next(it, [H1([6, 6, 6])]);
ok(up.action === 'up' && up.kg === 85 && up.reps === 4, 'all sets at top: +5 kg, back to 4');
ok(G.next(it, [H1([6, 6, 6], 80, 0)]).action === 'repeat', 'top but grinding: repeat');
const rp = G.next(it, [H1([6, 5, 5])]);
ok(rp.action === 'reps' && rp.kg === 80 && rp.reps === 6, 'some reps left: same kg, aim +1');
ok(G.next(it, [H1([4, 3, 3])]).action === 'repeat', 'one miss: repeat');
const dn = G.next(it, [H1([4, 3, 3]), H1([4, 3, 2])]);
ok(dn.action === 'down' && dn.kg === 70, 'two misses: drop 10% to nearest 5 kg: ' + dn.kg);
ok(G.next({ ex: 'push-up', sets: 2, lo: 8, hi: 12 }, [{ sets: [{ reps: 12 }, { reps: 12 }] }]).action === 'harder', 'bodyweight at top: harder version');
ok(G.next({ ex: 'pogo', sets: 2, lo: 10, hi: 15 }, [{ sets: [{ reps: 10 }, { reps: 10 }] }]).reps === 12, 'plyo +2 contacts');
ok(G.next({ ex: 'copenhagen', sets: 2, lo: 20, hi: 40 }, [{ sets: [{ reps: 25 }, { reps: 20 }] }]).reps === 25, 'time +5 s from the worst set');
near(G.e1rm(100, 5), 116.67, 0.01, 'Epley e1RM');
const wk = G.weekInfo('2026-12-01', new Date('2026-12-23'), 'build');
ok(wk.week === 4 && wk.deload && G.deloadSets(4) === 2 && G.deloadSets(3) === 2, 'week 4 deload, ~40% fewer sets');
ok(!G.weekInfo('2026-12-01', new Date('2026-12-23'), 'taper').deload, 'no deload in race week');
console.log(fail ? `\n${fail} failed` : '\nall passed');
process.exit(fail ? 1 : 0);
