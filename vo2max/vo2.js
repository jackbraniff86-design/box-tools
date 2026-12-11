/* Box VO2max Predictor. Several published field and no-exercise equations,
   side by side, so you can see how far they agree. The race method uses the
   Daniels-Gilbert equations from field-test/field.js. All are estimates. */
(function (root) {
  'use strict';

  // Cooper 1968: VO2max = (metres in 12 min - 504.9) / 44.73
  function cooper(metres) { return (metres - 504.9) / 44.73; }

  // Tanaka 2001: HRmax = 208 - 0.7 x age
  function hrMaxFromAge(age) { return 208 - 0.7 * age; }

  // Uth 2004: VO2max = 15.3 x HRmax / HRrest
  function hrRatio(hrMax, hrRest) { return 15.3 * hrMax / hrRest; }

  // Kline 1987 Rockport one-mile walk test (weight in lb, sex 1 = male, 0 = female,
  // time in minutes, heart rate at the finish).
  function rockport(kg, age, male, minutes, hr) {
    var lb = kg * 2.20462;
    return 132.853 - 0.0769 * lb - 0.3877 * age + 6.315 * (male ? 1 : 0) - 3.2649 * minutes - 0.1565 * hr;
  }

  // Combine estimates. The race and 12-minute methods are weighted double, as
  // they come from how you actually perform (Box setting).
  function combine(list) {
    var w = 0, s = 0;
    list.forEach(function (e) { var k = e.weight || 1; w += k; s += e.value * k; });
    var vals = list.map(function (e) { return e.value; });
    return {
      best: w ? s / w : null,
      lo: Math.min.apply(null, vals),
      hi: Math.max.apply(null, vals),
      spread: Math.max.apply(null, vals) - Math.min.apply(null, vals)
    };
  }

  function litres(vo2, kg) { return vo2 * kg / 1000; }

  var api = { cooper: cooper, hrMaxFromAge: hrMaxFromAge, hrRatio: hrRatio, rockport: rockport, combine: combine, litres: litres };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BoxVO2 = api;
})(this);
