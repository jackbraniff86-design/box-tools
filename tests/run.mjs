import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const F = require('../field-test/field.js');
const B = require('../fuel-pace/fuel.js');
const S = require('../sweat-test/sweat.js');
const H = require('../heat-block/heat.js');
const P = require('../race-pack/pack.js');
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
console.log(fail ? `\n${fail} failed` : '\nall passed');
process.exit(fail ? 1 : 0);
