import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const F = require('../field-test/field.js');
const B = require('../fuel-pace/fuel.js');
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
console.log(fail ? `\n${fail} failed` : '\nall passed');
process.exit(fail ? 1 : 0);
